# Deploying Blur on a single EC2 instance

The simplest production setup: one Ubuntu EC2 box running the Next.js server
under systemd, fronted by Caddy for automatic HTTPS. No Docker, no load
balancer, no CI required.

> **Why one instance?** Live matches keep rooms in the Node process's memory
> and push updates over Server-Sent Events. That only works on a single
> long-running process. Never run PM2 cluster mode, multiple replicas, or an
> autoscaling group.

Solo play, daily sets, challenge links, and history are all client-side and
need no backend. No runtime secrets are required.

## Contents

| File | Purpose |
| --- | --- |
| `deploy/bootstrap.sh` | One-time server setup: Node 22, Caddy, fetch, build, install services |
| `deploy/blur.service` | systemd unit for the app |
| `deploy/Caddyfile` | Reverse proxy + automatic TLS + SSE flushing |
| `deploy/deploy.sh` | Pull, rebuild, restart (used for every later deploy) |

## 0. Prerequisites

- An AWS account and a domain you can edit (Route 53 or elsewhere).
- Ability to create an EC2 instance, security group, and Elastic IP.

## 1. Launch the instance

- **AMI:** Ubuntu 24.04 LTS
- **Type:** `t4g.small` (2 GB) — enough to build and run comfortably
- **Storage:** 20 GB gp3
- **Security group inbound:**
  - `80` and `443` from `0.0.0.0/0`
  - `22` from **your IP only** (or none at all if you use AWS SSM Session Manager)
- Allocate an **Elastic IP** and associate it with the instance.

## 2. Point DNS at it

Create an `A` record (e.g. `blur.example.com`) → the Elastic IP. Caddy needs
this to resolve before it can issue a certificate.

## 3. One-time bootstrap

The repo is private, so give the server a read-only deploy key and fetch over
SSH. On the server:

```bash
sudo adduser --system --group --home /srv/blur blur
sudo -u blur mkdir -p /srv/blur/.ssh
sudo -u blur ssh-keygen -t ed25519 -f /srv/blur/.ssh/id_ed25519 -N "" -C blur-deploy
cat /srv/blur/.ssh/id_ed25519.pub
#   → add this key in GitHub → Settings → Deploy keys (read-only)
```

Copy the bootstrap script up from your local checkout, then run it:

```bash
# from your machine:
scp deploy/bootstrap.sh ubuntu@<server-ip>:~/

# back on the server:
DOMAIN=blur.example.com REPO=git@github.com:Satyam-1o/blur.git \
  sudo -E bash ~/bootstrap.sh
```

`bootstrap.sh` installs Node 22 and Caddy, creates the `blur` user, fetches to
`/srv/blur`, builds, installs the systemd unit and Caddy config, and starts
everything. Visit `https://blur.example.com/`.

If the first request is slow, that's Caddy issuing the certificate — watch it
with `sudo journalctl -u caddy -f`.

## 4. Deploy future updates

```bash
sudo /srv/blur/deploy/deploy.sh
```

That's it: fetch `origin/main`, `npm ci`, `npm run build`, restart the service,
and smoke-check `http://127.0.0.1:3000/`.

### Via AWS SSM (no SSH needed)

```bash
aws ssm send-command \
  --document-name AWS-RunShellScript \
  --instance-ids i-XXXXXXXXXXXX \
  --parameters commands=/srv/blur/deploy/deploy.sh
```

## 5. Rollback

```bash
cd /srv/blur
sudo -u blur git log --oneline -5          # find the last good commit
sudo -u blur git reset --hard <sha>
sudo -u blur bash -lc 'npm ci --include=dev && npm run build'
sudo systemctl restart blur
```

(Or snapshot the instance before risky changes.)

## 6. Verify

- `https://blur.example.com/` loads with a valid certificate.
- Start the reel → round 1, blur stays constant.
- Play → Home → Start → a fresh reel (not the previous result).
- Finish → History shows the game; legacy history renders.
- A live match works across two browser tabs (SSE updates live).
- `systemctl status blur` is active; `journalctl -u blur -f` shows no errors.

## Notes & limits

- **Deploys drop active live matches.** Rooms are in memory by design; schedule
  deploys for quiet periods.
- Keep the app bound to `127.0.0.1:3000`; only Caddy is public.
- **Caddy has no built-in rate limiting.** `POST /api/rooms` is unauthenticated
  and RAM-backed, so if the site is public, consider adding a small app-level
  per-IP limiter or a Caddy built with `caddy-ratelimit`.
- Keep the machine patched (`unattended-upgrades` is on by default on Ubuntu)
  and keep NTP healthy — live mode trusts server time.
- **Scale-out is not supported** without moving rooms to an external store
  (e.g. ElastiCache Redis with pub/sub) and removing the in-memory ticker.

## Cost

`t4g.small` (~$12/mo) + 20 GB gp3 (~$1.6/mo) + Elastic IP (free while attached)
+ Route 53 hosted zone (~$0.50/mo) ≈ **$14–15/mo**.

## Daily challenge

- The daily reel draws from `data/daily-movies.json` (niche pool) and rotates
  deterministically by local date, so everyone sees the same ten posters on the
  same day and consecutive days never overlap.
- To hand-pick a day, add `"YYYY-MM-DD": [tmdbId, ...]` under `"overrides"` in
  `data/daily-overrides.json` and redeploy. The automatic rotation is the
  default; overrides only replace the reel for the listed dates.
- Daily scores are stored per browser (localStorage) and shown on the front
  page (today's score, best daily, streak). They need no backend.
