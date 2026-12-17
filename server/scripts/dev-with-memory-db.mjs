import { spawn } from 'node:child_process';

import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';

dotenv.config();

let mongoServer;
let child;

function startApi(env) {
  child = spawn(process.execPath, ['--watch', 'src/server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });

  child.on('exit', async (code) => {
    await mongoServer?.stop();
    process.exit(code ?? 0);
  });
}

async function main() {
  if (process.env.MONGODB_URI) {
    console.log('Using MONGODB_URI from server/.env');
    startApi({});
    return;
  }

  console.log('No MONGODB_URI set - starting a temporary in-memory MongoDB for development.');
  console.log('Data is not persisted. Set MONGODB_URI in server/.env for a real database.');
  mongoServer = await MongoMemoryServer.create();
  startApi({ MONGODB_URI: mongoServer.getUri('cloudledger-dev') });
}

const shutdown = async () => {
  child?.kill('SIGTERM');
  await mongoServer?.stop();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch(async (error) => {
  console.error('Failed to start development server:', error.message);
  await mongoServer?.stop();
  process.exit(1);
});
