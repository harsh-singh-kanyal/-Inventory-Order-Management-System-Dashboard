"""
Dashboard API router — summary stats and analytics for the home page.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from datetime import datetime, timedelta

from ..database import get_db
from .. import crud, schemas, models

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=schemas.DashboardSummary)
def dashboard_summary(db: Session = Depends(get_db)):
    """
    Returns aggregated stats:
    - total_products, total_customers, total_orders
    - low_stock_products (quantity <= 10)
    - recent_orders (latest 5)
    """
    return crud.get_dashboard_summary(db)


@router.get("/analytics")
def dashboard_analytics(db: Session = Depends(get_db)):
    """
    Returns rich analytics data for professional dashboard charts:
    - Revenue total & average order value
    - Order status distribution (for donut chart)
    - Category breakdown by SKU prefix (for bar chart)
    - Stock level distribution (healthy/low/critical)
    - Top selling products
    - Revenue by recent orders (for area/line chart)
    """
    # ── Revenue metrics ──────────────────────────────────────────────────
    total_revenue = db.query(func.sum(models.Order.total_amount)).scalar() or 0.0
    total_orders = db.query(func.count(models.Order.id)).scalar() or 0
    avg_order_value = round(total_revenue / total_orders, 2) if total_orders > 0 else 0.0

    # ── Order status distribution ────────────────────────────────────────
    status_counts = (
        db.query(models.Order.status, func.count(models.Order.id))
        .group_by(models.Order.status)
        .all()
    )
    order_status_distribution = [
        {"status": s.value if hasattr(s, "value") else s, "count": c}
        for s, c in status_counts
    ]

    # ── Category breakdown (from SKU prefix) ─────────────────────────────
    products = db.query(models.Product).all()
    category_map = {}
    for p in products:
        prefix = p.sku.split("-")[0] if "-" in p.sku else "OTHER"
        category_names = {
            "ELEC": "Electronics",
            "FURN": "Furniture",
            "HOME": "Home & Living",
            "STOR": "Storage",
            "OTHER": "Other",
        }
        cat_name = category_names.get(prefix, prefix)
        if cat_name not in category_map:
            category_map[cat_name] = {"count": 0, "total_stock": 0, "total_value": 0.0}
        category_map[cat_name]["count"] += 1
        category_map[cat_name]["total_stock"] += p.quantity_in_stock
        category_map[cat_name]["total_value"] += round(p.price * p.quantity_in_stock, 2)

    category_breakdown = [
        {"category": k, "product_count": v["count"], "total_stock": v["total_stock"], "inventory_value": round(v["total_value"], 2)}
        for k, v in category_map.items()
    ]

    # ── Stock level distribution ─────────────────────────────────────────
    critical_products = db.query(models.Product).filter(models.Product.quantity_in_stock <= 5).all()
    low_products = db.query(models.Product).filter(
        models.Product.quantity_in_stock > 5,
        models.Product.quantity_in_stock <= 20
    ).all()
    healthy_products = db.query(models.Product).filter(models.Product.quantity_in_stock > 20).all()

    stock_distribution = [
        {"level": "Critical", "count": len(critical_products), "color": "#ef4444", "products": [{"name": p.name, "stock": p.quantity_in_stock} for p in critical_products]},
        {"level": "Low", "count": len(low_products), "color": "#f59e0b", "products": [{"name": p.name, "stock": p.quantity_in_stock} for p in low_products]},
        {"level": "Healthy", "count": len(healthy_products), "color": "#22c55e", "products": [{"name": p.name, "stock": p.quantity_in_stock} for p in healthy_products]},
    ]

    # ── Top selling products ─────────────────────────────────────────────
    top_products = (
        db.query(
            models.Product.name,
            func.sum(models.OrderItem.quantity).label("total_sold"),
            func.sum(models.OrderItem.line_total).label("total_revenue"),
        )
        .join(models.OrderItem, models.OrderItem.product_id == models.Product.id)
        .group_by(models.Product.name)
        .order_by(func.sum(models.OrderItem.line_total).desc())
        .limit(5)
        .all()
    )

    top_products_data = [
        {"name": name, "total_sold": int(sold), "revenue": round(float(rev), 2)}
        for name, sold, rev in top_products
    ]

    # ── Total inventory value ────────────────────────────────────────────
    total_inventory_value = sum(
        p.price * p.quantity_in_stock for p in products
    )

    # ── Revenue by order (for sparkline / area chart) ────────────────────
    all_orders = (
        db.query(models.Order)
        .order_by(models.Order.created_at.asc())
        .all()
    )
    revenue_timeline = [
        {
            "order_id": o.id,
            "amount": round(o.total_amount, 2),
            "date": o.created_at.isoformat(),
            "status": o.status.value if hasattr(o.status, "value") else o.status,
        }
        for o in all_orders
    ]

    return {
        "total_revenue": round(total_revenue, 2),
        "total_orders": total_orders,
        "avg_order_value": avg_order_value,
        "total_inventory_value": round(total_inventory_value, 2),
        "order_status_distribution": order_status_distribution,
        "category_breakdown": category_breakdown,
        "stock_distribution": stock_distribution,
        "top_products": top_products_data,
        "revenue_timeline": revenue_timeline,
    }
