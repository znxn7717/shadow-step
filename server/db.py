from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine, event
import logging
import os

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(funcName)s - %(message)s')
logger = logging.getLogger(__name__)

BASE = os.path.dirname(os.path.abspath(__file__))


def _sqlcipher_connect(path, key, check_same_thread=True):
    """Opens an SQLCipher-encrypted sqlite file: useless without the key."""
    import sqlcipher3
    conn = sqlcipher3.connect(path, check_same_thread=check_same_thread)
    conn.execute('PRAGMA key = "%s"' % key.replace('"', '""'))
    conn.execute('SELECT count(*) FROM sqlite_master').fetchone()  # a wrong key fails here
    return conn


def _open_encrypted(path, key_env, check_same_thread=True):
    key = os.getenv(key_env)
    if not key:
        raise RuntimeError('%s is not set (see server/.env.example)' % key_env)
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    return _sqlcipher_connect(path, key, check_same_thread)


# ---- runtime database (orders): server/shadowstep.sqlite, encrypted, never committed ----
RUNTIME_DB_PATH = os.getenv('SERVER_DB_PATH', os.path.join(BASE, 'shadowstep.sqlite'))
if os.getenv('SERVER_DB_KEY'):
    engine = create_engine('sqlite://', creator=lambda: _open_encrypted(RUNTIME_DB_PATH, 'SERVER_DB_KEY', False))
else:
    raise RuntimeError('SERVER_DB_KEY is not set (see server/.env.example)')

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_all_tables():
    Base.metadata.create_all(bind=engine, checkfirst=True)
    logger.info("tables created")


# ---- project database (data/shadowstep.sqlite): committed, encrypted, read-only for the server ----
PROJECT_DB_PATH = os.getenv('PROJECT_DB_PATH', os.path.join(BASE, '..', 'data', 'shadowstep.sqlite'))


def project_db():
    return _open_encrypted(PROJECT_DB_PATH, 'SS_DB_KEY')


def config_get(key, default=None):
    db = project_db()
    try:
        row = db.execute('SELECT value FROM config WHERE key=?', (key,)).fetchone()
        return row[0] if row else default
    finally:
        db.close()


def series_content(series_index):
    """Constructor data of a paid series: {"<level number>": {...}} — only for buyers."""
    import json
    levels = config_get('series.%d.levels' % series_index)
    if not levels:
        return None
    a, b = (int(x) for x in levels.split('-'))
    db = project_db()
    try:
        out = {}
        for n in range(a, b + 1):
            row = db.execute('SELECT json FROM level_secret WHERE level=?', (n,)).fetchone()
            if not row:
                raise RuntimeError('constructor data of level %d missing' % n)
            out[str(n)] = json.loads(row[0])
        return out
    finally:
        db.close()


if __name__ == "__main__":
    create_all_tables()
