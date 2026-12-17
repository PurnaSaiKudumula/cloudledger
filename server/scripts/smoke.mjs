import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

import { MongoMemoryServer } from 'mongodb-memory-server';

const PORT = 5055;
const BASE = `http://localhost:${PORT}/api`;
const mongo = await MongoMemoryServer.create();
let child;

const assert = (condition, message) => {
  if (!condition) throw new Error(`Smoke check failed: ${message}`);
};

async function waitForApi() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`${BASE}/health`);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await delay(250);
  }
  throw new Error('API did not become healthy');
}

try {
  child = spawn(process.execPath, ['src/server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      MONGODB_URI: mongo.getUri('cloudledger-smoke'),
      PORT: String(PORT),
      CLIENT_ORIGIN: 'http://localhost:5173',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (chunk) => process.stdout.write(chunk));
  child.stderr.on('data', (chunk) => process.stderr.write(chunk));

  await waitForApi();

  const created = await fetch(`${BASE}/resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke Test VM',
      provider: 'AWS',
      service: 'EC2',
      monthlyCost: 42,
      status: 'active',
    }),
  });
  assert(created.status === 201, 'create should return 201');
  const { data } = await created.json();
  assert(Boolean(data._id), 'create should return an id');

  const summary = await (await fetch(`${BASE}/resources/summary`)).json();
  assert(summary.data.totalMonthlyCost === 42, 'summary should total the created cost');

  const invalid = await fetch(`${BASE}/resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'x' }),
  });
  assert(invalid.status === 400, 'invalid create should return 400');

  const deleted = await fetch(`${BASE}/resources/${data._id}`, { method: 'DELETE' });
  assert(deleted.status === 200, 'delete should return 200');

  console.log('Smoke test passed: server.js, DB connection, CRUD, validation and summary.');
} finally {
  child?.kill('SIGTERM');
  await delay(500);
  await mongo.stop();
}
