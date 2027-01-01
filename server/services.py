# server/services.py
from eth_utils import is_checksum_address, is_hex_address, keccak, to_checksum_address
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from fastapi import HTTPException
from eth_account import Account
from functools import cache
from pathlib import Path
import hashlib
import secrets
import sqlite3
import base64
import os

# AES-256-GCM key the game encrypts its level cache with
LEVEL_CACHE_KEY = base64.b64encode(hashlib.sha256((secrets.token_urlsafe(32)).encode()).digest()).decode()

# docker-compose mounts server/builds here: one folder per promoter, named by its address
PP_DIR = Path('builds')

# ProPlay: a promoter's percent of a completed purchase (the owner may raise it per promoter) and how long (s) a device
# that opened a promoter's build counts as online — the build reports itself every minute while open
PP_SHARE, PP_ONLINE = 50, 120

# DB_CRYPTOGRAPHY_KEY (any password; the env files at the repo root, .env winning over env.example) is the key the series 2
# level data of the levels table is encrypted with: AES-256-GCM, one random 96-bit iv per record,
# stored as base64(iv + ciphertext). Plain SQLite holds every other table and column as is.
_SALT = b"shadowstep-levels"
_ITERATIONS = 200_000

@cache
def _key():
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=_SALT, iterations=_ITERATIONS).derive(
        os.environ["DB_CRYPTOGRAPHY_KEY"].encode())

def encrypt(plain: str):
    iv = os.urandom(12)
    return base64.b64encode(iv + AESGCM(_key()).encrypt(iv, plain.encode(), None)).decode()

def decrypt(token: str):
    raw = base64.b64decode(token)
    return AESGCM(_key()).decrypt(raw[:12], raw[12:], None).decode()

def rekey(old: str, new: str, db: str = "shadowstep.sqlite"):
    """Re-encrypt every levels row of the SQLite file db from key old to key new, in place; a wrong old key leaves the file untouched"""
    def k(pw): return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=_SALT, iterations=_ITERATIONS).derive(pw.encode())
    a, b = AESGCM(k(old)), AESGCM(k(new))
    c = sqlite3.connect(f"file:{db}?mode=rw", uri=True) # read-write, never created on a wrong path
    try:
        rows = c.execute("select id,data from levels").fetchall()
        for i, t in rows:
            raw = base64.b64decode(t); plain = a.decrypt(raw[:12], raw[12:], None)
            iv = os.urandom(12)
            c.execute("update levels set data=? where id=?", (base64.b64encode(iv + b.encrypt(iv, plain, None)).decode(), i))
        c.commit()
    finally:
        c.close()

def pp_addr(a: str):
    """a valid EVM address in EIP-55 form — the referral code of that promoter's builds; 422 otherwise (mixed-case input must carry its checksum)"""
    if not is_hex_address(a) or not (a in (a.lower(), a.upper()) or is_checksum_address(a)):
        raise HTTPException(status_code=422, detail='invalid EVM address')
    return to_checksum_address(a)

def pp_proxy(a: str):
    """the payment proxy address of a promoter: the address of the key keccak(WALLET_PRIVATE_KEY ':' address), so the owner
    can always derive that key again and collect the payments; '' when WALLET_PRIVATE_KEY (the deposit wallet's key, kept
    in .env only) is not set"""
    k = os.environ.get("WALLET_PRIVATE_KEY", "")
    return Account.from_key(keccak(text=f"{k}:{a}")).address if k else ""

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

def pp_build(a: str):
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

def pp_serve(a: str, name: str):
    """a promoter's build from its folder; a folder never built, or one older than the public build it is made of, is rebuilt on the spot"""
    p = PP_DIR / a / name
    try:
        if p.stat().st_mtime >= (Path('public') / name).stat().st_mtime:
            return p.read_bytes()
    except OSError:
        pass
    return (pp_build(a) / name).read_bytes()