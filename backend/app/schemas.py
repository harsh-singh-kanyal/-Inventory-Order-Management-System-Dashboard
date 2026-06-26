"""
Pydantic schemas for request validation and response serialization.
Separates input (Create/Update) schemas from output (Response) schemas.
"""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field, validator
import re


# ─────────────────────────────────────────────
# PRODUCT SCHEMAS
# ─────────────────────────────────────────────

class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Product name")
    sku: str = Field(..., min_length=1, max_length=100, description="Unique stock-keeping unit")
    price: float = Field(..., gt=0, description="Price must be greater than 0")
    quantity_in_stock: int = Field(..., ge=0, description="Stock quantity must be >= 0")


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    sku: Optional[str] = Field(None, min_length=1, max_length=100)
    price: Optional[float] = Field(None, gt=0)
    quantity_in_stock: Optional[int] = Field(None, ge=0)


class ProductResponse(ProductBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# CUSTOMER SCHEMAS
# ─────────────────────────────────────────────

class CustomerBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    phone: Optional[str] = Field(None, max_length=20)

    @validator("phone")
    def validate_phone(cls, v):
        if v is not None:
            # Allow digits, spaces, +, -, parentheses
            cleaned = re.sub(r"[\s\-\(\)\+]", "", v)
            if not cleaned.isdigit() or len(cleaned) < 7:
                raise ValueError("Phone number must contain at least 7 digits")
        return v


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=20)

    @validator("phone")
    def validate_phone(cls, v):
        if v is not None:
            # Allow digits, spaces, +, -, parentheses
            cleaned = re.sub(r"[\s\-\(\)\+]", "", v)
            if not cleaned.isdigit() or len(cleaned) < 7:
                raise ValueError("Phone number must contain at least 7 digits")
        return v


class CustomerResponse(CustomerBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# ORDER SCHEMAS
# ─────────────────────────────────────────────

class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0, description="Quantity must be greater than 0")


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: float
    line_total: float
    product: Optional[ProductResponse] = None

    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    customer_id: int
    items: List[OrderItemCreate] = Field(..., min_items=1, description="At least one order item required")


class OrderStatusUpdate(BaseModel):
    status: str = Field(..., description="New status: pending, completed, or cancelled")


class OrderResponse(BaseModel):
    id: int
    customer_id: int
    total_amount: float
    status: str
    created_at: datetime
    customer: Optional[CustomerResponse] = None
    items: List[OrderItemResponse] = []

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────
# DASHBOARD SCHEMAS
# ─────────────────────────────────────────────

class LowStockProduct(BaseModel):
    id: int
    name: str
    sku: str
    quantity_in_stock: int

    class Config:
        from_attributes = True


class RecentOrder(BaseModel):
    id: int
    customer_id: int
    total_amount: float
    status: str
    created_at: datetime
    customer_name: Optional[str] = None

    class Config:
        from_attributes = True


class DashboardSummary(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_products: List[LowStockProduct]
    recent_orders: List[RecentOrder]
