import json
import os
import re
import uuid
import logging
from datetime import datetime, timezone
from decimal import Decimal
from contextlib import asynccontextmanager
from typing import Optional

import httpx
from dotenv import load_dotenv
from eth_account import Account
from eth_utils import keccak
from fastapi import Depends, FastAPI, Header, HTTPException, Path, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from db import get_db, create_all_tables, config_get, series_content
from models import Order, Layout
from schemas import OrderCreate, OrderOut, OrderStatus, Purchases, ReferralLink, OrderAdmin, ReferrerTotal, LayoutIn, LayoutOut

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(funcName)s - %(message)s')
logger = logging.getLogger(__name__)
BASE = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE, '.env'), override=True)

MASTER_PRIVATE_KEY = os.getenv('MASTER_PRIVATE_KEY', '')
ADMIN_KEY = os.getenv('ADMIN_KEY', '')
CLIENT_API_KEY = os.getenv('API_KEY', '')            # optional: when set, game clients must send X-API-Key
RPC_URL = os.getenv('POLYGON_RPC_URL', 'https://polygon-bor-rpc.publicnode.com')
PUBLIC_URL = os.getenv('PUBLIC_URL', '').rstrip('/')  # where the public web build is hosted
PUBLIC_BUILD = os.getenv('PUBLIC_BUILD', os.path.join(BASE, '..', 'dist', 'shadow-step.html'))
TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
ADDR_RE = re.compile(r'^0x[0-9a-fA-F]{40}$')

CHAIN = {'network': config_get('chain.name', 'Polygon PoS'), 'chain_id': int(config_get('chain.id', '137')),
         'token': config_get('token.name', 'USDC'), 'contract': config_get('token.contract', ''), 'decimals': int(config_get('token.decimals', '6'))}
SERIES = {}  # filled by load_series()


def load_series():
    """Series catalog from the encrypted project database: series.<i>.name / .price / .levels."""
    global SERIES
    db_series = {}
    i = 1
    while config_get('series.%d.name' % i):
        db_series[i] = {'name': config_get('series.%d.name' % i), 'price': config_get('series.%d.price' % i), 'levels': config_get('series.%d.levels' % i)}
        i += 1
    SERIES = db_series


load_series()


def base_units(price_decimal: str) -> int:
    return int((Decimal(price_decimal) * (10 ** CHAIN['decimals'])).to_integral_value())


def units_to_decimal(units: int) -> str:
    d = Decimal(units) / (10 ** CHAIN['decimals'])
    return format(d.normalize(), 'f')


def rpc(method: str, params: list):
    try:
        with httpx.Client(timeout=20) as c:
            r = c.post(RPC_URL, json={'jsonrpc': '2.0', 'method': method, 'params': params, 'id': 1})
            r.raise_for_status()
            body = r.json()
    except httpx.HTTPError as e:
        raise HTTPException(status_code=503, detail='chain node unreachable: %s' % e.__class__.__name__)
    if 'error' in body:
        raise HTTPException(status_code=503, detail='chain node error: %s' % body['error'].get('message', ''))
    return body['result']


def token_balance(address: str) -> int:
    data = '0x70a08231' + address[2:].lower().zfill(64)  # balanceOf(address)
    return int(rpc('eth_call', [{'to': CHAIN['contract'], 'data': data}, 'latest']), 16)


def last_incoming_tx(address: str, from_block: int) -> str:
    logs = rpc('eth_getLogs', [{'address': CHAIN['contract'], 'fromBlock': hex(max(0, from_block)), 'toBlock': 'latest',
                                'topics': [TRANSFER_TOPIC, None, '0x' + address[2:].lower().zfill(64)]}])
    return max(logs, key=lambda l: int(l['data'], 16))['transactionHash'] if logs else ''


def derive_address(order_id: str) -> str:
    derived = keccak(text='%s:%s' % (MASTER_PRIVATE_KEY, order_id)).hex()
    return Account.from_key(derived).address


def token_info():
    return {'network': CHAIN['network'], 'chain_id': CHAIN['chain_id'], 'token': CHAIN['token'],
            'contract': CHAIN['contract'], 'decimals': CHAIN['decimals']}


