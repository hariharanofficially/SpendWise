import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmationDialog,
  PageHeader,
  Resource,
} from '../../components/common/UI';
import { TransactionAmount } from '../../components/common/TransactionRows';
import { useDelete } from '../../hooks/useDelete';
import { useResource } from '../../hooks/useResource';
import { transactionService } from '../../services/transactions';
import { displayDate } from '../../utils/format';
export function TransactionDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const resource = useResource(useCallback((signal) => transactionService.get(id, signal), [id]));
  const deletion = useDelete(transactionService.remove, () => navigate('/transactions'));
  return (
    <>
      <PageHeader title="Transaction details">
        <ButtonLink variant="secondary" to="/transactions">
          Back to transactions
        </ButtonLink>
      </PageHeader>
      <Resource resource={resource}>
        {(row) => (
          <Card className="editor">
            <div className="split">
              <h2>{row.title}</h2>
              <TransactionAmount row={row} />
            </div>
            <dl className="details">
              <dt>Type</dt>
              <dd>
                <Badge tone={row.type === 'income' ? 'success' : 'neutral'}>{row.type}</Badge>
              </dd>
              <dt>Category</dt>
              <dd>{row.categoryId?.name}</dd>
              <dt>Payment method</dt>
              <dd>{row.paymentMethod}</dd>
              <dt>Date</dt>
              <dd>{displayDate(row.transactionDate)}</dd>
              <dt>Description</dt>
              <dd>{row.description || '—'}</dd>
              <dt>Created</dt>
              <dd>{displayDate(row.createdAt)}</dd>
              <dt>Updated</dt>
              <dd>{displayDate(row.updatedAt)}</dd>
            </dl>
            <div className="form-actions">
              <Button variant="danger" onClick={() => deletion.open(row)}>
                Delete
              </Button>
              <ButtonLink to={'/transactions/' + id + '/edit'}>Edit transaction</ButtonLink>
            </div>
          </Card>
        )}
      </Resource>
      {deletion.target && (
        <ConfirmationDialog
          title="Delete transaction?"
          message="This transaction will be permanently deleted."
          onClose={deletion.close}
          onConfirm={deletion.confirm}
          busy={deletion.busy}
        />
      )}
    </>
  );
}
