# server/main.py
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from db import get_db, create_all_tables
from sqlalchemy.orm import Session
from eth_account import Account
from dotenv import load_dotenv
from eth_utils import keccak
from schemas import LayoutIn
from models import Layout
import logging
import httpx
import json
import re

logger = logging.getLogger(__name__)
# Filter OPTIONS from log
logging.getLogger("uvicorn.access").addFilter(type('F', (logging.Filter,), {'filter': lambda self, r: 'OPTIONS' not in r.getMessage()})())

load_dotenv(".env", override=True)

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
