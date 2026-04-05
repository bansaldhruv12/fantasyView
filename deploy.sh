#!/bin/bash
set -e

# ─────────────────────────────────────────────────────────
# IPL Fantasy - EC2 Deploy (local build + upload)
# Usage: ./deploy.sh <USER@HOST> <SSH_KEY_PATH> [--seed]
# ─────────────────────────────────────────────────────────

EC2_HOST="${1:?Usage: ./deploy.sh <USER@HOST> <SSH_KEY_PATH> [--seed]}"
SSH_KEY="${2:?Usage: ./deploy.sh <USER@HOST> <SSH_KEY_PATH> [--seed]}"
SEED="${3:-}"
REMOTE_USER=$(echo "$EC2_HOST" | cut -d@ -f1)
REMOTE_DIR="/home/${REMOTE_USER}/ipl-fantasy"

ssh_run() {
  ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$EC2_HOST" "$1"
}

echo "========================================="
echo "  IPL Fantasy - Deploy to EC2"
echo "========================================="

# Step 1: Build locally
echo ""
echo "[1/5] Building locally..."
if [ ! -d ".next" ]; then
  bun next build
else
  echo "  .next/ exists, skipping build (delete .next/ to force rebuild)"
fi

# Step 2: Prepare remote
echo ""
echo "[2/5] Preparing remote server..."
ssh_run "mkdir -p $REMOTE_DIR && (command -v bun &>/dev/null && echo 'Bun ready' || (sudo apt-get install -y unzip &>/dev/null && curl -fsSL https://bun.sh/install | bash)) && echo 'Bun:' \$HOME/.bun/bin/bun --version"

# Step 3: Upload artifacts
echo ""
echo "[3/5] Uploading build artifacts..."
rsync -az --progress \
  -e "ssh -i $SSH_KEY -o StrictHostKeyChecking=no" \
  --exclude='node_modules' \
  --exclude='backend' \
  --exclude='frontend' \
  --exclude='.git' \
  --exclude='.claude' \
  --exclude='*.pem' \
  --delete \
  ./ "$EC2_HOST:$REMOTE_DIR/"

# Step 4: Install deps + env
echo ""
echo "[4/5] Installing dependencies..."
ssh_run "export BUN_INSTALL=\$HOME/.bun && export PATH=\$BUN_INSTALL/bin:\$PATH && cd $REMOTE_DIR && test -f .env.local || printf 'MONGO_URI=mongodb://localhost:27017/fantasy_cricket\nJWT_SECRET=ipl_fantasy_secret_2026\nESPN_SERIES_ID=8048\n' > .env.local && bun install --production"

# Step 4b: Seed
if [ "$SEED" = "--seed" ]; then
  echo ""
  echo "[4b] Seeding database..."
  ssh_run "export BUN_INSTALL=\$HOME/.bun && export PATH=\$BUN_INSTALL/bin:\$PATH && cd $REMOTE_DIR && bun run scripts/seed.ts"
fi

# Step 4c: Auto-resolve unresolved players
echo ""
echo "[4c] Auto-resolving player name mismatches..."
ssh_run "export BUN_INSTALL=\$HOME/.bun && export PATH=\$BUN_INSTALL/bin:\$PATH && cd $REMOTE_DIR && bun run scripts/auto-resolve.ts"

# Step 5: Start PM2
echo ""
echo "[5/5] Starting app..."
ssh_run "export BUN_INSTALL=\$HOME/.bun && export PATH=\$BUN_INSTALL/bin:\$PATH && cd $REMOTE_DIR && (command -v pm2 &>/dev/null || bun add -g pm2) && pm2 delete ipl-fantasy 2>/dev/null; pm2 start ecosystem.config.js && pm2 save && sleep 3 && curl -s http://localhost:5173/api/health"

IP=$(echo "$EC2_HOST" | cut -d@ -f2)
echo ""
echo "========================================="
echo "  Deploy complete!"
echo "  App: http://$IP:5173"
echo "========================================="
