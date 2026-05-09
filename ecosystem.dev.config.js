const os = require('os');
const path = require('path');

module.exports = {
  apps: [
    {
      name: 'ipl-fantasy',
      cwd: __dirname,
      script: '/Users/bansaldhruv/.bun/bin/bun',
      args: '--bun next start',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        PORT: 5173,
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
  ],
};
