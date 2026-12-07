
# ==========================================
# PigScream Ice Cream - Customer Authentication
# ==========================================

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

# SQLAlchemy tools for executing PostgreSQL queries.
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

# Reuse the existing PostgreSQL connection from database.py.
from database import engine

# Load environment variables from the backend .env file.
# This allows us to access private settings without hardcoding
# database passwords or authentication secrets in our Python code.
load_dotenv(Path(__file__).with_name(".env"))


# ==========================================
# JWT (JSON Web Token) Configuration
# ==========================================

# Read the private key used to sign and verify customer login tokens.
# This value must be configured in backend/.env.
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

# Stop the application from starting if the secret key is missing.
# Without this key, we cannot securely create or verify login tokens.
if not JWT_SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY is missing from .env")


# HS256 is the signing algorithm used for our JWT tokens.
# The same private secret key is used to sign and verify each token.
JWT_ALGORITHM = "HS256"

# Login tokens will expire after 60 minutes.
# Customers will need to log in again after the token expires.
ACCESS_TOKEN_EXPIRE_MINUTES = 60


# ==========================================
# Password Hashing Configuration
# ==========================================

# Configure Argon2 password hashing.
# Argon2 protects customer passwords by storing a secure hash
# instead of storing the original password in PostgreSQL.
password_hash = PasswordHash.recommended()




# ==========================================
# Password Hashing Functions
# ==========================================

def hash_password(password: str) -> str:
    """
    Convert a customer's plain-text password into a secure Argon2 hash.

    We store this hash in PostgreSQL instead of storing the original password.
    """

    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Check whether the password entered during login matches the stored hash.

    Returns True if the password matches, otherwise False.
    """

    return password_hash.verify(plain_password, hashed_password)




# ==========================================
# JWT Access Token Creation
# ==========================================

def create_access_token(customer_id: int) -> str:
    """
    Create a signed JWT for an authenticated customer.

    The token identifies the customer and has an expiration time.
    It will later be stored in an HttpOnly browser cookie.
    """

    # Get the current time in UTC.
    current_time = datetime.now(timezone.utc)

    # Set the time when the login token should expire.
    expiration_time = current_time + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    # Add customer information and token expiration to the payload.
    token_data = {
        "sub": str(customer_id),  # Customer ID
        "iat": current_time,     # Token creation time
        "exp": expiration_time   # Token expiration time
    }

    # Sign the token using our private secret key and HS256 algorithm.
    access_token = jwt.encode(
        token_data,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

    return access_token




# ==========================================
# JWT Access Token Verification
# ==========================================

def verify_access_token(token: str) -> int | None:
    """
    Verify a customer's JWT and return their customer ID.

    Returns None if the token is invalid, expired, or missing
    the expected customer ID.
    """

    try:
        # Verify the token's signature and expiration time.
        token_data = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        # Read the customer ID from the token payload.
        customer_id = token_data.get("sub")

        # Make sure the customer ID exists and contains a valid integer.
        if not customer_id:
            return None

        return int(customer_id)

    except (jwt.InvalidTokenError, ValueError, TypeError):
        # An invalid or expired token must not authenticate a customer.
        return None



# ==========================================
# Customer Registration
# ==========================================

def register_customer(
    customer_name: str,
    email: str,
    password: str
) -> dict | None:
    """
    Register a new customer in PostgreSQL.

    Returns customer information if registration succeeds.
    Returns None if the email address is already registered.
    """

    # Remove unnecessary spaces from the customer's name and email.
    customer_name = customer_name.strip()
    email = email.strip().lower()

    try:
        # Open a database transaction.
        # SQLAlchemy commits automatically if the operation succeeds.
        with engine.begin() as connection:

            # Check whether this email address is already registered.
            existing_customer = connection.execute(
                text("""
                    SELECT customer_id
                    FROM public.customer_info
                    WHERE LOWER(email) = :email
                """),
                {"email": email}
            ).first()

            # Do not create another account with the same email.
            if existing_customer:
                return None

            # Hash the password before storing it in PostgreSQL.
            # The original password is never saved in the database.
            hashed_password = hash_password(password)

            # Insert the new customer into the customer_info table.
            # PostgreSQL automatically generates customer_id and registration_date.
            result = connection.execute(
                text("""
                    INSERT INTO public.customer_info
                        (customer_name, email, password_hash)
                    VALUES
                        (:customer_name, :email, :password_hash)
                    RETURNING customer_id, customer_name, email
                """),
                {
                    "customer_name": customer_name,
                    "email": email,
                    "password_hash": hashed_password
                }
            )

            # Return safe customer information.
            # Never return the original password or password hash.
            new_customer = result.mappings().one()

            return dict(new_customer)

    except IntegrityError:
        # Handle a duplicate email if two registration requests
        # attempt to create the same account at the same time.
        return None




# ==========================================
# Customer Login
# ==========================================

def authenticate_customer(email: str, password: str) -> dict | None:
    """
    Authenticate a customer using their email and password.

    Returns safe customer information if login succeeds.
    Returns None if the email or password is incorrect.
    """

    # Normalize the email so capitalization and extra spaces
    # do not prevent a customer from logging in.
    email = email.strip().lower()

    # Look up the customer and their stored password hash.
    with engine.connect() as connection:
        customer = connection.execute(
            text("""
                SELECT customer_id, customer_name, email, password_hash
                FROM public.customer_info
                WHERE LOWER(email) = :email
            """),
            {"email": email}
        ).mappings().first()

    # Return None if the email does not exist or no password
    # has been set for this account.
    if not customer or not customer["password_hash"]:
        return None

    # Compare the entered password with the stored Argon2 hash.
    if not verify_password(password, customer["password_hash"]):
        return None

    # Return only safe customer information.
    # Never send the password or password hash to React.
    return {
        "customer_id": customer["customer_id"],
        "customer_name": customer["customer_name"],
        "email": customer["email"]
    }


# ==========================================
# Get Customer Information
# ==========================================

def get_customer_by_id(customer_id: int) -> dict | None:
    """
    Retrieve a customer's safe account information using their customer ID.

    Returns customer information if the account exists.
    Returns None if the customer cannot be found.
    """

    # Connect to PostgreSQL and look up the customer.
    with engine.connect() as connection:
        customer = connection.execute(
            text("""
                SELECT customer_id, customer_name, email
                FROM public.customer_info
                WHERE customer_id = :customer_id
            """),
            {"customer_id": customer_id}
        ).mappings().first()

    # Return None if the customer account does not exist.
    if not customer:
        return None

    # Return safe customer information only.
    return dict(customer)