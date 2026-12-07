import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError

# Load the .env file from the backend folder
load_dotenv(Path(__file__).with_name(".env"))

# Read the database connection string
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL is missing from .env")

# Hosting providers (such as Render) give URLs starting with postgres:// or
# postgresql://. Tell SQLAlchemy to use the Psycopg 3 driver for them.
for prefix in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len(prefix):]
        break

# Create the database engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

# Test the database connection
def test_db_connection():
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))

            print("Database connection successful!")
            print("Test result:", result.scalar())

            return True

    except SQLAlchemyError as error:
        print("Database connection failed:", error)
        return False