# server/main.py
from services import LEVEL_CACHE_KEY, PP_ONLINE, PP_SHARE, pp_addr, pp_build, pp_proxy, pp_serve
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import Depends, FastAPI, HTTPException, Response
from models import Layout, Level, Promoter, Referral
from fastapi.middleware.cors import CORSMiddleware
from schemas import LayoutIn, PromoterIn, VisitIn
from contextlib import asynccontextmanager
from db import get_db, create_all_tables
from sqlalchemy.orm import Session
from eth_account import Account
from dotenv import load_dotenv
import logging
import base64
import httpx
import json
import time
import re
import os

logger = logging.getLogger(__name__)
# Filter OPTIONS from log
logging.getLogger("uvicorn.access").addFilter(type('F', (logging.Filter,), {'filter': lambda self, r: 'OPTIONS' not in r.getMessage()})())

load_dotenv("../.env", override=True)

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_all_tables()

    # async def scheduler():
    # asyncio.create_task(scheduler())

    yield

app = FastAPI(lifespan=lifespan, title="Shadowstep API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get('/api/layout/{device_id}')
def get_layout(device_id: str, db: Session = Depends(get_db)):
    """The touch-button layout the device saved (None = the game's default buttons)."""
    row = db.query(Layout).filter(Layout.device_id == device_id).first()
    return {"device_id": device_id, "layout": json.loads(row.layout) if row else None, "ts": row.ts if row else 0}

@app.put('/api/layout/{device_id}')
def put_layout(body: LayoutIn, device_id: str, db: Session = Depends(get_db)):
    """Save the device's layout; an older record (lower ts) never overwrites a newer one."""
    if not all(re.fullmatch(r'[A-Za-z]{1,8}', k) for k in body.layout):
        raise HTTPException(status_code=422, detail='unknown button id')
    row = db.query(Layout).filter(Layout.device_id == device_id).first()
    if row and row.ts > body.ts:
        return {"device_id": device_id, "layout": json.loads(row.layout), "ts": row.ts}
    if not row:
        row = Layout(device_id=device_id)
        db.add(row)
    row.layout = json.dumps(body.model_dump()['layout'])
    row.ts = body.ts
    db.commit()
    db.refresh(row)
    return {"device_id": device_id, "layout": json.loads(row.layout), "ts": row.ts}

@app.delete('/api/layout/{device_id}')
def delete_layout(device_id: str, db: Session = Depends(get_db)):
    """Back to the default buttons: forget the device's layout."""
    db.query(Layout).filter(Layout.device_id == device_id).delete()
    db.commit()

@app.get('/api/level/{level_id}')
def get_level(level_id: int, db: Session = Depends(get_db)):
    """A server-side level's data and build formula (series 2), AES-256-GCM encrypted under the key of
    GET /api/levels/key — it never leaves the server in plain text; the game opens it in memory only."""
    row = db.query(Level).filter(Level.id == level_id).first()
    if not row:
        raise HTTPException(status_code=404, detail='unknown level')
    iv = os.urandom(12)
    ct = AESGCM(base64.b64decode(LEVEL_CACHE_KEY)).encrypt(iv, row.data.encode(), None)
    return {"id": level_id, "iv": base64.b64encode(iv).decode(), "ct": base64.b64encode(ct).decode()}

@app.get('/api/levels/key')
def get_levels_key():
    """The AES-GCM key the game encrypts its level cache with (kept in memory on the client only)."""
    return {"key": LEVEL_CACHE_KEY}

@app.post('/api/proplay/run')
def proplay_run(body: PromoterIn, db: Session = Depends(get_db)):
    """Register the promoter's wallet — the referral code of its builds — write its folder builds/<address>/ and answer
    {address, balance}; one build a minute per address (429 'too many builds')."""
    a = pp_addr(body.address)
    pp_build(a)
    row = db.query(Promoter).filter(Promoter.address == a).first()
    if row and row.built_at > int(time.time()) - 60:
        raise HTTPException(status_code=429, detail='too many builds in a row, try again in a minute')
    if not row:
        row = Promoter(address=a)
        db.add(row)
    row.built_at = int(time.time())
    row.proxy = pp_proxy(a)  # follows the wallet key in use
    db.commit()
    return {"address": a, "balance": row.balance}

@app.post('/api/proplay/visit')
def proplay_visit(body: VisitIn, db: Session = Depends(get_db)):
    """A promoter's build reports its device while it is open: the device counts as a referral of that promoter and is
    online as long as it keeps reporting; the build it opened last is the promoter it counts for."""
    if not re.fullmatch(r'[A-Za-z0-9_-]{16,128}', body.device):
        raise HTTPException(status_code=422, detail='invalid device id')
    a, now = pp_addr(body.address), int(time.time())
    row = db.query(Referral).filter(Referral.device_id == body.device).first()
    if not row:
        row = Referral(device_id=body.device, first_seen=now)
        db.add(row)
    row.address, row.last_seen = a, now
    db.commit()
    return {"ok": True}

@app.get('/api/proplay/stats/{address}')
def proplay_stats(address: str, db: Session = Depends(get_db)):
    """The record of a promoter besides its balance: share (percent), referrals, the ones online now and what it earned from
    their purchases so far (micro-USDC: paid out + balance) — zero for an address that never ran."""
    a = pp_addr(address)
    row = db.query(Promoter).filter(Promoter.address == a).first()
    q = db.query(Referral).filter(Referral.address == a)
    return {"address": a, "balance": row.balance if row else 0, "share": row.share if row else PP_SHARE,
            "referrals": q.count(), "online": q.filter(Referral.last_seen > int(time.time()) - PP_ONLINE).count(),
            "purchased": row.purchased if row else 0}

@app.get('/api/proplay/file/{address}/web')
def proplay_web(address: str):
    """The promoter's web build builds/<address>/shadow-step.html: the public one with the address as SS_REFERRER."""
    a = pp_addr(address)
    return Response(pp_serve(a, 'shadow-step.html'), media_type='text/html',
                    headers={'Content-Disposition': 'attachment; filename="shadow-step.html"'})

@app.get('/api/proplay/file/{address}/apk')
def proplay_apk(address: str):
    """The public APK as is, from builds/<address>/ — a personalized one needs re-signing (apksigner + keystore), which the server image has no toolchain for."""
    a = pp_addr(address)
    return Response(pp_serve(a, 'shadow-step.apk'), media_type='application/vnd.android.package-archive',
                    headers={'Content-Disposition': 'attachment; filename="shadow-step.apk"'})
