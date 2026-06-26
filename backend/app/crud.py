"""
CRUD operations — business logic layer between routes and database.
All database mutations use transactions to ensure consistency.
"""

from typing import List, Optional
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from fastapi import HTTPException, status

from . import models, schemas


# ─────────────────────────────────────────────
# PRODUCT CRUD
# ─────────────────────────────────────────────

def get_product(db: Session, product_id: int) -> models.Product:
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail=f"Product with id {product_id} not found")
    return product


def get_products(db: Session, skip: int = 0, limit: int = 100) -> List[models.Product]:
    return db.query(models.Product).order_by(models.Product.created_at.asc()).offset(skip).limit(limit).all()


def create_product(db: Session, product: schemas.ProductCreate) -> models.Product:
    # Check for duplicate SKU
    existing = db.query(models.Product).filter(models.Product.sku == product.sku).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Product with SKU '{product.sku}' already exists"
        )
    db_product = models.Product(**product.dict())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


def update_product(db: Session, product_id: int, product_update: schemas.ProductUpdate) -> models.Product:
    db_product = get_product(db, product_id)

    update_data = product_update.dict(exclude_unset=True)

    # If SKU is being changed, verify it's not taken
    if "sku" in update_data and update_data["sku"] != db_product.sku:
        existing = db.query(models.Product).filter(models.Product.sku == update_data["sku"]).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product with SKU '{update_data['sku']}' already exists"
            )

    for key, value in update_data.items():
        setattr(db_product, key, value)

    db.commit()
    db.refresh(db_product)
    return db_product


def delete_product(db: Session, product_id: int) -> None:
    db_product = get_product(db, product_id)
    db.delete(db_product)
    db.commit()


# ─────────────────────────────────────────────
# CUSTOMER CRUD
# ─────────────────────────────────────────────

def get_customer(db: Session, customer_id: int) -> models.Customer:
    customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail=f"Customer with id {customer_id} not found")
    return customer


def get_customers(db: Session, skip: int = 0, limit: int = 100) -> List[models.Customer]:
    return db.query(models.Customer).order_by(models.Customer.created_at.asc()).offset(skip).limit(limit).all()


def create_customer(db: Session, customer: schemas.CustomerCreate) -> models.Customer:
    # Check for duplicate email
    existing = db.query(models.Customer).filter(models.Customer.email == customer.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Customer with email '{customer.email}' already exists"
        )
    db_customer = models.Customer(**customer.dict())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer


def update_customer(db: Session, customer_id: int, customer_update: schemas.CustomerUpdate) -> models.Customer:
    db_customer = get_customer(db, customer_id)

    update_data = customer_update.dict(exclude_unset=True)

    # If email is being changed, verify it's not taken
    if "email" in update_data and update_data["email"] != db_customer.email:
        existing = db.query(models.Customer).filter(models.Customer.email == update_data["email"]).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Customer with email '{update_data['email']}' already exists"
            )

    for key, value in update_data.items():
        setattr(db_customer, key, value)

    db.commit()
    db.refresh(db_customer)
    return db_customer


def delete_customer(db: Session, customer_id: int) -> None:
    db_customer = get_customer(db, customer_id)
    db.delete(db_customer)
    db.commit()


# ─────────────────────────────────────────────
# ORDER CRUD
# ─────────────────────────────────────────────

