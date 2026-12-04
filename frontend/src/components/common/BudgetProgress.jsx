import { Badge, ProgressBar } from './UI';
import { money } from '../../utils/format';
const statuses = {
  'on-track': ['On track', 'success', 'blue'],
  warning: ['Near limit', 'warning', 'warning'],
  exceeded: ['Over budget', 'danger', 'danger'],
};
export function BudgetProgress({ budget }) {
  const label = budget.categoryId?.name ?? 'Overall budget';
  const [status, tone, bar] = statuses[budget.status];
  return (
    <div className="budget-progress">
      <div className="split">
        <strong>{label}</strong>
        <Badge tone={tone}>{status}</Badge>
      </div>
      <ProgressBar value={budget.progress} tone={bar} label={label} />
      <div className="split muted">
        <span>
          {money(budget.spentPaise)} of {money(budget.limitPaise)}
        </span>
        <span>
          {budget.progress > 100 && budget.progress < 100.1
            ? '>100'
            : Math.floor(budget.progress * 10) / 10}
          %
        </span>
      </div>
      <small>
        {money(Math.abs(budget.remainingPaise))}{' '}
        {budget.remainingPaise < 0 ? 'over limit' : 'remaining'}
      </small>
    </div>
  );
}
