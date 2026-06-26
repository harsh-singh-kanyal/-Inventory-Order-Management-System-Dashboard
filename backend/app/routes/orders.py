"""
Orders API router — handles all /orders endpoints.
Order creation is transactional: stock is deducted atomically.
Order deletion restores stock.
"""

from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from .. import crud, schemas

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("/", response_model=schemas.OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db)):
    """
    Create a new order.
    - Validates customer exists
    - Validates products exist and have sufficient stock
    - Deducts stock automatically
    - Calculates total_amount server-side
    Returns 400 if stock is insufficient, 404 if customer/product not found.
    """
    return crud.create_order(db, order)


@router.get("/", response_model=List[schemas.OrderResponse])
def list_orders(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Return all orders with customer and items details, newest first."""
    return crud.get_orders(db, skip=skip, limit=limit)


@router.get("/{order_id}", response_model=schemas.OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    """Return a single order with full customer and item details."""
    return crud.get_order(db, order_id)


@router.patch("/{order_id}/status", response_model=schemas.OrderResponse)
def update_order_status(order_id: int, status_update: schemas.OrderStatusUpdate, db: Session = Depends(get_db)):
    """
    Update the status of an order.
    Valid statuses: pending, completed, cancelled.
    """
    return crud.update_order_status(db, order_id, status_update.status)


@router.delete("/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    """
    Delete (cancel) an order.
    Restores product stock for all order items.
    """
    crud.delete_order(db, order_id)
