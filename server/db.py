# server/db.py
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import create_engine, event
from sqlcipher3 import dbapi2 as sqlcipher
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv
import logging
import os

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(funcName)s - %(message)s')
logger = logging.getLogger(__name__)

# DB_PASSWORD opens the SQLCipher database: the env files at the repo root, .env winning over env.example (in the container both come from docker-compose env_file)
load_dotenv("../.env")
load_dotenv("../env.example")
DB_PASSWORD = os.environ["DB_PASSWORD"]

SQLALCHEMY_DATABASE_URL = "sqlite:///./shadowstep.sqlite"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    module=sqlcipher,
    connect_args={"check_same_thread": False}
)

@event.listens_for(engine, "connect")
def set_key(dbapi_conn, connection_record):
    # the key must be the first statement of every new connection; PRAGMA key takes no bound parameter
    dbapi_conn.execute("PRAGMA key = '%s'" % DB_PASSWORD.replace("'", "''"))

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def create_all_tables():
    # Create all tables
    logger.info("Successfully connected to the database.")
    Base.metadata.create_all(bind=engine, checkfirst=True)
    logger.info("tables created")

if __name__ == "__main__":
    create_all_tables()
