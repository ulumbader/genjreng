#!/bin/bash

echo "========================================="
echo " Genjreng - Starting deployment..."
echo "========================================="

# ---- 1. Cache configuration ----
echo "[1/5] Caching configuration..."
php artisan config:cache

# ---- 2. Cache routes ----
echo "[2/5] Caching routes..."
php artisan route:cache

# ---- 3. Run migrations (don't crash if DB not ready yet) ----
echo "[3/5] Running database migrations..."
MAX_RETRIES=5
RETRY_DELAY=5
for i in $(seq 1 $MAX_RETRIES); do
    if php artisan migrate --force 2>&1; then
        echo "  ✓ Migrations completed successfully."
        break
    else
        if [ $i -eq $MAX_RETRIES ]; then
            echo "  ✗ Migrations failed after $MAX_RETRIES attempts. Starting app anyway..."
            echo "  → Check your database connection variables in Railway."
        else
            echo "  → Attempt $i/$MAX_RETRIES failed. Retrying in ${RETRY_DELAY}s..."
            sleep $RETRY_DELAY
        fi
    fi
done

# ---- 4. Create storage symlink ----
echo "[4/5] Creating storage symlink..."
php artisan storage:link --force 2>/dev/null || true

# ---- 5. Configure Apache port for Railway ----
echo "[5/5] Configuring Apache..."

# Railway injects PORT env variable — default to 80 if not set
PORT="${PORT:-80}"

# Force a single MPM before startup to avoid "More than one MPM loaded"
for mod in mpm_event mpm_worker; do
    a2dismod "$mod" 2>/dev/null || true
    rm -f "/etc/apache2/mods-enabled/${mod}.load"
    rm -f "/etc/apache2/mods-enabled/${mod}.conf"
done

a2enmod mpm_prefork 2>/dev/null || true

# Update Apache to listen on Railway's port
sed -i "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -i "s/:80/:${PORT}/g" /etc/apache2/sites-available/000-default.conf

echo "========================================="
echo " Genjreng API is starting on port ${PORT}"
echo "========================================="

# Start Apache in foreground
exec apache2-foreground
