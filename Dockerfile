# Pig Scream Ice Cream: one container that builds the React site
# and runs FastAPI, which serves both the site and the /api routes.

# ---- Stage 1: build the frontend ----
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: run the backend ----
FROM python:3.13-slim
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ backend/
COPY --from=frontend /app/frontend/dist frontend/dist

WORKDIR /app/backend
# Render sets $PORT; default to 8000 elsewhere.
CMD python deploy_init.py && uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
