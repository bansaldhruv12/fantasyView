#!/bin/bash
set -e

# ─────────────────────────────────────────────────────────
# IPL Fantasy - One-time EC2 Setup Script
# Usage: ./scripts/setup-ec2.sh <EC2_HOST> <SSH_KEY_PATH> <GIT_REPO_URL>
# Example: ./scripts/setup-ec2.sh ec2-user@54.123.45.67 ~/.ssh/my-key.pem git@github.com:user/repo.git
# ─────────────────────────────────────────────────────────

EC2_HOST="${1:?Usage: ./scripts/setup-ec2.sh <EC2_HOST> <SSH_KEY_PATH> <GIT_REPO_URL>}"
SSH_KEY="${2:?Usage: ./scripts/setup-ec2.sh <EC2_HOST> <SSH_KEY_PATH> <GIT_REPO_URL>}"
GIT_REPO="${3:?Usage: ./scripts/setup-ec2.sh <EC2_HOST> <SSH_KEY_PATH> <GIT_REPO_URL>}"
REMOTE_USER=$(echo "$EC2_HOST" | cut -d@ -f1)
REMOTE_DIR="/home/${REMOTE_USER}/ipl-fantasy"

SSH_CMD="ssh -i $SSH_KEY -o StrictHostKeyChecking=no"

echo "========================================="
echo "  IPL Fantasy - EC2 Initial Setup"
echo "========================================="
echo "  Host: $EC2_HOST"
echo "  Repo: $GIT_REPO"
echo "========================================="

# Step 1: Install Node.js via nvm
echo ""
echo "[1/6] Installing Node.js..."
$SSH_CMD $EC2_HOST << 'EOF'
  # Install nvm if not present
  if [ ! -d "$HOME/.nvm" ]; then
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
  fi
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
  nvm install 22
  nvm alias default 22
  node -v && npm -v
EOF

# Step 2: Install PM2
echo ""
echo "[2/6] Installing PM2..."
$SSH_CMD $EC2_HOST << 'EOF'
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
  npm install -g pm2
  pm2 --version
EOF

# Step 3: Install MongoDB
echo ""
echo "[3/6] Installing MongoDB..."
$SSH_CMD $EC2_HOST << 'MONGO_EOF'
  if command -v mongod &> /dev/null; then
    echo "MongoDB already installed"
  else
    # Amazon Linux 2023 / AL2
    cat <<'REPO' | sudo tee /etc/yum.repos.d/mongodb-org-7.0.repo
[mongodb-org-7.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/amazon/2023/mongodb-org/7.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://pgp.mongodb.com/server-7.0.asc
REPO
    sudo yum install -y mongodb-org || echo "MongoDB install failed - you may need to install manually"
    sudo systemctl start mongod
    sudo systemctl enable mongod
  fi
  mongod --version 2>/dev/null || echo "MongoDB version check skipped"
MONGO_EOF

# Step 4: Clone repo
echo ""
echo "[4/6] Cloning repository..."
$SSH_CMD $EC2_HOST << EOF
  if [ -d "$REMOTE_DIR" ]; then
    echo "Directory exists, pulling latest..."
    cd $REMOTE_DIR && git pull
  else
    git clone $GIT_REPO $REMOTE_DIR
    cd $REMOTE_DIR
  fi
EOF

# Step 5: Setup .env.local
echo ""
echo "[5/6] Setting up environment..."
$SSH_CMD $EC2_HOST << EOF
  cd $REMOTE_DIR
  if [ ! -f .env.local ]; then
    cat > .env.local << 'ENVEOF'
MONGO_URI=mongodb://localhost:27017/fantasy_cricket
JWT_SECRET=ipl_fantasy_secret_2026
ESPN_SERIES_ID=8048
ENVEOF
    echo ".env.local created"
  else
    echo ".env.local already exists"
  fi
EOF

# Step 6: Install, build, seed, start
echo ""
echo "[6/6] Installing deps, building, seeding..."
$SSH_CMD $EC2_HOST << 'EOF'
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
  cd /home/ec2-user/ipl-fantasy
  npm ci
  npm run build
  npm run seed
  pm2 start ecosystem.config.js
  pm2 save
  pm2 startup | tail -1 | bash 2>/dev/null || true
  echo ""
  echo "Setup complete! App running on port 3000."
  echo "Test: curl http://localhost:3000/api/health"
EOF

echo ""
echo "========================================="
echo "  EC2 Setup Complete!"
echo "  App: http://$EC2_HOST:3000"
echo "========================================="
