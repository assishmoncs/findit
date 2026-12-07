#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Validating Docker Compose config ==="
docker compose config > /dev/null
echo "OK: docker-compose.yml is valid."

echo "=== 2. Building & starting containers ==="
docker compose up --build -d

echo "=== 3. Waiting for API health through Nginx (http://localhost:8080/api/v1/health) ==="
for i in {1..30}; do
  if curl -fsS http://localhost:8080/api/v1/health | grep -q '"database":"connected"'; then
    echo "OK: API & MongoDB healthy through Nginx."
    break
  fi
  sleep 2
done

echo "=== 4. Verifying Frontend & SEO routes ==="
curl -fsS http://localhost:8080/ | grep -q "FindIt"
curl -fsS http://localhost:8080/robots.txt | grep -q "Disallow: /app/"
curl -fsS http://localhost:8080/sitemap.xml | grep -q "<urlset"
echo "OK: Frontend and SEO endpoints verified."

echo "=== 5. Verifying Demo Seeded Colleges ==="
curl -fsS http://localhost:8080/api/v1/public/colleges | grep -q "vit-chennai"
echo "OK: Seeded demo colleges accessible."

echo "=== 6. Verifying Persistence Across Restart ==="
docker compose restart
sleep 5
curl -fsS http://localhost:8080/api/v1/public/colleges | grep -q "vit-chennai"
echo "OK: MongoDB volume preserved data across container restart."
