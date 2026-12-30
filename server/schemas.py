# server/schemas.py
from pydantic import BaseModel, Field
from typing import Dict, Optional

class LayoutIn(BaseModel):
    layout: Dict[str, ButtonGeom]        # <button id> -> geometry
    ts: int = Field(ge=0)                # device timestamp of the change
