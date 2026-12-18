import { PROVIDERS, STATUSES } from '../models/resource.model.js';

const ALLOWED_FIELDS = ['name', 'provider', 'service', 'monthlyCost', 'status', 'region', 'owner'];
const REQUIRED_FIELDS = ['name', 'provider', 'service', 'monthlyCost'];
const has = (payload, field) => Object.prototype.hasOwnProperty.call(payload, field);
const isBlank = (value) => typeof value !== 'string' || value.trim().length === 0;

/**
 * Framework-independent validation. Returns a flat list of
 * { field, message } objects so the API and tests can share it.
 */
export function validateResource(payload, { partial = false } = {}) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  for (const field of Object.keys(payload)) {
    if (!ALLOWED_FIELDS.includes(field)) add(field, 'This field is not allowed');
  }

  if (partial && Object.keys(payload).length === 0) {
    add('body', 'At least one field is required for an update');
  }

  for (const field of REQUIRED_FIELDS) {
    if (!partial && !has(payload, field)) add(field, `${field} is required`);
  }

  for (const field of ['name', 'service']) {
    if (!has(payload, field)) continue;
    const value = payload[field];
    if (isBlank(value)) add(field, `${field} must be a non-empty string`);
    else if (value.trim().length < 2) add(field, `${field} must be at least 2 characters`);
    else if (value.trim().length > 80) add(field, `${field} cannot exceed 80 characters`);
  }

  if (has(payload, 'provider') && !PROVIDERS.includes(payload.provider)) {
    add('provider', `Provider must be one of: ${PROVIDERS.join(', ')}`);
  }

  if (has(payload, 'monthlyCost')) {
    const cost = payload.monthlyCost;
    if (typeof cost !== 'number' || !Number.isFinite(cost)) {
      add('monthlyCost', 'Monthly cost must be a number');
    } else if (cost < 0) {
      add('monthlyCost', 'Monthly cost cannot be negative');
    }
  }

  if (has(payload, 'status') && !STATUSES.includes(payload.status)) {
    add('status', `Status must be one of: ${STATUSES.join(', ')}`);
  }

  for (const [field, max] of [
    ['region', 40],
    ['owner', 60],
  ]) {
    if (has(payload, field) && typeof payload[field] !== 'string') {
      add(field, `${field} must be a string`);
    } else if (has(payload, field) && payload[field].trim().length > max) {
      add(field, `${field} cannot exceed ${max} characters`);
    }
  }

  return errors;
}
