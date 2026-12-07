import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Button,
  ButtonLink,
  Card,
  ConfirmationDialog,
  EmptyState,
  FilterBar,
  IconButton,
  PageHeader,
  Pagination,
  Resource,
  SearchInput,
} from '../../components/common/UI';
import { DateInput, Select } from '../../components/forms/Fields';
import { TransactionRows } from '../../components/common/TransactionRows';
import { useResource } from '../../hooks/useResource';
import { useDelete } from '../../hooks/useDelete';
import { categoryService } from '../../services/categories';
import { transactionService } from '../../services/transactions';
import { csvErrorMessage } from '../../api/response';
import { downloadCsv, paymentMethods } from '../../utils/format';
const initial = {
  search: '',
  type: '',
  categoryId: '',
  paymentMethod: '',
  from: '',
  to: '',
  sort: 'date-desc',
  page: 1,
};
export function Transactions() {
  const [filters, setFilters] = useState(initial);
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);
  const invalidDateRange = Boolean(filters.from && filters.to && filters.from > filters.to);
  const params = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')),
    [filters],
  );
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setFilters((current) =>
          current.search === search ? current : { ...current, search, page: 1 },
        ),
      250,
    );
    return () => clearTimeout(timer);
  }, [search]);
  const entries = useResource(
    useCallback((signal) => transactionService.list(params, signal), [params]),
    !invalidDateRange,
  );
  const categories = useResource(useCallback((signal) => categoryService.list({}, signal), []));
  const deletion = useDelete(transactionService.remove, entries.reload);
  const change = (key) => (event) =>
    setFilters((current) => ({
      ...current,
      [key]: event.target.value,
      ...(key === 'type' && { categoryId: '' }),
      page: 1,
    }));
  const reset = () => {
    setFilters(initial);
    setSearch('');
  };
  async function exportRows() {
    if (invalidDateRange) return;
    setExporting(true);
    try {
      downloadCsv(await transactionService.export(params), 'spendwise-transactions.csv');
      toast.success('CSV downloaded.');
    } catch (error) {
      toast.error(await csvErrorMessage(error));
    } finally {
      setExporting(false);
    }
  }
  return (
    <>
      <PageHeader
        title="Transactions"
        description="Find, manage and export your income and expenses."
      >
        <Button
          variant="secondary"
          onClick={exportRows}
          loading={exporting}
          disabled={invalidDateRange}
        >
          <Download size={18} /> Export CSV
        </Button>
        <ButtonLink to="/transactions/new">
          <Plus size={18} /> Add transaction
        </ButtonLink>
      </PageHeader>
      <FilterBar>
        <SearchInput
          value={search}
          maxLength={100}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="filter-grid">
          <Select label="Type" value={filters.type} onChange={change('type')}>
            <option value="">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </Select>
          <Select label="Category" value={filters.categoryId} onChange={change('categoryId')}>
            <option value="">All categories</option>
            {categories.data
              ?.filter((row) => !filters.type || row.type === filters.type)
              .map((row) => (
                <option key={row._id} value={row._id}>
                  {row.name}
                  {!filters.type ? ' (' + row.type + ')' : ''}
                </option>
              ))}
          </Select>
          <Select
            label="Payment method"
            value={filters.paymentMethod}
            onChange={change('paymentMethod')}
          >
            <option value="">All methods</option>
            {paymentMethods.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </Select>
          <DateInput label="From" value={filters.from} onChange={change('from')} />
          <DateInput
            label="To"
            value={filters.to}
            onChange={change('to')}
            error={invalidDateRange ? 'End date must be on or after the start date.' : undefined}
          />
          <Select label="Sort by" value={filters.sort} onChange={change('sort')}>
            <option value="date-desc">Newest date</option>
            <option value="date-asc">Oldest date</option>
            <option value="amount-desc">Highest amount</option>
            <option value="amount-asc">Lowest amount</option>
          </Select>
        </div>
        {categories.error && (
          <Button variant="secondary" onClick={categories.reload}>
            Retry category filters
          </Button>
        )}
        <Button variant="secondary" onClick={reset}>
          Reset filters
        </Button>
      </FilterBar>
      <Resource resource={entries}>
        {({ data, pagination }) => (
          <Card>
            {data.length ? (
              <>
                <TransactionRows
                  rows={data}
                  actions={(row) => (
                    <div className="row-actions">
                      <Link
                        className="button icon"
                        aria-label={'Edit ' + row.title}
                        title="Edit"
                        to={'/transactions/' + row._id + '/edit'}
                      >
                        <Pencil size={17} />
                      </Link>
                      <IconButton label={'Delete ' + row.title} onClick={() => deletion.open(row)}>
                        <Trash2 size={17} />
                      </IconButton>
                    </div>
                  )}
                />
                <Pagination
                  {...pagination}
                  onPage={(page) => setFilters((current) => ({ ...current, page }))}
                />
              </>
            ) : (
              <EmptyState
                title="No matching transactions"
                message="Add a transaction or adjust your filters."
              >
                <ButtonLink to="/transactions/new">Add transaction</ButtonLink>
              </EmptyState>
            )}
          </Card>
        )}
      </Resource>
      {deletion.target && (
        <ConfirmationDialog
          title="Delete transaction?"
          message={'“' + deletion.target.title + '” will be permanently deleted.'}
          onClose={deletion.close}
          onConfirm={deletion.confirm}
          busy={deletion.busy}
        />
      )}
    </>
  );
}
