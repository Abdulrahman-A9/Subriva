# ============================================================
# AtlasCore SaaS Engine — Dockerfile
# ============================================================

FROM python:3.12-slim

# System deps
RUN apt-get update && apt-get install -y \
    libpq-dev gcc curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy project
COPY . .

# Create staticfiles dir
RUN mkdir -p staticfiles media

# Collect static
RUN python manage.py collectstatic --noinput --settings=atlascore.settings.production || true

EXPOSE 8000

CMD ["gunicorn", "atlascore.wsgi:application", \
     "--bind", "0.0.0.0:8000", \
     "--workers", "4", \
     "--timeout", "120", \
     "--access-logfile", "-", \
     "--error-logfile", "-"]
