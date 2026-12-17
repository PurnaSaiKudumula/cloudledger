import { useEffect, useRef, useState } from 'react';

import { PROVIDERS, STATUSES, validateForm } from '../utils/formValidation.js';

const EMPTY = {
  name: '',
  provider: 'AWS',
  service: '',
  monthlyCost: '',
  status: 'active',
  region: '',
  owner: '',
};

export default function ResourceForm({ initial, onSave, onCancel }) {
  const [values, setValues] = useState(initial ? { ...EMPTY, ...initial } : EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    setValues(initial ? { ...EMPTY, ...initial } : EMPTY);
    setErrors({});
    setServerError('');
  }, [initial]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setServerError('');
    try {
      await onSave({
        ...values,
        monthlyCost: Number(values.monthlyCost),
        name: values.name.trim(),
        service: values.service.trim(),
        region: values.region.trim(),
        owner: values.owner.trim(),
      });
    } catch (error) {
      if (error.details) {
        setErrors(
          error.details.reduce((accumulator, detail) => {
            accumulator[detail.field] = detail.message;
            return accumulator;
          }, {}),
        );
      } else {
        setServerError(error.message);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const field = (name, label, type = 'text', placeholder = '') => (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        name={name}
        value={values[name] ?? ''}
        placeholder={placeholder}
        onChange={handleChange}
        aria-invalid={Boolean(errors[name])}
        step={type === 'number' ? '0.01' : undefined}
      />
      {errors[name] && <span className="error-text">{errors[name]}</span>}
    </label>
  );

  return (
    <form className="resource-form" onSubmit={handleSubmit} noValidate>
      <div className="form-header">
        <div>
          <h2>{initial ? 'Edit resource' : 'Add a resource'}</h2>
          <p>Track the monthly cost of a cloud service or resource.</p>
        </div>
        <button type="button" className="button button-ghost" onClick={onCancel}>
          Close
        </button>
      </div>

      <div className="form-grid">
        {field('name', 'Resource name', 'text', 'e.g. Production API')}
        <label className="field">
          <span>Provider</span>
          <select name="provider" value={values.provider} onChange={handleChange}>
            {PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {provider}
              </option>
            ))}
          </select>
          {errors.provider && <span className="error-text">{errors.provider}</span>}
        </label>
        {field('service', 'Service', 'text', 'e.g. EC2')}
        {field('monthlyCost', 'Monthly cost (USD)', 'number', '0.00')}
        <label className="field">
          <span>Status</span>
          <select name="status" value={values.status} onChange={handleChange}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {errors.status && <span className="error-text">{errors.status}</span>}
        </label>
        {field('region', 'Region', 'text', 'e.g. us-east-1')}
        {field('owner', 'Owner / team', 'text', 'e.g. platform-team')}
      </div>

      {serverError && <p className="error-text form-error">{serverError}</p>}

      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={submitting}>
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Add resource'}
        </button>
        <button type="button" className="button button-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
