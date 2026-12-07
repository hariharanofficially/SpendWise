import { useCallback, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button, ButtonLink, Card, PageHeader, Resource } from '../../components/common/UI';
import {
  DateInput,
  fieldProps,
  FormError,
  Input,
  Select,
  TextArea,
} from '../../components/forms/Fields';
import { useResource } from '../../hooks/useResource';
import { useSubmit } from '../../hooks/useSubmit';
import { categoryService } from '../../services/categories';
import { transactionService } from '../../services/transactions';
import { dateInput, paymentMethods, rupeeInput, toPaise } from '../../utils/format';
import { transactionSchema } from '../../validation/forms';
function Editor({ row, categories }) {
  const navigate = useNavigate();
  const saveKeys = useRef(new Map());
  const form = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: row?.type ?? 'expense',
      title: row?.title ?? '',
      amount: row ? rupeeInput(row.amountPaise) : '',
      categoryId: row?.categoryId?._id ?? '',
      paymentMethod: row?.paymentMethod ?? 'UPI',
      transactionDate: dateInput(row?.transactionDate),
      description: row?.description ?? '',
    },
  });
  const type = useWatch({ control: form.control, name: 'type' });
  const submit = useSubmit(form, async ({ amount, ...values }) => {
    const payload = { ...values, amountPaise: toPaise(amount) };
    if (row) {
      await transactionService.save(row._id, payload);
    } else {
      const signature = JSON.stringify(payload);
      if (!saveKeys.current.has(signature)) saveKeys.current.set(signature, crypto.randomUUID());
      await transactionService.save(undefined, payload, saveKeys.current.get(signature));
    }
    toast.success(row ? 'Transaction updated.' : 'Transaction added.');
    navigate('/transactions');
  });
  return (
    <Card className="editor">
      <form className="form-stack" onSubmit={submit} noValidate>
        <fieldset className="segmented">
          <legend>Transaction type</legend>
          {['expense', 'income'].map((value) => (
            <label key={value}>
              <input
                type="radio"
                value={value}
                {...form.register('type', { onChange: () => form.setValue('categoryId', '') })}
              />
              <span>{value}</span>
            </label>
          ))}
        </fieldset>
        <Input label="Title" placeholder="e.g. Monthly groceries" {...fieldProps(form, 'title')} />
        <div className="form-grid">
          <Input
            label="Amount (₹)"
            inputMode="decimal"
            placeholder="0.00"
            {...fieldProps(form, 'amount')}
          />
          <Select label="Category" {...fieldProps(form, 'categoryId')}>
            <option value="">Select category</option>
            {categories
              .filter((item) => item.type === type)
              .map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
          </Select>
        </div>
        <div className="form-grid">
          <Select label="Payment method" {...fieldProps(form, 'paymentMethod')}>
            {paymentMethods.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <DateInput label="Date" {...fieldProps(form, 'transactionDate')} />
        </div>
        <TextArea
          label="Description (optional)"
          rows={4}
          maxLength={500}
          {...fieldProps(form, 'description')}
        />
        <FormError form={form} />
        <div className="form-actions">
          <ButtonLink variant="secondary" to="/transactions">
            Cancel
          </ButtonLink>
          <Button loading={form.formState.isSubmitting} type="submit">
            Save transaction
          </Button>
        </div>
      </form>
    </Card>
  );
}
export function TransactionForm() {
  const { id } = useParams();
  const resource = useResource(
    useCallback(
      async (signal) => {
        const [row, categories] = await Promise.all([
          id ? transactionService.get(id, signal) : null,
          categoryService.list({}, signal),
        ]);
        return { row, categories };
      },
      [id],
    ),
  );
  return (
    <>
      <PageHeader
        title={id ? 'Edit transaction' : 'Add transaction'}
        description="Record the details of your income or expense."
      />
      <Resource resource={resource}>{(data) => <Editor {...data} />}</Resource>
    </>
  );
}
