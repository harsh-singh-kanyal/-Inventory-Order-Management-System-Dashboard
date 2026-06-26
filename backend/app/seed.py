"""
Seed script — populates the database with realistic sample data.
Run with: python -m app.seed
"""

import os
import sys
from sqlalchemy.orm import Session

# Ensure app package is importable when running as a script
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.database import SessionLocal, engine
from app import models

models.Base.metadata.create_all(bind=engine)


SAMPLE_PRODUCTS = [
    {"name": "Wireless Bluetooth Headphones", "sku": "ELEC-001", "price": 79.99, "quantity_in_stock": 150},
    {"name": "Mechanical Keyboard RGB", "sku": "ELEC-002", "price": 129.99, "quantity_in_stock": 75},
    {"name": "27-inch 4K Monitor", "sku": "ELEC-003", "price": 349.99, "quantity_in_stock": 30},
    {"name": "USB-C Docking Station", "sku": "ELEC-004", "price": 89.99, "quantity_in_stock": 60},
    {"name": "Ergonomic Office Chair", "sku": "FURN-001", "price": 299.99, "quantity_in_stock": 20},
    {"name": "Standing Desk Converter", "sku": "FURN-002", "price": 189.99, "quantity_in_stock": 8},   # Low stock
    {"name": "Laptop Cooling Pad", "sku": "ELEC-005", "price": 34.99, "quantity_in_stock": 200},
    {"name": "Webcam Full HD 1080p", "sku": "ELEC-006", "price": 59.99, "quantity_in_stock": 5},       # Low stock
    {"name": "Smart LED Desk Lamp", "sku": "HOME-001", "price": 49.99, "quantity_in_stock": 120},
    {"name": "Portable SSD 1TB", "sku": "STOR-001", "price": 109.99, "quantity_in_stock": 3},          # Low stock
]

SAMPLE_CUSTOMERS = [
    {"full_name": "Alice Johnson", "email": "alice.johnson@example.com", "phone": "+1-555-0101"},
    {"full_name": "Bob Martinez", "email": "bob.martinez@example.com", "phone": "+1-555-0102"},
    {"full_name": "Carol Williams", "email": "carol.williams@example.com", "phone": "+1-555-0103"},
    {"full_name": "David Chen", "email": "david.chen@example.com", "phone": "+1-555-0104"},
    {"full_name": "Eva Patel", "email": "eva.patel@example.com", "phone": "+1-555-0105"},
]


def seed_database():
    db: Session = SessionLocal()
    try:
        # Skip if already seeded
        if db.query(models.Product).count() > 0:
            print("Database already has data — skipping seed.")
            return

        print("Seeding products...")
        products = []
        for p in SAMPLE_PRODUCTS:
            product = models.Product(**p)
            db.add(product)
            products.append(product)
        db.flush()

        print("Seeding customers...")
        customers = []
        for c in SAMPLE_CUSTOMERS:
            customer = models.Customer(**c)
            db.add(customer)
            customers.append(customer)
        db.flush()

        print("Seeding sample orders...")
        # Order 1: Alice buys headphones + keyboard
        order1 = models.Order(customer_id=customers[0].id, total_amount=0.0)
        db.add(order1)
        db.flush()
        item1a = models.OrderItem(order_id=order1.id, product_id=products[0].id, quantity=2,
                                   unit_price=79.99, line_total=159.98)
        item1b = models.OrderItem(order_id=order1.id, product_id=products[1].id, quantity=1,
                                   unit_price=129.99, line_total=129.99)
        order1.total_amount = 289.97
        products[0].quantity_in_stock -= 2
        products[1].quantity_in_stock -= 1
        db.add_all([item1a, item1b])

        # Order 2: Bob buys monitor
        order2 = models.Order(customer_id=customers[1].id, total_amount=349.99)
        db.add(order2)
        db.flush()
        item2 = models.OrderItem(order_id=order2.id, product_id=products[2].id, quantity=1,
                                  unit_price=349.99, line_total=349.99)
        products[2].quantity_in_stock -= 1
        db.add(item2)

        db.commit()
        print("Seed complete! Sample products, customers, and orders created.")

    except Exception as e:
        db.rollback()
        print(f"Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
