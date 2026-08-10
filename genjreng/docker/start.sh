#!/bin/bash
set -e

echo "========================================="
echo " Genjreng - Starting deployment..."
echo "========================================="

# ---- 1. Cache configuration ----
echo "[1/5] Caching configuration..."
php artisan config:cache

# ---- 2. Cache routes ----
echo "[2/5] Caching routes..."
php artisan route:cache

# ---- 3. Run migrations ----
echo "[3/5] Running database migrations..."
php artisan migrate --force

# ---- 4. Create storage symlink ----
echo "[4/5] Creating storage symlink..."
php artisan storage:link --force 2>/dev/null || true

# ---- 5. Configure Apache port for Railway ----
echo "[5/5] Configuring Apache..."

# Railway injects PORT env variable — default to 80 if not set
PORT="${PORT:-80}"

# Update Apache to listen on Railway's port
sed -i "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -i "s/:80/:${PORT}/g" /etc/apache2/sites-available/000-default.conf

echo "========================================="
echo " Genjreng API is starting on port ${PORT}"
echo "========================================="

# Start Apache in foreground
exec apache2-foreground
