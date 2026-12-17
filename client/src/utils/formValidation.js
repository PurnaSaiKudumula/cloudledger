export const PROVIDERS = ['AWS', 'Azure', 'GCP', 'Other'];
export const STATUSES = ['active', 'idle', 'planned', 'archived'];

/** Client-side mirror of the API rules, used for immediate feedback. */
export function validateForm(values = {}) {
  const errors = {};

  const name = typeof values.name === 'string' ? values.name.trim() : '';
  if (name.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (name.length > 80) errors.name = 'Name cannot exceed 80 characters';

  if (!PROVIDERS.includes(values.provider)) errors.provider = 'Choose a provider';

  const service = typeof values.service === 'string' ? values.service.trim() : '';
  if (service.length < 2) errors.service = 'Service must be at least 2 characters';
  else if (service.length > 80) errors.service = 'Service cannot exceed 80 characters';

  const cost = Number(values.monthlyCost);
  if (
    values.monthlyCost === '' ||
    values.monthlyCost === null ||
    values.monthlyCost === undefined ||
    !Number.isFinite(cost)
  ) {
    errors.monthlyCost = 'Enter a valid monthly cost';
  } else if (cost < 0) {
    errors.monthlyCost = 'Monthly cost cannot be negative';
  }

  if (!STATUSES.includes(values.status)) errors.status = 'Choose a status';

  if (typeof values.region === 'string' && values.region.length > 40) {
    errors.region = 'Region cannot exceed 40 characters';
  }
  if (typeof values.owner === 'string' && values.owner.length > 60) {
    errors.owner = 'Owner cannot exceed 60 characters';
  }

  return errors;
}
