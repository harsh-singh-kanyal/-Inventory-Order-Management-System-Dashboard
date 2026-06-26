"""
FastAPI application entry point.
Registers all routers, configures CORS, and creates DB tables on startup.
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine
from . import models
from .routes import products, customers, orders, dashboard
from .seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    - Creates all database tables on startup
    - Seeds initial data if tables are empty
    """
    models.Base.metadata.create_all(bind=engine)
    seed_database()
    yield
    # Shutdown logic can go here if needed


app = FastAPI(
    title="Inventory & Order Management API",
    description=(
        "A production-ready REST API for managing products, customers, and orders. "
        "Features transactional stock management, automatic total calculation, and "
        "comprehensive input validation."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ─── CORS ───────────────────────────────────────────────────────────────────
# Read allowed origins from environment variable (comma-separated)
raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:8080")
allowed_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── ROUTERS ────────────────────────────────────────────────────────────────
app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)
app.include_router(dashboard.router)


@app.get("/", tags=["Health"])
def root():
    """Health check endpoint."""
    return {
        "status": "ok",
        "message": "Inventory & Order Management API is running",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
def health_check():
    """Kubernetes/Docker health probe."""
    return {"status": "healthy"}
