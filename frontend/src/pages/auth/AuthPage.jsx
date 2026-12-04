import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button } from '../../components/common/UI';
import { fieldProps, FormError, Input, PasswordInput } from '../../components/forms/Fields';
import { useAuth } from '../../context/AuthContext';
import { useSubmit } from '../../hooks/useSubmit';
import { AuthLayout } from '../../layouts/AuthLayout';
import { passwordRules, registerSchema, signInSchema } from '../../validation/forms';

export function AuthPage({ register = false }) {
  const { user, signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(register ? registerSchema : signInSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const score = passwordRules.filter(([, rule]) => rule(password ?? '')).length;
  const next = location.state?.from || '/';
  const submit = useSubmit(form, async (values) => {
    await signIn(register ? 'register' : 'login', values);
    navigate(next, { replace: true });
  });
  if (user) return <Navigate to={next} replace />;
  return (
    <AuthLayout>
      <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
      <p className="muted">
        {register
          ? 'Start tracking your income and expenses.'
          : 'Sign in to your SpendWise account.'}
      </p>
      {location.state?.expired && <Alert>Your session expired. Sign in to continue.</Alert>}
      <form className="form-stack" onSubmit={submit} noValidate>
        {register && (
          <Input
            label="Full name"
            autoComplete="name"
            placeholder="Your full name"
            {...fieldProps(form, 'name')}
          />
        )}
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...fieldProps(form, 'email')}
        />
        <PasswordInput
          label="Password"
          autoComplete={register ? 'new-password' : 'current-password'}
          placeholder="Enter your password"
          {...fieldProps(form, 'password')}
        />
        {register && (
          <>
            <div className="strength">
              <meter min={0} max={3} value={score} aria-label="Password strength" />
              <small>
                {passwordRules[score]?.[0] && score < 3
                  ? 'Use 10 characters, mixed case and a number.'
                  : 'Password meets all requirements.'}
              </small>
            </div>
            <PasswordInput
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Confirm your password"
              {...fieldProps(form, 'confirmPassword')}
            />
          </>
        )}
        <FormError form={form} />
        <Button type="submit" loading={form.formState.isSubmitting}>
          {register ? 'Create account' : 'Sign in'}
        </Button>
      </form>
      <p className="auth-switch">
        {register ? 'Already have an account?' : 'New to SpendWise?'}{' '}
        <Link state={location.state} to={register ? '/login' : '/register'}>
          {register ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </AuthLayout>
  );
}
