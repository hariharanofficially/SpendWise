import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, EmptyState } from '../common/UI';
import { labelMonth, money } from '../../utils/format';
const income = 'var(--chart-income)',
  expense = 'var(--chart-expense)',
  savings = 'var(--chart-savings)';
const axis = { fill: 'var(--muted)', fontSize: 12 };
const magnitude = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const tick = (value) => '₹' + magnitude.format(value / 100);
const monthLabel = (key) => labelMonth(key).replace(/ \d{4}$/, '');
const tooltip = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--text)',
};
export function ChartContainer({ title, subtitle, children }) {
  return (
    <Card className="chart-card">
      <div className="section-heading">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </Card>
  );
}
export function ComparisonChart({ data }) {
  if (!data.some((row) => row.count))
    return (
      <EmptyState
        title="No activity to plot"
        message="Add a transaction to see income and expenses."
      />
    );
  return (
    <>
      <div
        className="chart-slot"
        role="img"
        aria-label="Bar chart comparing income and expenses by month"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: 0, right: 10, top: 12 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis
              dataKey="key"
              tickFormatter={monthLabel}
              tick={axis}
              axisLine={false}
              tickLine={false}
            />
            <YAxis tickFormatter={tick} tick={axis} width={60} axisLine={false} tickLine={false} />
            <Tooltip formatter={money} labelFormatter={labelMonth} contentStyle={tooltip} />
            <Bar
              dataKey="incomePaise"
              name="Income"
              fill={income}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
            <Bar
              dataKey="expensePaise"
              name="Expenses"
              fill={expense}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-legend">
        <span>
          <i style={{ background: income }} /> Income
        </span>
        <span>
          <i style={{ background: expense }} /> Expenses
        </span>
      </div>
    </>
  );
}
export function TrendChart({ data, field = 'expensePaise', daily = false }) {
  const name = field === 'savingsPaise' ? 'Savings' : 'Expenses';
  if (!data.some((row) => row[field]))
    return (
      <EmptyState
        title={'No ' + name.toLowerCase() + ' to plot'}
        message="Activity will appear here for the selected period."
      />
    );
  const label = daily ? (key) => key.slice(8) : monthLabel;
  return (
    <div className="chart-slot" role="img" aria-label={name + ' trend line'}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 16, top: 12 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="var(--border)" />
          <XAxis
            dataKey="key"
            tickFormatter={label}
            tick={axis}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tickFormatter={tick} tick={axis} width={65} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={money}
            labelFormatter={daily ? (value) => value : labelMonth}
            contentStyle={tooltip}
          />
          <Line
            type="monotone"
            dataKey={field}
            name={name}
            stroke={field === 'savingsPaise' ? savings : expense}
            strokeWidth={3}
            dot={data.length <= 8}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
export function CategoryDonut({ data }) {
  if (!data.length)
    return (
      <EmptyState
        title="No expenses to break down"
        message="Expense categories appear as you record spending."
      />
    );
  const total = data.reduce((sum, row) => sum + row.amountPaise, 0);
  return (
    <>
      <div className="donut-slot" role="img" aria-label="Donut chart of expenses by category">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amountPaise"
              nameKey="name"
              innerRadius="66%"
              outerRadius="91%"
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((row) => (
                <Cell key={row._id} fill={row.color} />
              ))}
            </Pie>
            <Tooltip formatter={money} contentStyle={tooltip} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-total">
          <small>Total expenses</small>
          <strong>{money(total)}</strong>
        </div>
      </div>
      <ul className="category-legend">
        {data.map((row) => (
          <li key={row._id}>
            <span>
              <i style={{ background: row.color }} />
              {row.name}
            </span>
            <strong>{money(row.amountPaise)}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}
