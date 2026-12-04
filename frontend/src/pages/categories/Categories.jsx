import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmationDialog,
  EmptyState,
  IconButton,
  PageHeader,
  Resource,
} from '../../components/common/UI';
import { fieldProps, FormError, Input, Select } from '../../components/forms/Fields';
import { icons } from '../../assets/category-icons';
import { useResource } from '../../hooks/useResource';
import { useDelete } from '../../hooks/useDelete';
import { useSubmit } from '../../hooks/useSubmit';
import { categoryService } from '../../services/categories';
import { categorySchema } from '../../validation/forms';
export function Categories() {
  const [type, setType] = useState('');
  const resource = useResource(
    useCallback((signal) => categoryService.list(type ? { type } : {}, signal), [type]),
  );
  const deletion = useDelete(categoryService.remove, resource.reload);
  return (
    <>
      <PageHeader title="Categories" description="Organize your expenses and sources of income.">
        <ButtonLink to="/categories/new">
          <Plus size={18} /> Add category
        </ButtonLink>
      </PageHeader>
      <div className="inline-filter">
        <Select
          label="Category type"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </Select>
      </div>
      <Resource resource={resource}>
        {(rows) =>
          rows.length ? (
            <div className="category-grid">
              {rows.map((row) => {
                const Icon = icons[row.icon] || icons.tag;
                return (
                  <Card key={row._id} className="category-card">
                    <div className="split">
                      <span className="category-icon" style={{ '--category-color': row.color }}>
                        <Icon size={21} />
                      </span>
                      <Badge>{row.isDefault ? 'Default' : 'Custom'}</Badge>
                    </div>
                    <h3>{row.name}</h3>
                    <div className="split">
                      <span className="muted capitalize">{row.type}</span>
                      {/* {row.isDefault && ( */}
                        <div className="row-actions">
                          <Link
                            className="button icon"
                            aria-label={'Edit ' + row.name}
                            to={'/categories/' + row._id + '/edit'}
                          >
                            <Pencil size={17} />
                          </Link>
                          <IconButton
                            label={'Delete ' + row.name}
                            onClick={() => deletion.open(row)}
                          >
                            <Trash2 size={17} />
                          </IconButton>
                        </div>
                      {/* )
                } */}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <EmptyState title="No categories of this type">
                <ButtonLink to="/categories/new">Add category</ButtonLink>
              </EmptyState>
            </Card>
          )
        }
      </Resource>
      {deletion.target && (
        <ConfirmationDialog
          title="Delete category?"
          message={
            'Remove “' +
            deletion.target.name +
            '”? Categories used by transactions or budgets must be kept.'
          }
          onClose={deletion.close}
          onConfirm={deletion.confirm}
          busy={deletion.busy}
        />
      )}
    </>
  );
}
function CategoryEditor({ row }) {
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: row?.name ?? '',
      type: row?.type ?? 'expense',
      color: row?.color ?? '#2563eb',
      icon: row?.icon ?? 'tag',
    },
  });
  const submit = useSubmit(form, async (values) => {
    await categoryService.save(row?._id, values);
    toast.success(row ? 'Category updated.' : 'Category added.');
    navigate('/categories');
  });
  if (row?.isDefault)
    return (
      <Card>
        <EmptyState
          title="Default category"
          message="You can add a custom category with your own name, icon and color."
        >
          <ButtonLink to="/categories/new">Add category</ButtonLink>
        </EmptyState>
      </Card>
    );
  return (
    <Card className="editor">
      <form className="form-stack" onSubmit={submit} noValidate>
        <Input label="Category name" {...fieldProps(form, 'name')} />
        {row ? (
          <Input label="Category type" value={row.type} readOnly />
        ) : (
          <Select label="Category type" {...fieldProps(form, 'type')}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Select>
        )}
        <Input label="Category color" type="color" {...fieldProps(form, 'color')} />
        <fieldset className="icon-options">
          <legend>Category icon</legend>
          {Object.entries(icons).map(([name, Icon]) => (
            <label key={name} title={name}>
              <input type="radio" value={name} {...form.register('icon')} />
              <span>
                <Icon size={20} />
                <span className="sr-only">{name}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <FormError form={form} />
        <div className="form-actions">
          <ButtonLink variant="secondary" to="/categories">
            Cancel
          </ButtonLink>
          <Button type="submit" loading={form.formState.isSubmitting}>
            Save category
          </Button>
        </div>
      </form>
    </Card>
  );
}
export function CategoryForm() {
  const { id } = useParams();
  const resource = useResource(
    useCallback(async (signal) => (id ? categoryService.get(id, signal) : null), [id]),
  );
  return (
    <>
      <PageHeader title={id ? 'Edit category' : 'Add category'} />
      <Resource resource={resource}>{(row) => <CategoryEditor row={row} />}</Resource>
    </>
  );
}
