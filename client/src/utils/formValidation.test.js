import { describe, expect, it } from 'vitest';

import { validateForm } from './formValidation.js';

const valid = {
  name: 'Production API',
  provider: 'AWS',
  service: 'EC2',
  monthlyCost: 120,
  status: 'active',
  region: 'us-east-1',
  owner: 'platform',
};

describe('validateForm', () => {
  it('accepts a complete valid resource', () => {
    expect(validateForm(valid)).toEqual({});
  });

  it('reports every invalid field', () => {
    const errors = validateForm({ ...valid, name: 'x', provider: 'Oracle', monthlyCost: -1, status: '' });
    expect(errors).toHaveProperty('name');
    expect(errors).toHaveProperty('provider');
    expect(errors).toHaveProperty('monthlyCost');
    expect(errors).toHaveProperty('status');
  });

  it('rejects an empty monthly cost', () => {
    expect(validateForm({ ...valid, monthlyCost: '' })).toHaveProperty('monthlyCost');
  });
});
