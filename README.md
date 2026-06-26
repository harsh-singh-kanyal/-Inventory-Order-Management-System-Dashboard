# ⚡ InvTrack — Inventory & Order Management System

> A production-ready full-stack web application for managing products, customers, and orders with real-time inventory tracking.

![Tech Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi)
![Tech Stack](https://img.shields.io/badge/Frontend-React%20+%20Vite-61DAFB?style=flat-square&logo=react)
![Tech Stack](https://img.shields.io/badge/Database-PostgreSQL-336791?style=flat-square&logo=postgresql)
![Tech Stack](https://img.shields.io/badge/Container-Docker-2496ED?style=flat-square&logo=docker)

---

## 📌 Project Overview

InvTrack is a full-stack inventory and order management platform built for a Software Engineer technical assessment. It demonstrates:

- **Transactional stock management** — stock is deducted and restored atomically
- **Server-side business logic** — total amounts calculated server-side, never trusted from frontend
- **Production Docker setup** — multi-stage builds, health checks, named volumes
- **Professional UI** — dark glassmorphism design with responsive layout

---

## ✨ Features

| Feature | Details |
|---|---|
| **Product Management** | Add, edit, delete products; SKU uniqueness enforcement; low-stock badges |
| **Customer Management** | Add, view, delete customers; email uniqueness & format validation |
| **Order Management** | Create multi-item orders; auto stock deduction; order cancellation restores stock |
| **Inventory Tracking** | Real-time stock tracking; low-stock alerts on dashboard |
| **Dashboard** | Summary stats, recent orders, low-stock alerts |
| **REST API** | Full CRUD with proper HTTP status codes; Swagger at `/docs` |
| **Validation** | Backend Pydantic validation + frontend form validation |
| **Error Handling** | 409 for duplicate SKU/email, 400 for insufficient stock, 404 for not found |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router v6, Vite, Axios |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2 |
| **Database** | PostgreSQL 16 |
| **Containerization** | Docker (multi-stage builds), Docker Compose |
| **Serving** | Uvicorn (backend), Nginx Alpine (frontend) |

---

## 📁 Folder Structure

```
inventory-order-management-system/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app + lifespan + CORS + routers
│   │   ├── database.py      # SQLAlchemy engine + session dependency
│   │   ├── models.py        # ORM models (Product, Customer, Order, OrderItem)
│   │   ├── schemas.py       # Pydantic request/response schemas
│   │   ├── crud.py          # Business logic (stock deduction, validation)
│   │   ├── seed.py          # Sample data seeder
│   │   └── routes/
│   │       ├── products.py
│   │       ├── customers.py
│   │       ├── orders.py
│   │       └── dashboard.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .dockerignore
│
├── frontend/
│   ├── src/
│   │   ├── api/axios.js     # Axios instance with VITE_API_URL
│   │   ├── components/      # Navbar, StatCard, Loading, ConfirmModal
│   │   ├── pages/           # Dashboard, Products, Customers, Orders, OrderDetails
│   │   ├── App.jsx          # Router + sidebar
│   │   ├── main.jsx         # React entry
│   │   └── styles.css       # Dark theme design system
│   ├── index.html
│   ├── vite.config.js
│   ├── nginx.conf
│   ├── Dockerfile
│   └── .dockerignore
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### Option A — Docker Compose (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/inventory-order-management-system.git
cd inventory-order-management-system

# 2. Create environment file
cp .env.example .env
# Edit .env to set your POSTGRES_PASSWORD

# 3. Build and start all services
docker compose up --build

# 4. Access the application
#    Frontend:  http://localhost:8080
#    Backend:   http://localhost:8000
#    API Docs:  http://localhost:8000/docs
```

### Option B — Local Development (Without Docker)

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/inventory_db"
export CORS_ORIGINS="http://localhost:5173"

# Ensure PostgreSQL is running and the DB exists, then:
uvicorn app.main:app --reload --port 8000
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Set env variable
echo "VITE_API_URL=http://localhost:8000" > .env

# Start dev server
npm run dev
# Open http://localhost:5173
```

---

## 🌐 API Endpoints

### Products

| Method | Endpoint | Description | Status |
|---|---|---|---|
| POST | `/products/` | Create product | 201 / 409 |
| GET | `/products/` | List all products | 200 |
| GET | `/products/{id}` | Get product by ID | 200 / 404 |
| PUT | `/products/{id}` | Update product | 200 / 404 / 409 |
| DELETE | `/products/{id}` | Delete product | 204 / 404 |

### Customers

| Method | Endpoint | Description | Status |
|---|---|---|---|
| POST | `/customers/` | Create customer | 201 / 409 |
| GET | `/customers/` | List all customers | 200 |
| GET | `/customers/{id}` | Get customer by ID | 200 / 404 |
| DELETE | `/customers/{id}` | Delete customer | 204 / 404 |

### Orders

| Method | Endpoint | Description | Status |
|---|---|---|---|
| POST | `/orders/` | Create order (deducts stock) | 201 / 400 / 404 |
| GET | `/orders/` | List all orders | 200 |
| GET | `/orders/{id}` | Get order with items | 200 / 404 |
| DELETE | `/orders/{id}` | Cancel order (restores stock) | 204 / 404 |

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard/summary` | Stats + low stock + recent orders |

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Root health check |
| GET | `/health` | Docker/K8s probe |

---

## 🔧 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `POSTGRES_USER` | PostgreSQL username | `ioms_user` |
| `POSTGRES_PASSWORD` | PostgreSQL password | *(required)* |
| `POSTGRES_DB` | Database name | `inventory_db` |
| `DATABASE_URL` | Full PostgreSQL connection string | Constructed from above |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:8080` |
| `VITE_API_URL` | Backend API URL for the frontend build | `http://localhost:8000` |

---

## 🧪 Testing the API

Once running, visit **http://localhost:8000/docs** for interactive Swagger UI.

### Using curl

```bash
# Create a product
curl -X POST http://localhost:8000/products/ \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product","sku":"TEST-001","price":29.99,"quantity_in_stock":100}'

# Create a customer
curl -X POST http://localhost:8000/customers/ \
  -H "Content-Type: application/json" \
  -d '{"full_name":"John Doe","email":"john@example.com","phone":"+1-555-0100"}'

# Create an order (use real IDs from above responses)
curl -X POST http://localhost:8000/orders/ \
  -H "Content-Type: application/json" \
  -d '{"customer_id":1,"items":[{"product_id":1,"quantity":3}]}'

# Get dashboard summary
curl http://localhost:8000/dashboard/summary

# Test insufficient stock (will return 400)
curl -X POST http://localhost:8000/orders/ \
  -H "Content-Type: application/json" \
  -d '{"customer_id":1,"items":[{"product_id":1,"quantity":99999}]}'

# Test duplicate SKU (will return 409)
curl -X POST http://localhost:8000/products/ \
  -H "Content-Type: application/json" \
  -d '{"name":"Another Product","sku":"TEST-001","price":9.99,"quantity_in_stock":10}'
```

---

## 🚢 Deployment Guide

### Backend → Render

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add Environment Variables:
   - `DATABASE_URL` → Your Render PostgreSQL connection string
   - `CORS_ORIGINS` → Your Vercel frontend URL
6. Add a **PostgreSQL** database in Render and link the connection string

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your GitHub repository
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable:
   - `VITE_API_URL` → Your Render backend URL (e.g. `https://your-app.onrender.com`)
5. Deploy!

> ⚠️ **Important:** After deploying, update `CORS_ORIGINS` on Render to include your Vercel URL.

---

## 🐳 Docker Hub

### Push Backend Image

```bash
# Build and tag
docker build -t YOUR_DOCKERHUB_USERNAME/ioms-backend:latest ./backend

# Login to Docker Hub
docker login

# Push
docker push YOUR_DOCKERHUB_USERNAME/ioms-backend:latest

# Pull on any machine
docker pull YOUR_DOCKERHUB_USERNAME/ioms-backend:latest
```

### Push Frontend Image

```bash
docker build -t YOUR_DOCKERHUB_USERNAME/ioms-frontend:latest ./frontend
docker push YOUR_DOCKERHUB_USERNAME/ioms-frontend:latest
```

---

## ✅ Testing Checklist

### Backend Logic
- [ ] `POST /products/` creates product and returns 201
- [ ] Duplicate SKU returns 409 Conflict
- [ ] `PUT /products/{id}` updates product fields
- [ ] `DELETE /products/{id}` removes product
- [ ] `POST /customers/` with duplicate email returns 409
- [ ] Invalid email format returns 422
- [ ] `POST /orders/` deducts stock from products
- [ ] Order with insufficient stock returns 400
- [ ] `DELETE /orders/{id}` restores product stock
- [ ] `GET /dashboard/summary` returns correct counts

### Frontend UI
- [ ] Dashboard loads with stat cards
- [ ] Products page shows all products with stock badges
- [ ] Can add a new product from the slide-in panel
- [ ] Can edit an existing product
- [ ] Delete product shows confirmation modal
- [ ] Customers page shows all customers with avatar initials
- [ ] Can add a customer with email validation
- [ ] Orders page shows all orders
- [ ] New order builder allows selecting customer + multiple products
- [ ] Live price preview updates as items are added
- [ ] Placing order navigates back to order list
- [ ] Order Details page shows all line items and totals
- [ ] Cancel order shows confirmation modal and restores stock
- [ ] Sidebar navigation is active on current page
- [ ] Responsive on mobile viewport

### Docker
- [ ] `docker compose up --build` starts all 3 services
- [ ] Frontend accessible at http://localhost:8080
- [ ] Backend accessible at http://localhost:8000
- [ ] Swagger UI at http://localhost:8000/docs
- [ ] PostgreSQL data persists after `docker compose restart`

---

## 📸 Screenshots

> Add your screenshots here after deploying:

| Page | Screenshot |
|---|---|
| Dashboard | *(screenshot)* |
| Products | *(screenshot)* |
| Customers | *(screenshot)* |
| Orders | *(screenshot)* |
| Order Details | *(screenshot)* |

---

## 🔗 Submission Links

| Resource | URL |
|---|---|
| GitHub Repository | `https://github.com/YOUR_USERNAME/inventory-order-management-system` |
| Live Frontend | `https://YOUR_APP.vercel.app` |
| Live Backend API | `https://YOUR_APP.onrender.com` |
| Swagger Docs | `https://YOUR_APP.onrender.com/docs` |
| Docker Hub — Backend | `https://hub.docker.com/r/YOUR_USERNAME/ioms-backend` |
| Docker Hub — Frontend | `https://hub.docker.com/r/YOUR_USERNAME/ioms-frontend` |

---

## 📄 License

MIT © 2024
