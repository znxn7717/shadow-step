from pydantic import BaseModel, Field
from typing import Dict, List, Optional


class OrderCreate(BaseModel):
    device_id: str = Field(min_length=16, max_length=128, pattern=r'^[A-Za-z0-9_-]+$')
    series: int = Field(ge=1)
    referrer: str = Field(default="", pattern=r'^(0x[0-9a-fA-F]{40})?$')


class ButtonGeom(BaseModel):
    x: float = Field(ge=0, le=1)         # button center, fraction of the stage width
    y: float = Field(ge=0, le=1)          # ... and height
    s: float = Field(ge=0.3, le=4)       # size × the game's default button size


class LayoutIn(BaseModel):
    layout: Dict[str, ButtonGeom]        # <button id> -> geometry
    ts: int = Field(ge=0)                # device timestamp of the change


class LayoutOut(BaseModel):
    device_id: str
    layout: Optional[Dict[str, ButtonGeom]] = None   # None = the device plays with the default buttons
    ts: int = 0


class TokenInfo(BaseModel):
    network: str
    chain_id: int
    token: str
    contract: str
    decimals: int


class OrderOut(BaseModel):
    id: str
    series: int
    status: str
    deposit_address: str
    amount: str            # base units, as a string
    amount_decimal: str    # human readable, e.g. "4.99"
    token: TokenInfo


class OrderStatus(BaseModel):
    id: str
    series: int
    status: str
    content: Optional[Dict[str, dict]] = None   # constructor data, only once the order is paid


class Purchases(BaseModel):
    device_id: str
    series: List[int]
    content: Dict[str, Dict[str, dict]]         # {"<series>": {"<level number>": {...}}}


class ReferralLink(BaseModel):
    referrer: str
    url: str
    file_url: str


class OrderAdmin(BaseModel):
    id: str
    device_id: str
    series: str
    referrer: str
    deposit_address: str
    amount_decimal: str
    status: str
    tx_hash: str
    created_at: Optional[str] = None
    paid_at: Optional[str] = None


class ReferrerTotal(BaseModel):
    referrer: str
    paid_orders: int
    total_decimal: str