def require_client_key(x_api_key: Optional[str] = Header(default=None)):
    if CLIENT_API_KEY and x_api_key != CLIENT_API_KEY:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Invalid API Key')


def require_admin(x_admin_key: Optional[str] = Header(default=None)):
    if not ADMIN_KEY or x_admin_key != ADMIN_KEY:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Invalid Admin Key')


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not MASTER_PRIVATE_KEY:
        raise RuntimeError('MASTER_PRIVATE_KEY is not set (see server/.env.example)')
    create_all_tables()
    load_series()
    logger.info('series: %s', {k: v['name'] for k, v in SERIES.items()})
    yield


app = FastAPI(lifespan=lifespan, title="Shadow Step API")
app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_credentials=False, allow_methods=['*'], allow_headers=['*'])


def order_out(o: Order) -> OrderOut:
    return OrderOut(id=o.id, series=int(o.series), status=o.status, deposit_address=o.deposit_address, amount=o.amount,
                    amount_decimal=units_to_decimal(int(o.amount)), token=token_info())


@app.get('/api/health')
def health():
    try:
        block = int(rpc('eth_blockNumber', []), 16)
    except HTTPException:
        block = None
    return {'ok': True, 'network': CHAIN['network'], 'token': CHAIN['token'], 'block': block, 'series': {k: v['name'] for k, v in SERIES.items()}}


@app.post('/api/orders', response_model=OrderOut, dependencies=[Depends(require_client_key)])
def create_order(body: OrderCreate, db: Session = Depends(get_db)):
    if body.series not in SERIES:
        raise HTTPException(status_code=404, detail='unknown series')
    existing = db.query(Order).filter(Order.device_id == body.device_id, Order.series == str(body.series), Order.status == 'pending').first()
    if existing:
        return order_out(existing)
    order_id = uuid.uuid4().hex
    order = Order(id=order_id, device_id=body.device_id, series=str(body.series), referrer=body.referrer.lower(),
                  deposit_address=derive_address(order_id), amount=str(base_units(SERIES[body.series]['price'])))
    db.add(order)
    db.commit()
    db.refresh(order)
    return order_out(order)


def check_order(o: Order, db: Session) -> Order:
    """A pending order becomes paid once its deposit address holds the expected amount."""
    if o.status != 'paid' and token_balance(o.deposit_address) >= int(o.amount):
        o.status = 'paid'
        o.paid_at = datetime.now(timezone.utc)
        try:
            o.tx_hash = last_incoming_tx(o.deposit_address, int(rpc('eth_blockNumber', []), 16) - 3000)
        except HTTPException:
            o.tx_hash = ''
        db.commit()
        db.refresh(o)
    return o


