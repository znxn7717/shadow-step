# server/services.py
from eth_utils import is_checksum_address, is_hex_address, keccak, to_checksum_address
from fastapi import HTTPException
from pathlib import Path
import hashlib
import secrets
import base64

# AES-256-GCM key the game encrypts its level cache with
LEVEL_CACHE_KEY = base64.b64encode(hashlib.sha256((secrets.token_urlsafe(32)).encode()).digest()).decode()

def pp_addr(a: str):
    """a valid EVM address in EIP-55 form — the referral code of that promoter's builds; 422 otherwise (mixed-case input must carry its checksum)"""
    if not is_hex_address(a) or not (a in (a.lower(), a.upper()) or is_checksum_address(a)):
        raise HTTPException(status_code=422, detail='invalid EVM address')
    return to_checksum_address(a)

def pp_file(name):
    """a public build; 503 when the server has none"""
    try:
        # docker-compose mounts dist/ here (read-only): the public builds ProPlay hands out
        return (Path('public') / name).read_bytes()
    except OSError:
        raise HTTPException(status_code=503, detail='builds unavailable')