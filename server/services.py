# server/services.py
from eth_utils import is_checksum_address, is_hex_address, keccak, to_checksum_address
from fastapi import HTTPException
from pathlib import Path
import hashlib
import secrets
import base64
import os

# AES-256-GCM key the game encrypts its level cache with
LEVEL_CACHE_KEY = base64.b64encode(hashlib.sha256((secrets.token_urlsafe(32)).encode()).digest()).decode()

# docker-compose mounts server/builds here: one folder per promoter, named by its address
PP_DIR = Path('builds')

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

def pp_write(d: Path, name: str, data: bytes):
    # a build lands whole: beside its place first, then moved over it
    tmp = d / (name + '.tmp')
    tmp.write_bytes(data)
    os.replace(tmp, d / name)

def pp_build(a: str) -> Path:
    """write the promoter's folder builds/<address>/ and return it: shadow-step.html — the public one with the address
    as SS_REFERRER — and the public shadow-step.apk as is"""
    html = pp_file('shadow-step.html').decode()
    if "let SS_REFERRER='';" not in html:
        raise HTTPException(status_code=503, detail='builds unavailable')
    d = PP_DIR / a
    try:
        d.mkdir(parents=True, exist_ok=True)
        pp_write(d, 'shadow-step.html', html.replace("let SS_REFERRER='';", f"let SS_REFERRER='{a}';").encode())
        pp_write(d, 'shadow-step.apk', pp_file('shadow-step.apk'))
    except OSError:
        raise HTTPException(status_code=503, detail='builds unavailable')
    return d

def pp_serve(a: str, name: str) -> bytes:
    """a promoter's build from its folder; a folder never built, or one older than the public build it is made of, is rebuilt on the spot"""
    p = PP_DIR / a / name
    try:
        if p.stat().st_mtime >= (Path('public') / name).stat().st_mtime:
            return p.read_bytes()
    except OSError:
        pass
    return (pp_build(a) / name).read_bytes()