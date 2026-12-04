import { useId, useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { Alert, IconButton } from '../common/UI';
function Field({ label, error, hint, children }) {
  const id = useId();
  const described = error ? id + '-error' : hint ? id + '-hint' : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': !!error || undefined, 'aria-describedby': described })}
      {error ? (
        <span className="field-error" id={id + '-error'}>
          {error}
        </span>
      ) : (
        hint && <small id={id + '-hint'}>{hint}</small>
      )}
    </div>
  );
}
export function Input({ label, error, hint, ...props }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(attributes) => <input {...props} {...attributes} />}
    </Field>
  );
}
export const DateInput = (props) => (
  <Input type="date" min="1900-01-01" max="9998-12-31" {...props} />
);
export function Select({ label, error, hint, children, ...props }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(attributes) => (
        <div className="select-wrap">
          <select {...props} {...attributes}>
            {children}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
      )}
    </Field>
  );
}
export function TextArea({ label, error, hint, ...props }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(attributes) => <textarea {...props} {...attributes} />}
    </Field>
  );
}
export function PasswordInput({ label, error, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} error={error}>
      {(attributes) => (
        <div className="password-wrap">
          <input {...props} {...attributes} type={visible ? 'text' : 'password'} />
          <IconButton
            label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </IconButton>
        </div>
      )}
    </Field>
  );
}
export const fieldProps = (form, name) => ({
  ...form.register(name),
  error: form.formState.errors[name]?.message,
});
export const FormError = ({ form }) =>
  form.formState.errors.root && <Alert>{form.formState.errors.root.message}</Alert>;
