#!/bin/bash
set -e

# ─────────────────────────────────────────────────────────
# IPL Fantasy - EC2 Deployment Script
# Usage: ./deploy.sh <EC2_HOST> <SSH_KEY_PATH> [--seed]
# Example: ./deploy.sh ec2-user@54.123.45.67 ~/.ssh/my-key.pem --seed
# ─────────────────────────────────────────────────────────

EC2_HOST="${1:?Usage: ./deploy.sh <EC2_HOST> <SSH_KEY_PATH> [--seed]}"
SSH_KEY="${2:?Usage: ./deploy.sh <EC2_HOST> <SSH_KEY_PATH> [--seed]}"
SEED="${3:-}"
REMOTE_USER=$(echo "$EC2_HOST" | cut -d@ -f1)
REMOTE_DIR="/home/${REMOTE_USER}/ipl-fantasy"
REPO_URL="$(git config --get remote.origin.url)"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

SSH_CMD="ssh -i $SSH_KEY -o StrictHostKeyChecking=no"

echo "========================================="
echo "  IPL Fantasy - Deploying to EC2"
echo "========================================="
echo "  Host:   $EC2_HOST"
echo "  Branch: $BRANCH"
echo "  Dir:    $REMOTE_DIR"
echo "========================================="

# Step 1: Pull latest code
echo ""
echo "[1/5] Pulling latest code..."
$SSH_CMD $EC2_HOST << EOF
  cd $REMOTE_DIR || { echo "Directory not found. Run setup-ec2.sh first."; exit 1; }
  git fetch origin
  git reset --hard origin/$BRANCH
EOF

# Step 2: Install dependencies
echo ""
echo "[2/5] Installing dependencies..."
$SSH_CMD $EC2_HOST << EOF
  cd $REMOTE_DIR
  if command -v bun &> /dev/null; then
    bun install --frozen-lockfile 2>/dev/null || bun install
  else
    npm ci
  fi
EOF

# Step 3: Build
echo ""
echo "[3/5] Building Next.js..."
$SSH_CMD $EC2_HOST << EOF
  cd $REMOTE_DIR
  npm run build
EOF

# Step 4: Seed (optional)
if [ "$SEED" = "--seed" ]; then
  echo ""
  echo "[4/5] Running database seed..."
  $SSH_CMD $EC2_HOST << EOF
    cd $REMOTE_DIR
    npm run seed
EOF
else
  echo ""
  echo "[4/5] Skipping seed (use --seed flag to seed)"
fi

# Step 5: Restart PM2
echo ""
echo "[5/5] Restarting PM2..."
$SSH_CMD $EC2_HOST << EOF
  cd $REMOTE_DIR
  pm2 reload ecosystem.config.js --update-env || pm2 start ecosystem.config.js
  pm2 save
EOF

# Verify health
echo ""
echo "Verifying health endpoint..."
sleep 3
HEALTH=$($SSH_CMD $EC2_HOST "curl -s http://localhost:3000/api/health" 2>/dev/null || echo '{"status":"error"}')
echo "Health: $HEALTH"

echo ""
echo "========================================="
echo "  Deployment complete!"
echo "========================================="
