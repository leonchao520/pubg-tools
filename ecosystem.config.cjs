module.exports = {
  apps: [
    {
      name: 'pubg-frontend',
      cwd: '/root/.openclaw/workspace/code/pubg-tools',
      script: 'node_modules/.pnpm/next@16.2.7_@babel+core@7.29.7_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/bin/next',
      args: 'start -p 3456',
      env: {
        NODE_ENV: 'production',
        PORT: '3456'
      }
    },
    {
      name: 'pubg-backend',
      cwd: '/root/.openclaw/workspace/code/pubg-tools',
      script: 'node_modules/tsx/dist/cli.cjs',
      args: 'server/index.ts',
      env: {
        NODE_ENV: 'production',
        API_PORT: '8001'
      }
    }
  ]
};
