# syntax=docker/dockerfile:1

# ── Stage: Runtime ───────────────────────────────────────────────────────────
FROM python:3.12-slim

# Set working directory
WORKDIR /app

# Install system dependencies (needed by psycopg2-binary)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies first (leverage Docker cache)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source
COPY . .

# Expose port
EXPOSE 8000

# Run with uvicorn
# --host 0.0.0.0 is required so Docker can route traffic to the container
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
