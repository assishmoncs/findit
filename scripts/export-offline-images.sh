#!/usr/bin/env bash
set -euo pipefail

echo "Building FindIt Docker images..."
docker compose build
docker pull mongo:7.0

echo "Exporting images to findit-images.tar..."
docker save -o findit-images.tar findit-web:latest findit-api:latest mongo:7.0

echo "Done! Offline image archive created: findit-images.tar"
echo "To load on an offline machine:"
echo "  docker load -i findit-images.tar"
echo "  docker compose -f docker-compose.offline.yml up -d"
