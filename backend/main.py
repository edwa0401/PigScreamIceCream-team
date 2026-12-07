from fastapi import FastAPI,HTTPException,Response, Cookie
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.exc import SQLAlchemyError

from sqlalchemy import text

from database import engine, test_db_connection

from auth import (
    register_customer,
    authenticate_customer,
    create_access_token,
    verify_access_token,
    get_customer_by_id
)    


# ==========================================
# Customer Registration Request
# ==========================================

class CustomerRegistration(BaseModel):
    """
    Defines the information React must send when a customer signs up.
    FastAPI automatically validates these fields before registration.
    """

    customer_name: str = Field(min_length=1, max_length=50)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)



app = FastAPI(
    title="PigScream Ice Cream API"
)



# ==========================================
# Customer Login Request
# ==========================================

class CustomerLogin(BaseModel):
    """
    Defines the information React must send when a customer logs in.
    FastAPI automatically validates the email and password fields.
    """

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)




# ==========================================
# Customer Registration Endpoint
# ==========================================

@app.post("/api/auth/register", status_code=201)
def register_new_customer(customer: CustomerRegistration):
    """
    Receive signup information from React and create a customer account.
    """

    try:
        # Pass the validated signup information to auth.py.
        new_customer = register_customer(
            customer_name=customer.customer_name,
            email=str(customer.email),
            password=customer.password
        )

        # A None result means the email is already registered.
        if new_customer is None:
            raise HTTPException(
                status_code=409,
                detail="This email is already registered."
            )

        # Return safe customer information, never the password or its hash.
        return {
            "message": "Account created successfully!",
            "customer": new_customer
        }

    except HTTPException:
        # Preserve intentional HTTP errors, such as duplicate email.
        raise

    except SQLAlchemyError:
        # Do not expose database details to the customer.
        raise HTTPException(
            status_code=503,
            detail="Registration is temporarily unavailable. Please try again."
        )

    


# ==========================================
# Customer Login Endpoint
# ==========================================

@app.post("/api/auth/login")
def login_customer(customer: CustomerLogin, response: Response):
    """
    Authenticate a customer and create a login session.

    If credentials are correct, FastAPI creates a JWT
    and stores it in an HttpOnly browser cookie.
    """

    try:
        # Verify the customer's email and password against PostgreSQL.
        authenticated_customer = authenticate_customer(
            email=str(customer.email),
            password=customer.password
        )

        # Use the same error message for an incorrect email or password.
        if authenticated_customer is None:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password."
            )

        # Create a signed JWT containing the customer's ID.
        access_token = create_access_token(
            authenticated_customer["customer_id"]
        )

        # Store the JWT in an HttpOnly cookie.
        # JavaScript running in the browser cannot read this cookie.
        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=False,  # Local development only; use True in production HTTPS.
            samesite="lax",
            max_age=60 * 60,
            path="/"
        )

        # Return safe customer information to React.
        return {
            "message": "Login successful!",
            "customer": authenticated_customer
        }

    except HTTPException:
        # Preserve the intentional 401 login error.
        raise

    except SQLAlchemyError:
        # Do not expose internal database details to the customer.
        raise HTTPException(
            status_code=503,
            detail="Login is temporarily unavailable. Please try again."
        )



# ==========================================
# Customer Logout Endpoint
# ==========================================

@app.post("/api/auth/logout")
def logout_customer(response: Response):
    """
    Log out the customer by clearing the authentication cookie.

    This removes the JWT cookie from the customer's browser.
    The customer account remains stored in PostgreSQL.
    """

    response.delete_cookie(
        key="access_token",
        httponly=True,
        secure=False,  # Local development only; use True in production HTTPS.
        samesite="lax",
        path="/"
    )

    #print("Logout response headers:", response.headers)

    return {
        "message": "Logout successful!"
    }

# ==========================================
# Get Current Logged-In Customer Endpoint
# ==========================================

@app.get("/api/auth/me")
def get_current_customer(
    access_token: str | None = Cookie(default=None)
):
    """
    Check whether a customer is logged in.

    Reads the JWT from the browser's access_token cookie,
    verifies it, and returns the customer's safe account information.
    """

    # Check whether the browser sent an authentication cookie.
    if not access_token:
        raise HTTPException(
            status_code=401,
            detail="You are not logged in. Please log in."
        )

    # Verify the JWT and retrieve the customer ID.
    customer_id = verify_access_token(access_token)

    # Reject missing, invalid, or expired authentication tokens.
    if customer_id is None:
        raise HTTPException(
            status_code=401,
            detail="Your session is invalid or expired. Please log in again."
        )

    # Retrieve the customer's information from PostgreSQL.
    customer = get_customer_by_id(customer_id)

    # Check whether the customer account still exists.
    if customer is None:
        raise HTTPException(
            status_code=401,
            detail="Customer account could not be found. Please log in again."
        )

    # Return safe customer information to the frontend.
    return {
        "message": "Customer is logged in.",
        "customer": customer
    }


# ==========================================
# Flavors Endpoint
# ==========================================

@app.get("/api/flavors")
def list_flavors():
    """
    Return every flavor for the Menu page, with its category name and
    image file name (matched to a bundled image by the frontend).
    """

    query = text("""
        SELECT
            f.flavor_id,
            f.flavor_name,
            c.category_name,
            f.description,
            f.calories,
            f.serving_size_grams,
            f.allergens,
            f.availability_status,
            f.image_filename
        FROM public.flavors AS f
        JOIN public.categories AS c ON c.category_id = f.category_id
        ORDER BY f.flavor_id
    """)

    try:
        with engine.connect() as connection:
            rows = connection.execute(query).mappings().all()
    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Flavors are temporarily unavailable. Please try again."
        )

    return [
        {
            **row,
            "calories": float(row["calories"]) if row["calories"] is not None else None,
            "serving_size_grams": float(row["serving_size_grams"]) if row["serving_size_grams"] is not None else None,
        }
        for row in rows
    ]


@app.get("/health")
def health_check():
    return {"status": "ok"}


#database connection
@app.get("/db-health")
def database_health_check():
    is_connected = test_db_connection()

    if is_connected:
        return {
            "status": "connected",
            "database": "PostgreSQL",
            "message": "Database connection successful!"
        }

    raise HTTPException(
        status_code=503,
        detail="Database connection failed"
    )


# Allow the React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Temporary endpoint to test React-to-FastAPI communication
@app.get("/api/message")
def get_api_message():
    return {
        "message": "Hello from PigScream FastAPI backend!"
    }


# ==========================================
# Website (production only)
# ==========================================
# When frontend/dist exists (after `npm run build`), FastAPI serves the website
# itself, so one server hosts both the site and the /api routes.
# This block must stay LAST so the API routes above take priority.

from pathlib import Path

from fastapi.staticfiles import StaticFiles

FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

if FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
