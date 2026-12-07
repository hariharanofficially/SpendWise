import { useCallback, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { z } from 'zod';
import { Laptop, LockKeyhole, LogOut, Moon, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  Modal,
  PageHeader,
  Resource,
} from '../../components/common/UI';
import { fieldProps, FormError, Input, PasswordInput } from '../../components/forms/Fields';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useResource } from '../../hooks/useResource';
import { useSubmit } from '../../hooks/useSubmit';
import { authService } from '../../services/auth';
import { userService } from '../../services/user';
import { errorMessage } from '../../api/response';
import { changeSchema, nameRule } from '../../validation/forms';
import { displayDate } from '../../utils/format';
const profileSchema = z.object({ name: nameRule });
function ProfileEditor({ user }) {
  const { updateUser } = useAuth();
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name },
  });
  const submit = useSubmit(form, async (values) => {
    const updated = await userService.update(values);
    updateUser(updated);
    form.reset({ name: updated.name });
    toast.success('Profile updated.');
  });
  return (
    <Card className="editor">
      <form className="form-stack" onSubmit={submit} noValidate>
        <Input label="Full name" autoComplete="name" {...fieldProps(form, 'name')} />
        <Input label="Email address" type="email" readOnly value={user.email} />
        <FormError form={form} />
        <div className="form-actions">
          <Button type="submit" loading={form.formState.isSubmitting}>
            Save profile
          </Button>
        </div>
      </form>
    </Card>
  );
}
export function Profile() {
  const resource = useResource(useCallback((signal) => userService.get(signal), []));
  return (
    <>
      <PageHeader title="Profile" description="Manage your personal information.">
        <ButtonLink variant="secondary" to="/profile/password">
          <LockKeyhole size={17} /> Change password
        </ButtonLink>
      </PageHeader>
      <Resource resource={resource}>{(user) => <ProfileEditor user={user} />}</Resource>
    </>
  );
}
export function ChangePassword() {
  const { clearSession } = useAuth();
  const form = useForm({
    resolver: zodResolver(changeSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });
  const submit = useSubmit(form, async (values) => {
    await authService.changePassword(values);
    clearSession();
    toast.success('Password changed. Sign in with your new password.');
  });
  return (
    <>
      <PageHeader
        title="Change password"
        description="Changing your password signs you out of all sessions."
      />
      <Card className="editor">
        <form className="form-stack" onSubmit={submit} noValidate>
          <PasswordInput
            label="Current password"
            autoComplete="current-password"
            {...fieldProps(form, 'currentPassword')}
          />
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            {...fieldProps(form, 'password')}
          />
          <PasswordInput
            label="Confirm new password"
            autoComplete="new-password"
            {...fieldProps(form, 'confirmPassword')}
          />
          <FormError form={form} />
          <div className="form-actions">
            <ButtonLink variant="secondary" to="/profile">
              Cancel
            </ButtonLink>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
export function Settings() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [pending, setPending] = useState('');
  const busy = useRef(false);
  async function action(key, callback) {
    if (busy.current) return;
    busy.current = true;
    setPending(key);
    try {
      await callback();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      busy.current = false;
      setPending('');
    }
  }
  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage appearance, display preferences and your session."
      />
      <Card className="editor">
        <div className="section-heading">
          <h3>Appearance</h3>
          <p>Choose the theme used on this account.</p>
        </div>
        <div className="theme-options">
          {[
            ['light', 'Light', Sun],
            ['dark', 'Dark', Moon],
            ['system', 'System', Laptop],
          ].map(([value, label, Icon]) => (
            <Button
              key={value}
              variant={theme === value ? 'primary' : 'secondary'}
              aria-pressed={theme === value}
              loading={pending === value}
              disabled={!!pending}
              onClick={() =>
                action(value, async () => {
                  await setTheme(value);
                  toast.success('Theme saved.');
                })
              }
            >
              <Icon size={18} />
              {label}
            </Button>
          ))}
        </div>
      </Card>
      <Card className="editor">
        <div className="section-heading">
          <h3>Regional display</h3>
        </div>
        <dl className="details">
          <dt>Currency</dt>
          <dd>{user.currency} (₹)</dd>
          <dt>Time zone</dt>
          <dd>{user.timezone}</dd>
        </dl>
      </Card>
      <Card className="editor">
        <div className="section-heading split">
          <h3>Sessions</h3>
          <Badge tone="success">Signed in</Badge>
        </div>
        <p className="muted">Review active sessions or sign out of this browser.</p>
        <ActiveSessions />
        <div className="form-actions">
          <ButtonLink variant="secondary" to="/profile/password">
            Change password
          </ButtonLink>
          <Button
            variant="danger"
            loading={pending === 'logout'}
            disabled={!!pending}
            onClick={() =>
              action('logout', async () => {
                await logout();
                toast.success('Signed out.');
              })
            }
          >
            <LogOut size={17} /> Sign out
          </Button>
        </div>
      </Card>
    </>
  );
}
function ActiveSessions() {
  const resource = useResource(useCallback((signal) => authService.sessions(signal), []));
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function revoke() {
    if (lock.current || !target) return;
    lock.current = true;
    setBusy(true);
    try {
      await authService.revokeSession(target._id);
      setTarget(null);
      resource.reload();
      toast.success('Session ended.');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <Resource resource={resource}>
        {(rows) => (
          <ul className="session-list">
            {rows.map((row) => (
              <li className="split" key={row._id}>
                <div>
                  <strong>{row.current ? 'This browser' : 'Other session'}</strong>
                  <small>
                    Started {displayDate(row.createdAt)} · Expires {displayDate(row.expiresAt)}
                  </small>
                </div>
                {!row.current && (
                  <Button variant="secondary" onClick={() => setTarget(row)}>
                    End session
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Resource>
      {target && (
        <Modal title="End this session?" onClose={() => setTarget(null)} busy={busy}>
          <p>The other browser will have to sign in again.</p>
          <div className="form-actions">
            <Button variant="secondary" disabled={busy} onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={revoke}>
              End session
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
