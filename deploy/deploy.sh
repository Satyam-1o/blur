#!/usr/bin/env bash
#
# Deploy the latest main branch to an already-bootstrapped Blur server.
#
# Usage (as root):
#   sudo /srv/blur/deploy/deploy.sh
#
# Or run remotely over AWS SSM Run Command (AWS-RunShellScript):
#   yum/apt:  /srv/blur/deploy/deploy.sh
#
# Restarts the single Node process. Active live matches are dropped — deploy
# during quiet periods.

set -euo pipefail

APP_DIR="${APP_DIR:-/srv/blur}"
APP_USER="${APP_USER:-blur}"
BRANCH="${BRANCH:-main}"
SERVICE="${SERVICE:-blur}"
PORT="${PORT:-3000}"

if [[ "$EUID" -ne 0 ]]; then
	echo "Run this script as root (sudo)." >&2
	exit 1
fi

cd "$APP_DIR"

echo "==> Fetching origin/${BRANCH}"
sudo -u "$APP_USER" env GIT_SSH_COMMAND="ssh -o StrictHostKeyChecking=accept-new" \
	git -C "$APP_DIR" fetch --all --prune
sudo -u "$APP_USER" git -C "$APP_DIR" reset --hard "origin/${BRANCH}"

echo "==> Installing dependencies"
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npm ci --include=dev"

echo "==> Building"
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npm run build"

echo "==> Restarting ${SERVICE}"
systemctl restart "$SERVICE"
sleep 2
systemctl is-active --quiet "$SERVICE"

echo "==> Smoke check"
curl -fsS -o /dev/null "http://127.0.0.1:${PORT}/"

echo "Deploy complete ($(sudo -u "$APP_USER" git rev-parse --short HEAD))."
