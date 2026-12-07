import { Component, useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LoaderCircle,
  Search,
  X,
} from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import { errorMessage } from '../../api/response';

export const LoadingSpinner = () => (
  <LoaderCircle className="spinner" size={18} aria-hidden="true" />
);
export function Button({
  children,
  variant = 'primary',
  loading,
  disabled,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      className={'button ' + variant + ' ' + className}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoadingSpinner />}
      {children}
    </button>
  );
}
export function ButtonLink({ children, variant = 'primary', ...props }) {
  return (
    <Link className={'button ' + variant} {...props}>
      {children}
    </Link>
  );
}
export function IconButton({ label, children, ...props }) {
  return (
    <Button variant="icon" aria-label={label} title={label} {...props}>
      {children}
    </Button>
  );
}
export const Card = ({ children, className = '' }) => (
  <section className={'card ' + className}>{children}</section>
);
export const Badge = ({ children, tone = 'neutral' }) => (
  <span className={'badge ' + tone}>{children}</span>
);
export function Alert({ children, tone = 'danger' }) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={'alert ' + tone}>
      <AlertCircle size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
export const Toast = () => (
  <Toaster
    position="bottom-right"
    toastOptions={{ className: 'app-toast', style: { pointerEvents: 'none' } }}
  />
);
export const PageHeader = ({ title, description, children }) => (
  <header className="page-header">
    <div>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {children && <div className="header-actions">{children}</div>}
  </header>
);
export function SummaryCard({ label, value, caption, icon: Icon, tone = 'blue' }) {
  return (
    <Card className="summary-card">
      <span className={'metric-icon ' + tone}>
        <Icon size={19} />
      </span>
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
      {caption && <small>{caption}</small>}
    </Card>
  );
}
export function EmptyState({ title = 'Nothing here yet', message, children, icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {children}
    </div>
  );
}
export function ErrorState({ error, retry }) {
  return (
    <Card>
      <Alert>{errorMessage(error)}</Alert>
      {retry && (
        <Button variant="secondary" className="retry" onClick={retry}>
          Try again
        </Button>
      )}
    </Card>
  );
}
export function SkeletonLoader() {
  return (
    <div className="skeleton-grid" role="status" aria-label="Loading">
      {[1, 2, 3].map((item) => (
        <div className="skeleton" key={item} />
      ))}
    </div>
  );
}
export function Resource({ resource, children }) {
  if (resource.enabled === false) return null;
  if (resource.loading) return <SkeletonLoader />;
  if (resource.error) return <ErrorState error={resource.error} retry={resource.reload} />;
  return children(resource.data);
}
export function ProgressBar({ value, tone = 'blue', label }) {
  return (
    <div
      className={'progress ' + tone}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.min(100, Math.floor(value * 10) / 10)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: Math.min(100, value) + '%' }} />
    </div>
  );
}
export function Modal({ title, children, onClose, busy }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) onClose();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <h2 id={id}>{title}</h2>
          <IconButton label="Close" onClick={onClose} disabled={busy}>
            <X size={20} />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function ConfirmationDialog({ title, message, onClose, onConfirm, busy }) {
  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <p>{message}</p>
      <div className="form-actions">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" loading={busy} onClick={onConfirm}>
          Delete
        </Button>
      </div>
    </Modal>
  );
}
export function DataTable({ columns, rows, label }) {
  return (
    <div className="table-wrap">
      <table aria-label={label}>
        <thead>
          <tr>
            {columns.map(({ label, key }) => (
              <th scope="col" key={key}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id}>
              {columns.map(({ key, render }) => (
                <td key={key}>{render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Pagination({ page, totalPages, total, onPage }) {
  if (!total) return null;
  return (
    <div className="pagination">
      <span>
        {total} {total === 1 ? 'transaction' : 'transactions'}
      </span>
      <div>
        <IconButton label="Previous page" onClick={() => onPage(page - 1)} disabled={page <= 1}>
          <ChevronLeft size={18} />
        </IconButton>
        <span>
          Page {page} of {totalPages}
        </span>
        <IconButton
          label="Next page"
          onClick={() => onPage(page + 1)}
          disabled={page >= totalPages}
        >
          <ChevronRight size={18} />
        </IconButton>
      </div>
    </div>
  );
}
export function SearchInput(props) {
  return (
    <label className="search">
      <Search size={18} aria-hidden="true" />
      <span className="sr-only">Search transactions</span>
      <input type="search" placeholder="Search transactions…" {...props} />
    </label>
  );
}
export const FilterBar = ({ children }) => <Card className="filters">{children}</Card>;
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    return this.state.error ? (
      <main className="fatal">
        <ErrorState
          error={new Error('SpendWise encountered a display error.')}
          retry={() => window.location.reload()}
        />
      </main>
    ) : (
      this.props.children
    );
  }
}
