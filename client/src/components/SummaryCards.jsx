import { formatCurrency } from '../utils/format.js';

function Card({ label, value, hint }) {
  return (
    <div className="summary-card">
      <span className="summary-label">{label}</span>
      <strong className="summary-value">{value}</strong>
      <span className="summary-hint">{hint}</span>
    </div>
  );
}

export default function SummaryCards({ summary }) {
  if (!summary) return null;

  const largestProvider = summary.byProvider?.[0];

  return (
    <section className="summary-grid" aria-label="Cost summary">
      <Card
        label="Total monthly spend"
        value={formatCurrency(summary.totalMonthlyCost)}
        hint="Across all tracked resources"
      />
      <Card
        label="Tracked resources"
        value={summary.resourceCount}
        hint={`${summary.activeCount} active`}
      />
      <Card
        label="Idle spend"
        value={formatCurrency(summary.idleCost)}
        hint="Potential optimisation"
      />
      <Card
        label="Top provider"
        value={largestProvider?.provider ?? '—'}
        hint={largestProvider ? `${formatCurrency(largestProvider.cost)} / month` : 'No data yet'}
      />
    </section>
  );
}
