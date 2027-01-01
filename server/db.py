# server/db.py
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
from dotenv import load_dotenv
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(funcName)s - %(message)s')
logger = logging.getLogger(__name__)

# DB_CRYPTOGRAPHY_KEY decrypts the series 2 level data of the levels table (level_crypto.py): the env files at the repo
# root, .env winning over env.example (in the container both come from docker-compose env_file)
load_dotenv("../.env")
load_dotenv("../env.example")

SQLALCHEMY_DATABASE_URL = "sqlite:///./shadowstep.sqlite"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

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
