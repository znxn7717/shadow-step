# server/schemas.py
from pydantic import BaseModel
from typing import Dict

class LayoutIn(BaseModel):
    layout: Dict[str, dict]        # <button id> -> geometry
    ts: int                        # device timestamp of the change
