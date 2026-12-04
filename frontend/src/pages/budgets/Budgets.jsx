import { useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Button,
  ButtonLink,
  Card,
  ConfirmationDialog,
  EmptyState,
  IconButton,
  PageHeader,
  Resource,
} from '../../components/common/UI';
import { BudgetProgress } from '../../components/common/BudgetProgress';
import { fieldProps, FormError, Input, Select } from '../../components/forms/Fields';
import { useDelete } from '../../hooks/useDelete';
import { useResource } from '../../hooks/useResource';
import { useSubmit } from '../../hooks/useSubmit';
import { budgetService } from '../../services/budgets';
import { categoryService } from '../../services/categories';
import { currentMonth, labelMonth, rupeeInput, toPaise } from '../../utils/format';
import { budgetSchema } from '../../validation/forms';
function useBudgetMonth() {
  const [query, setQuery] = useSearchParams();
  const requested = query.get('month');
  const month =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(requested ?? '') &&
    requested >= '1900-01' &&
    requested <= '9998-12'
      ? requested
      : currentMonth();
  return [month, (value) => setQuery({ month: value })];
}
export function Budgets() {
  const [month, setMonth] = useBudgetMonth();
  const resource = useResource(
    useCallback((signal) => budgetService.list({ month }, signal), [month]),
  );
  const deletion = useDelete(budgetService.remove, resource.reload);
  return (
    <>
      <PageHeader
        title="Budgets"
        description="Set monthly spending limits and monitor your progress."
      >
        <Input
          label="Budget month"
          type="month"
          min="1900-01"
          max="9998-12"
          value={month}
          onChange={(event) => {
            if (event.target.value && event.target.validity.valid) setMonth(event.target.value);
          }}
        />
        <ButtonLink to={'/budgets/new?month=' + month}>
          <Plus size={18} /> Add budget
        </ButtonLink>
      </PageHeader>
      <Resource resource={resource}>
        {(items) =>
          items.length ? (
            <div className="budget-grid">
              {items.map((item) => (
                <Card key={item._id}>
                  <BudgetProgress budget={item} />
                  <div className="form-actions">
                    <ButtonLink
                      variant="secondary"
                      to={'/budgets/' + item._id + '/edit?month=' + month}
                    >
                      <Pencil size={16} /> Edit
                    </ButtonLink>
                    <IconButton
                      label={'Delete ' + (item.categoryId?.name ?? 'overall budget')}
                      onClick={() => deletion.open(item)}
                    >
                      <Trash2 size={18} />
                    </IconButton>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState
                title={'No budgets in ' + labelMonth(month)}
                message="Start with an overall limit or choose a specific expense category."
              >
                <ButtonLink to={'/budgets/new?month=' + month}>Add budget</ButtonLink>
              </EmptyState>
            </Card>
          )
        }
      </Resource>
      {deletion.target && (
        <ConfirmationDialog
          title="Delete budget?"
          message="This spending limit will be removed."
          onClose={deletion.close}
          onConfirm={deletion.confirm}
          busy={deletion.busy}
        />
      )}
    </>
  );
}
function BudgetEditor({ row, categories, selectedMonth }) {
  const navigate = useNavigate();
  const returnTo = '/budgets?month=' + selectedMonth;
  const initial = row ? row.year + '-' + String(row.month).padStart(2, '0') : selectedMonth;
  const form = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      month: initial,
      categoryId: row?.categoryId ?? '',
      amount: row ? rupeeInput(row.limitPaise) : '',
    },
  });
  const submit = useSubmit(form, async ({ amount, categoryId, month }) => {
    const [year, monthNumber] = month.split('-').map(Number);
    await budgetService.save(row?._id, {
      year,
      month: monthNumber,
      categoryId: categoryId || null,
      limitPaise: toPaise(amount),
    });
    toast.success(row ? 'Budget updated.' : 'Budget added.');
    navigate('/budgets?month=' + month);
  });
  return (
    <Card className="editor">
      <form className="form-stack" onSubmit={submit} noValidate>
        <Input
          label="Month"
          type="month"
          min="1900-01"
          max="9998-12"
          {...fieldProps(form, 'month')}
        />
        <Select
          label="Budget scope"
          hint="Choose an overall limit or a single expense category."
          {...fieldProps(form, 'categoryId')}
        >
          <option value="">Overall budget</option>
          {categories.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </Select>
        <Input label="Spending limit (₹)" inputMode="decimal" {...fieldProps(form, 'amount')} />
        <FormError form={form} />
        <div className="form-actions">
          <ButtonLink variant="secondary" to={returnTo}>
            Cancel
          </ButtonLink>
          <Button type="submit" loading={form.formState.isSubmitting}>
            Save budget
          </Button>
        </div>
      </form>
    </Card>
  );
}
export function BudgetForm() {
  const { id } = useParams();
  const [month] = useBudgetMonth();
  const resource = useResource(
    useCallback(
      async (signal) => {
        const [row, categories] = await Promise.all([
          id ? budgetService.get(id, signal) : null,
          categoryService.list({ type: 'expense' }, signal),
        ]);
        return { row, categories };
      },
      [id],
    ),
  );
  return (
    <>
      <PageHeader title={id ? 'Edit budget' : 'Add budget'} />
      <Resource resource={resource}>
        {(data) => <BudgetEditor {...data} selectedMonth={month} />}
      </Resource>
    </>
  );
}
