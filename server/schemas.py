# server/schemas.py
from pydantic import BaseModel
from typing import Dict

class LayoutIn(BaseModel):
    layout: Dict[str, dict]        # <button id> -> geometry
    ts: int                        # device timestamp of the change

class PromoterIn(BaseModel):
    address: str                   # EVM wallet address; main.py checks it by the EIP-55 rule

class VisitIn(BaseModel):
    device: str                    # the device id of a promoter's build (16-128 chars of [A-Za-z0-9_-]), checked in main.py
    address: str                   # the promoter's wallet address, embedded in that build as SS_REFERRER