@app.get('/api/orders/{order_id}', response_model=OrderStatus, dependencies=[Depends(require_client_key)])
def get_order(order_id: str, db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(status_code=404, detail='order not found')
    o = check_order(o, db)
    content = series_content(int(o.series)) if o.status == 'paid' else None
    return OrderStatus(id=o.id, series=int(o.series), status=o.status, content=content)


@app.get('/api/purchases/{device_id}', response_model=Purchases, dependencies=[Depends(require_client_key)])
def purchases(device_id: str, db: Session = Depends(get_db)):
    paid = db.query(Order).filter(Order.device_id == device_id, Order.status == 'paid').all()
    series = sorted({int(o.series) for o in paid})
    return Purchases(device_id=device_id, series=series, content={str(s): series_content(s) for s in series})


DEVICE_ID = Path(min_length=16, max_length=128, pattern=r'^[A-Za-z0-9_-]+$')


def layout_out(device_id: str, row) -> LayoutOut:
    return LayoutOut(device_id=device_id, layout=json.loads(row.layout) if row else None, ts=row.ts if row else 0)


@app.get('/api/layout/{device_id}', response_model=LayoutOut, dependencies=[Depends(require_client_key)])
def get_layout(device_id: str = DEVICE_ID, db: Session = Depends(get_db)):
    """The touch-button layout the device saved (None = the game's default buttons)."""
    return layout_out(device_id, db.query(Layout).filter(Layout.device_id == device_id).first())


@app.put('/api/layout/{device_id}', response_model=LayoutOut, dependencies=[Depends(require_client_key)])
def put_layout(body: LayoutIn, device_id: str = DEVICE_ID, db: Session = Depends(get_db)):
    """Save the device's layout; an older record (lower ts) never overwrites a newer one."""
    if not all(re.fullmatch(r'[A-Za-z]{1,8}', k) for k in body.layout):
        raise HTTPException(status_code=422, detail='unknown button id')
    row = db.query(Layout).filter(Layout.device_id == device_id).first()
    if row and row.ts > body.ts:
        return layout_out(device_id, row)
    if not row:
        row = Layout(device_id=device_id)
        db.add(row)
    row.layout = json.dumps(body.model_dump()['layout'])
    row.ts = body.ts
    db.commit()
    db.refresh(row)
    return layout_out(device_id, row)


@app.delete('/api/layout/{device_id}', status_code=204, dependencies=[Depends(require_client_key)])
def delete_layout(device_id: str = DEVICE_ID, db: Session = Depends(get_db)):
    """Back to the default buttons: forget the device's layout."""
    db.query(Layout).filter(Layout.device_id == device_id).delete()
    db.commit()


@app.get('/api/referral', response_model=ReferralLink, dependencies=[Depends(require_client_key)])
def referral(referrer: str = Query(...)):
    if not ADDR_RE.match(referrer):
        raise HTTPException(status_code=422, detail='referrer must be a wallet address')
    referrer = referrer.lower()
    return ReferralLink(referrer=referrer, url='%s/?ref=%s' % (PUBLIC_URL, referrer) if PUBLIC_URL else '',
                        file_url='/api/build?referrer=%s' % referrer)


@app.get('/api/build', response_class=HTMLResponse, dependencies=[Depends(require_client_key)])
def build(referrer: str = Query(...)):
    """The public web build with the referral code embedded (nothing else differs from the public file)."""
    if not ADDR_RE.match(referrer):
        raise HTTPException(status_code=422, detail='referrer must be a wallet address')
    try:
        with open(PUBLIC_BUILD, encoding='utf-8') as f:
            html = f.read()
    except OSError:
        raise HTTPException(status_code=503, detail='public build not available on the server')
    html, n = re.subn(r'const SS_REFERRAL="[^"]*";', 'const SS_REFERRAL="%s";' % referrer.lower(), html, count=1)
    if n != 1:
        raise HTTPException(status_code=503, detail='public build has no referral placeholder')
    return HTMLResponse(html, headers={'Content-Disposition': 'attachment; filename="shadow-step.html"'})


@app.get('/api/admin/orders', response_model=list[OrderAdmin], dependencies=[Depends(require_admin)])
def admin_orders(db: Session = Depends(get_db), status_filter: Optional[str] = Query(default=None, alias='status')):
    q = db.query(Order)
    if status_filter:
        q = q.filter(Order.status == status_filter)
    return [OrderAdmin(id=o.id, device_id=o.device_id, series=o.series, referrer=o.referrer, deposit_address=o.deposit_address,
                       amount_decimal=units_to_decimal(int(o.amount)), status=o.status, tx_hash=o.tx_hash,
                       created_at=o.created_at.isoformat() if o.created_at else None,
                       paid_at=o.paid_at.isoformat() if o.paid_at else None) for o in q.order_by(Order.created_at).all()]


@app.get('/api/admin/referrers', response_model=list[ReferrerTotal], dependencies=[Depends(require_admin)])
def admin_referrers(db: Session = Depends(get_db)):
    rows = db.query(Order).filter(Order.status == 'paid').all()
    totals = {}
    for o in rows:
        t = totals.setdefault(o.referrer or '(none)', {'n': 0, 'sum': 0})
        t['n'] += 1
        t['sum'] += int(o.amount)
    return [ReferrerTotal(referrer=k, paid_orders=v['n'], total_decimal=units_to_decimal(v['sum'])) for k, v in sorted(totals.items())]
