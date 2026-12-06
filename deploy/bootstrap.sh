#!/usr/bin/env bash
#
# One-time server bootstrap for Blur on a single EC2 instance (Ubuntu 24.04).
# Installs Node 22 + Caddy, creates the app user, fetches the repo, builds it,
# and installs the systemd service and Caddy reverse proxy.
#
# Usage (as root):
#   DOMAIN=blur.example.com REPO=git@github.com:Satyam-1o/blur.git \
#     sudo -E bash deploy/bootstrap.sh
#
# Prerequisites:
#   - DNS A record for $DOMAIN already points at this instance's Elastic IP.
#   - For a private repo, add the deploy key first (see deploy/README.md).

set -euo pipefail

DOMAIN="${DOMAIN:?Set DOMAIN, e.g. DOMAIN=blur.example.com}"
REPO="${REPO:?Set REPO, e.g. REPO=git@github.com:Satyam-1o/blur.git}"
APP_DIR="${APP_DIR:-/srv/blur}"
APP_USER="${APP_USER:-blur}"
BRANCH="${BRANCH:-main}"
NODE_MAJOR="${NODE_MAJOR:-22}"
PORT="${PORT:-3000}"

if [[ "$EUID" -ne 0 ]]; then
	echo "Run this script as root (sudo)." >&2
	exit 1
fi

echo "==> Installing system packages"
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get -y install git caddy ca-certificates curl

echo "==> Installing Node ${NODE_MAJOR}"
curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
DEBIAN_FRONTEND=noninteractive apt-get -y install nodejs

echo "==> Creating app user and directory"
if ! id -u "$APP_USER" >/dev/null 2>&1; then
	adduser --system --group --home "$APP_DIR" "$APP_USER"
fi
mkdir -p "$APP_DIR"
chown "$APP_USER":"$APP_USER" "$APP_DIR"

echo "==> Fetching code"
# Init in place rather than clone: the app user's home is $APP_DIR and may
# already contain the SSH deploy key, so the directory is not empty.
if [[ ! -d "$APP_DIR/.git" ]]; then
	sudo -u "$APP_USER" git -C "$APP_DIR" init
	if ! sudo -u "$APP_USER" git -C "$APP_DIR" remote get-url origin >/dev/null 2>&1; then
		sudo -u "$APP_USER" git -C "$APP_DIR" remote add origin "$REPO"
	else
		sudo -u "$APP_USER" git -C "$APP_DIR" remote set-url origin "$REPO"
	fi
fi
sudo -u "$APP_USER" env GIT_SSH_COMMAND="ssh -o StrictHostKeyChecking=accept-new" \
	git -C "$APP_DIR" fetch --all --prune
sudo -u "$APP_USER" git -C "$APP_DIR" reset --hard "origin/${BRANCH}"

echo "==> Building"
sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npm ci --include=dev && npm run build"

echo "==> Installing systemd service"
install -m 644 "$APP_DIR/deploy/blur.service" /etc/systemd/system/blur.service
systemctl daemon-reload
systemctl enable --now blur

echo "==> Installing Caddy config for ${DOMAIN}"
sed "s|blur.example.com|${DOMAIN}|g; s|you@example.com|admin@${DOMAIN}|g" \
	"$APP_DIR/deploy/Caddyfile" > /etc/caddy/Caddyfile
systemctl reload caddy 2>/dev/null || systemctl restart caddy

sleep 2
systemctl is-active --quiet blur
curl -fsS -o /dev/null "http://127.0.0.1:${PORT}/"

echo
echo "Blur is up. Open https://${DOMAIN}/ (Caddy will finish issuing TLS on first hit)."
