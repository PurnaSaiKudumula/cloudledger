import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import app from '../src/app.js';
import { Resource } from '../src/models/resource.model.js';

const sample = (overrides = {}) => ({
  name: 'Production API',
  provider: 'AWS',
  service: 'EC2',
  monthlyCost: 120,
  status: 'active',
  region: 'us-east-1',
  owner: 'platform-team',
  ...overrides,
});

const create = (payload) => request(app).post('/api/resources').send(payload);

beforeEach(async () => {
  await Resource.create([
    sample(),
    sample({ name: 'Staging DB', provider: 'Azure', service: 'PostgreSQL', monthlyCost: 45, status: 'idle' }),
    sample({ name: 'Object Storage', provider: 'GCP', service: 'Cloud Storage', monthlyCost: 12 }),
  ]);
});

describe('health and routing', () => {
  it('reports a healthy API', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'cloudledger-api' });
  });

  it('returns 404 for unknown routes', async () => {
    const response = await request(app).get('/api/nope');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});

describe('create resource', () => {
  it('creates and persists a valid resource', async () => {
    const response = await create(sample({ name: 'Cache Cluster', service: 'Redis', monthlyCost: 30 }));
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ name: 'Cache Cluster', provider: 'AWS', monthlyCost: 30 });
    expect(await Resource.countDocuments()).toBe(4);
  });

  it('rejects missing and invalid fields with field-level errors', async () => {
    const response = await create({ name: 'X', provider: 'Oracle', monthlyCost: -5, status: 'unknown' });
    expect(response.status).toBe(400);
    const fields = response.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'provider', 'service', 'monthlyCost', 'status']));
  });

  it('rejects unknown fields', async () => {
    const response = await create({ ...sample(), unexpected: true });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('unexpected');
  });

  it('uses the same JSON shape for every resource operation', async () => {
    const created = await create(sample({ name: 'Response Shape Check' }));
    const id = created.body.data._id;
    expect(created.body.data).not.toHaveProperty('__v');

    const listed = await request(app).get('/api/resources?search=Response%20Shape%20Check');
    expect(listed.body.data[0]).not.toHaveProperty('__v');

    const found = await request(app).get(`/api/resources/${id}`);
    expect(found.body.data).not.toHaveProperty('__v');

    const updated = await request(app).put(`/api/resources/${id}`).send({ status: 'planned' });
    expect(updated.body.data).not.toHaveProperty('__v');

    const deleted = await request(app).delete(`/api/resources/${id}`);
    expect(deleted.body.data).not.toHaveProperty('__v');
  });
});

describe('read resources', () => {
  it('lists resources with pagination metadata', async () => {
    const response = await request(app).get('/api/resources?page=1&limit=2&sort=monthlyCost');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].monthlyCost).toBe(12);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 2, total: 3, pages: 2 });
  });

  it('filters by search term, provider and status', async () => {
    const bySearch = await request(app).get('/api/resources?search=staging');
    expect(bySearch.body.data).toHaveLength(1);
    expect(bySearch.body.data[0].name).toBe('Staging DB');

    const byProvider = await request(app).get('/api/resources?provider=Azure&status=idle');
    expect(byProvider.body.data).toHaveLength(1);
    expect(byProvider.body.data[0].status).toBe('idle');
  });

  it.each([
    ['provider=Oracle', 'provider'],
    ['status=unknown', 'status'],
    ['page=2junk', 'page'],
    ['page=0', 'page'],
    ['limit=1.5', 'limit'],
    ['limit=Infinity', 'limit'],
  ])('rejects invalid query value %s with a field error', async (query, field) => {
    const response = await request(app).get(`/api/resources?${query}`);
    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('gets one resource and handles invalid or missing ids', async () => {
    const resource = await Resource.findOne({ name: 'Production API' }).lean();
    const found = await request(app).get(`/api/resources/${resource._id}`);
    expect(found.status).toBe(200);
    expect(found.body.data.name).toBe('Production API');

    const invalid = await request(app).get('/api/resources/not-an-id');
    expect(invalid.status).toBe(400);

    const missing = await request(app).get('/api/resources/64b7f1f2f2f2f2f2f2f2f2f2');
    expect(missing.status).toBe(404);
  });
});

describe('update and delete', () => {
  it('updates an existing resource', async () => {
    const resource = await Resource.findOne({ name: 'Production API' }).lean();
    const response = await request(app)
      .put(`/api/resources/${resource._id}`)
      .send({ monthlyCost: 99, status: 'planned' });
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ monthlyCost: 99, status: 'planned' });
  });

  it('rejects an empty update body', async () => {
    const resource = await Resource.findOne().lean();
    const response = await request(app).put(`/api/resources/${resource._id}`).send({});
    expect(response.status).toBe(400);
  });

  it('deletes a resource and returns 404 afterwards', async () => {
    const resource = await Resource.findOne({ name: 'Object Storage' }).lean();
    const deleted = await request(app).delete(`/api/resources/${resource._id}`);
    expect(deleted.status).toBe(200);

    const missing = await request(app).get(`/api/resources/${resource._id}`);
    expect(missing.status).toBe(404);
  });
});

describe('request body errors', () => {
  it('returns 400 for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/resources')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Malformed JSON body');
  });

  it('returns 413 for a request body over the JSON size limit', async () => {
    const response = await request(app)
      .post('/api/resources')
      .send({ oversized: 'x'.repeat(110 * 1024) });
    expect(response.status).toBe(413);
    expect(response.body.message).toBe('Request body is too large');
  });
});

describe('summary', () => {
  it('aggregates cost, counts and provider breakdown', async () => {
    const response = await request(app).get('/api/resources/summary');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      totalMonthlyCost: 177,
      resourceCount: 3,
      activeCount: 2,
      idleCost: 45,
    });
    expect(response.body.data.byProvider[0]).toMatchObject({ provider: 'AWS', cost: 120 });
  });

  it('returns zeroes when there are no resources', async () => {
    await Resource.deleteMany({});
    const response = await request(app).get('/api/resources/summary');
    expect(response.body.data).toMatchObject({ totalMonthlyCost: 0, resourceCount: 0, byProvider: [] });
  });
});
