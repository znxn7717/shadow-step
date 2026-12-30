# server/db.py
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
import logging
import os

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(funcName)s - %(message)s')
logger = logging.getLogger(__name__)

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