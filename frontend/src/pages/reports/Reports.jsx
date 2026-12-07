import { useCallback, useState } from 'react';
import { Activity, ArrowDownLeft, ArrowUpRight, Download, PiggyBank } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Alert,
  Button,
  Card,
  DataTable,
  PageHeader,
  Resource,
  SummaryCard,
} from '../../components/common/UI';
import { DateInput } from '../../components/forms/Fields';
import {
  CategoryDonut,
  ChartContainer,
  ComparisonChart,
  TrendChart,
} from '../../components/charts/Charts';
import { useResource } from '../../hooks/useResource';
import { exportReport, getReports } from '../../services/reports';
import { csvErrorMessage } from '../../api/response';
import { dateInput, downloadCsv, labelMonth, money } from '../../utils/format';
const columns = [
  { key: 'month', label: 'Month', render: (row) => labelMonth(row.key) },
  { key: 'income', label: 'Income', render: (row) => money(row.incomePaise) },
  { key: 'expenses', label: 'Expenses', render: (row) => money(row.expensePaise) },
  { key: 'savings', label: 'Savings', render: (row) => money(row.savingsPaise) },
];
export function Reports() {
  const [draft, setDraft] = useState(() => ({
    from: dateInput().slice(0, 4) + '-01-01',
    to: dateInput(),
  }));
  const [range, setRange] = useState(draft);
  const [exporting, setExporting] = useState(false);
  const [rangeError, setRangeError] = useState('');
  const resource = useResource(useCallback((signal) => getReports(range, signal), [range]));
  async function download() {
    setExporting(true);
    try {
      downloadCsv(await exportReport(range), 'spendwise-report.csv');
      toast.success('CSV downloaded.');
    } catch (error) {
      toast.error(await csvErrorMessage(error));
    } finally {
      setExporting(false);
    }
  }
  function apply(event) {
    event.preventDefault();
    const days = (new Date(draft.to) - new Date(draft.from)) / 86_400_000;
    if (days < 0 || days > 3660) {
      setRangeError('Choose a date range in order and no longer than ten years.');
      return;
    }
    setRangeError('');
    setRange(draft);
  }
  return (
    <>
      <PageHeader title="Reports" description="Review income, expenses and savings over time.">
        <Button variant="secondary" onClick={download} loading={exporting}>
          <Download size={18} /> Export CSV
        </Button>
      </PageHeader>
      <Card>
        <form className="range-form" onSubmit={apply}>
          <DateInput
            label="Start date"
            required
            value={draft.from}
            onChange={(event) => setDraft({ ...draft, from: event.target.value })}
          />
          <DateInput
            label="End date"
            required
            value={draft.to}
            onChange={(event) => setDraft({ ...draft, to: event.target.value })}
          />
          <Button type="submit">Apply dates</Button>
        </form>
        {rangeError && <Alert>{rangeError}</Alert>}
      </Card>
      <Resource resource={resource}>
        {({ summary, categories, comparison, savings }) => (
          <>
            <div className="metrics">
              <SummaryCard
                label="Income"
                value={money(summary.incomePaise)}
                icon={ArrowDownLeft}
                tone="green"
              />
              <SummaryCard
                label="Expenses"
                value={money(summary.expensePaise)}
                icon={ArrowUpRight}
                tone="red"
              />
              <SummaryCard
                label="Savings"
                value={money(summary.savingsPaise)}
                icon={PiggyBank}
                tone="purple"
              />
              <SummaryCard
                label="Average daily expense"
                value={money(summary.averageDailyPaise)}
                caption={summary.count + ' transactions'}
                icon={Activity}
              />
            </div>
            <div className="chart-grid">
              <ChartContainer title="Income vs expenses">
                <ComparisonChart data={comparison} />
              </ChartContainer>
              <ChartContainer
                title="Category breakdown"
                subtitle={
                  summary.highestCategory
                    ? 'Highest spending: ' + summary.highestCategory.name
                    : undefined
                }
              >
                <CategoryDonut data={categories} />
              </ChartContainer>
            </div>
            <div className="equal-grid">
              <ChartContainer title="Spending trend">
                <TrendChart data={comparison} />
              </ChartContainer>
              <ChartContainer title="Monthly savings">
                <TrendChart data={savings} field="savingsPaise" />
              </ChartContainer>
            </div>
            <Card>
              <div className="section-heading">
                <h3>Monthly breakdown</h3>
              </div>
              <DataTable
                label="Monthly report"
                columns={columns}
                rows={summary.monthly.map((row) => ({ ...row, _id: row.key }))}
              />
            </Card>
          </>
        )}
      </Resource>
    </>
  );
}
