import { useCallback, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CalendarDays, PiggyBank, Plus, Wallet } from 'lucide-react';
import {
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  Resource,
  SummaryCard,
} from '../../components/common/UI';
import { Input } from '../../components/forms/Fields';
import {
  CategoryDonut,
  ChartContainer,
  ComparisonChart,
  TrendChart,
} from '../../components/charts/Charts';
import { TransactionRows } from '../../components/common/TransactionRows';
import { BudgetProgress } from '../../components/common/BudgetProgress';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { getDashboard } from '../../services/dashboard';
import { currentMonth, labelMonth, money } from '../../utils/format';

export function Dashboard() {
  const { user } = useAuth();
  const [month, setMonth] = useState(currentMonth);
  const resource = useResource(useCallback((signal) => getDashboard(month, signal), [month]));
  const label = labelMonth(month);
  return (
    <>
      <PageHeader title="Dashboard" description="Your income, spending and budgets in one place.">
        <Input
          label="Dashboard month"
          type="month"
          min="1900-01"
          max="9998-12"
          value={month}
          onChange={(event) => {
            if (event.target.value && event.target.validity.valid) setMonth(event.target.value);
          }}
        />
        <ButtonLink to="/transactions/new">
          <Plus size={18} /> Add transaction
        </ButtonLink>
      </PageHeader>
      <Resource resource={resource}>
        {({ summary, trends, categories, recent }) => (
          <>
            <section className="balance-banner">
              <div>
                <span className="banner-tag">
                  <CalendarDays size={16} /> {label}
                </span>
                <h2>Welcome, {user.name.split(' ')[0]}</h2>
                <p>All-time balance</p>
                <strong>{money(summary.balancePaise)}</strong>
              </div>
              <div className="banner-art" aria-hidden="true">
                <span />
                <span />
                <span />
                <Wallet size={76} strokeWidth={1} />
              </div>
            </section>
            <div className="metrics">
              <SummaryCard
                label="Monthly income"
                value={money(summary.incomePaise)}
                caption={label}
                icon={ArrowDownLeft}
                tone="green"
              />
              <SummaryCard
                label="Monthly expenses"
                value={money(summary.expensePaise)}
                caption={label}
                icon={ArrowUpRight}
                tone="red"
              />
              <SummaryCard
                label="Monthly savings"
                value={money(summary.savingsPaise)}
                caption={
                  summary.savingsPercent === null
                    ? 'No income this month'
                    : summary.savingsPercent.toLocaleString('en-IN', { maximumFractionDigits: 1 }) +
                      '% of income'
                }
                icon={PiggyBank}
                tone="purple"
              />
              <SummaryCard
                label="Budget remaining"
                value={money(summary.remainingBudgetPaise)}
                caption={
                  summary.budgetPaise === null
                    ? 'No overall budget'
                    : money(summary.budgetPaise) + ' monthly limit'
                }
                icon={Wallet}
              />
            </div>
            <div className="chart-grid">
              <ChartContainer title="Income vs expenses" subtitle="Last six months">
                <ComparisonChart data={trends.monthly} />
              </ChartContainer>
              <ChartContainer title="Top spending categories" subtitle={label}>
                <CategoryDonut data={categories} />
              </ChartContainer>
            </div>
            <div className="equal-grid">
              <ChartContainer title="Daily spending" subtitle={label}>
                <TrendChart data={trends.daily} daily />
              </ChartContainer>
              <ChartContainer title="Monthly spending" subtitle="Last six months">
                <TrendChart data={trends.monthly} />
              </ChartContainer>
            </div>
            <Card>
              <div className="section-heading split">
                <h3>Budget progress</h3>
                <ButtonLink to={'/budgets?month=' + month} variant="secondary">
                  Manage budgets
                </ButtonLink>
              </div>
              {summary.budgets.length ? (
                <div className="budget-grid">
                  {summary.budgets.map((item) => (
                    <BudgetProgress key={item._id} budget={item} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No budgets for this month"
                  message="Set a spending limit to track your progress."
                />
              )}
            </Card>
            <Card>
              <div className="section-heading split">
                <h3>Recent transactions</h3>
                <ButtonLink variant="secondary" to="/transactions">
                  View transactions
                </ButtonLink>
              </div>
              {recent.length ? (
                <TransactionRows rows={recent} />
              ) : (
                <EmptyState
                  title="No transactions this month"
                  message="Record your first income or expense for this month."
                />
              )}
            </Card>
          </>
        )}
      </Resource>
    </>
  );
}
