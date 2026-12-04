import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ChartNoAxesCombined,
  ChartPie,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat2,
  Settings,
  Tags,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import { IconButton } from '../common/UI';
import { useAuth } from '../../context/AuthContext';
const nav = [
  ['/', 'Dashboard', LayoutDashboard],
  ['/transactions', 'Transactions', Repeat2],
  ['/categories', 'Categories', Tags],
  ['/budgets', 'Budgets', Wallet],
  ['/reports', 'Reports', ChartPie],
];
const account = [
  ['/profile', 'Profile', UserRound],
  ['/settings', 'Settings', Settings],
];
export function Brand() {
  return (
    <span className="brand">
      <img src="/spendwise.svg" alt="" width="34" height="34" />
      <span>SpendWise</span>
    </span>
  );
}
function Links({ items, onSelect }) {
  return items.map(([to, label, Icon]) => (
    <NavLink key={to} to={to} end={to === '/'} title={label} onClick={onSelect}>
      <Icon size={19} />
      <span>{label}</span>
    </NavLink>
  ));
}
export function Sidebar({ collapsed, onCollapse, mobile = false, onSelect }) {
  return (
    <aside className={'sidebar ' + (mobile ? 'mobile-sidebar' : '')}>
      <div className="sidebar-top">
        <Link to="/" aria-label="SpendWise dashboard" onClick={onSelect}>
          <Brand />
        </Link>
        {!mobile && (
          <IconButton
            label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
            onClick={onCollapse}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </IconButton>
        )}
      </div>
      <nav aria-label={mobile ? 'Mobile navigation' : 'Main navigation'}>
        <div className="nav-group">
          <span className="nav-label">Workspace</span>
          <Links items={nav} onSelect={onSelect} />
        </div>
        <div className="nav-group">
          <span className="nav-label">Account</span>
          <Links items={account} onSelect={onSelect} />
        </div>
      </nav>
      <div className="sidebar-footer">
        <ChartNoAxesCombined size={16} />
        <span>Track. Understand. Save.</span>
      </div>
    </aside>
  );
}
export function Navbar({ open }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const label =
    [...nav, ...account].find(([to]) =>
      to === '/' ? pathname === to : pathname === to || pathname.startsWith(to + '/'),
    )?.[1] || 'SpendWise';
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return (
    <header className="navbar">
      <div>
        <span className="mobile-menu">
          <IconButton label="Open navigation" onClick={open}>
            <Menu size={22} />
          </IconButton>
        </span>
        <span className="breadcrumb">{label}</span>
      </div>
      <Link className="user-link" to="/profile">
        <span className="avatar">{initials}</span>
        <span>{user.name}</span>
      </Link>
    </header>
  );
}
export function MobileNavigation({ open, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label="Navigation"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <Sidebar mobile onSelect={onClose} />
      <IconButton label="Close navigation" className="drawer-close" onClick={onClose}>
        <X size={18} />
      </IconButton>
    </dialog>
  );
}
export function Shell() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  const main = useRef(null);
  useEffect(() => {
    setDrawer(false);
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className={'shell ' + (collapsed ? 'collapsed' : '')}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onCollapse={() => setCollapsed(!collapsed)} />
      <MobileNavigation open={drawer} onClose={() => setDrawer(false)} />
      <div className="shell-body">
        <Navbar open={() => setDrawer(true)} />
        <main className="content" id="main" ref={main} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
