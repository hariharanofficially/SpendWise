import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { DataTable } from './UI';
import { displayDate, money } from '../../utils/format';
function Title({ row }) {
  const Icon = row.type === 'income' ? ArrowDownLeft : ArrowUpRight;
  return (
    <Link className="transaction-title" to={'/transactions/' + row._id}>
      <span className={'transaction-icon ' + row.type}>
        <Icon size={18} />
      </span>
      <span>
        <strong>{row.title}</strong>
        <small>{row.categoryId?.name}</small>
      </span>
    </Link>
  );
}
export function TransactionAmount({ row }) {
  return (
    <strong className={'amount ' + row.type}>
      {row.type === 'income' ? '+' : '−'}
      {money(row.amountPaise)}
    </strong>
  );
}
export function TransactionRows({ rows, actions }) {
  const columns = [
    { label: 'Transaction', key: 'title', render: (row) => <Title row={row} /> },
    { label: 'Date', key: 'date', render: (row) => displayDate(row.transactionDate) },
    { label: 'Payment', key: 'payment', render: (row) => row.paymentMethod },
    { label: 'Amount', key: 'amount', render: (row) => <TransactionAmount row={row} /> },
  ];
  if (actions) columns.push({ label: 'Actions', key: 'actions', render: actions });
  return (
    <>
      <div className="desktop-rows">
        <DataTable label="Transactions" rows={rows} columns={columns} />
      </div>
      <div className="mobile-rows">
        {rows.map((row) => (
          <article key={row._id}>
            <div className="split">
              <Title row={row} />
              <TransactionAmount row={row} />
            </div>
            <div className="split transaction-meta">
              <span>
                {displayDate(row.transactionDate)} · {row.paymentMethod}
              </span>
              {actions?.(row)}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