def get_order(db: Session, order_id: int) -> models.Order:
    order = (
        db.query(models.Order)
        .options(
            joinedload(models.Order.customer),
            joinedload(models.Order.items).joinedload(models.OrderItem.product),
        )
        .filter(models.Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail=f"Order with id {order_id} not found")
    return order


def get_orders(db: Session, skip: int = 0, limit: int = 100) -> List[models.Order]:
    return (
        db.query(models.Order)
        .options(
            joinedload(models.Order.customer),
            joinedload(models.Order.items).joinedload(models.OrderItem.product),
        )
        .order_by(models.Order.created_at.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def create_order(db: Session, order_data: schemas.OrderCreate) -> models.Order:
    """
    Creates an order with stock deduction inside a single transaction.
    - Validates customer existence
    - Validates each product exists and has sufficient stock
    - Deducts stock atomically
    - Calculates total_amount server-side (never trusting frontend)
    """
    # 1. Verify customer exists
    customer = db.query(models.Customer).filter(models.Customer.id == order_data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail=f"Customer with id {order_data.customer_id} not found")

    # 2. Validate all products and stock before making any changes
    resolved_items = []
    for item in order_data.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product with id {item.product_id} not found")
        if product.quantity_in_stock < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). "
                    f"Requested: {item.quantity}, Available: {product.quantity_in_stock}"
                ),
            )
        resolved_items.append((product, item.quantity))

    # 3. Create the order record
    db_order = models.Order(customer_id=order_data.customer_id, total_amount=0.0)
    db.add(db_order)
    db.flush()  # Get order ID without committing

    # 4. Create order items, deduct stock, and calculate total
    total = 0.0
    for product, quantity in resolved_items:
        line_total = round(product.price * quantity, 2)
        total += line_total

        # Deduct stock
        product.quantity_in_stock -= quantity

        db_item = models.OrderItem(
            order_id=db_order.id,
            product_id=product.id,
            quantity=quantity,
            unit_price=product.price,
            line_total=line_total,
        )
        db.add(db_item)

    # 5. Set server-calculated total
    db_order.total_amount = round(total, 2)

    db.commit()
    db.refresh(db_order)

    # Return with all relationships loaded
    return get_order(db, db_order.id)


def update_order_status(db: Session, order_id: int, new_status: str) -> models.Order:
    """
    Update the status of an order (e.g. pending -> completed).
    """
    order = get_order(db, order_id)
    valid_statuses = {"pending", "completed", "cancelled"}
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status '{new_status}'. Must be one of: {', '.join(valid_statuses)}"
        )
    order.status = new_status
    db.commit()
    db.refresh(order)
    return get_order(db, order_id)


def delete_order(db: Session, order_id: int) -> None:
    """
    Deletes an order and restores product stock atomically.
    """
    order = get_order(db, order_id)

    # Restore stock for each item
    for item in order.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product:
            product.quantity_in_stock += item.quantity

    db.delete(order)
    db.commit()


# ─────────────────────────────────────────────
# DASHBOARD
# ─────────────────────────────────────────────

LOW_STOCK_THRESHOLD = 10


def get_dashboard_summary(db: Session) -> schemas.DashboardSummary:
    total_products = db.query(func.count(models.Product.id)).scalar()
    total_customers = db.query(func.count(models.Customer.id)).scalar()
    total_orders = db.query(func.count(models.Order.id)).scalar()

    low_stock = (
        db.query(models.Product)
        .filter(models.Product.quantity_in_stock <= LOW_STOCK_THRESHOLD)
        .order_by(models.Product.quantity_in_stock.asc())
        .limit(10)
        .all()
    )

    recent_orders = (
        db.query(models.Order)
        .options(joinedload(models.Order.customer))
        .order_by(models.Order.created_at.desc())
        .limit(5)
        .all()
    )

    recent_orders_data = [
        schemas.RecentOrder(
            id=o.id,
            customer_id=o.customer_id,
            total_amount=o.total_amount,
            status=o.status.value if hasattr(o.status, "value") else o.status,
            created_at=o.created_at,
            customer_name=o.customer.full_name if o.customer else None,
        )
        for o in recent_orders
    ]

    return schemas.DashboardSummary(
        total_products=total_products,
        total_customers=total_customers,
        total_orders=total_orders,
        low_stock_products=[schemas.LowStockProduct.from_orm(p) for p in low_stock],
        recent_orders=recent_orders_data,
    )
