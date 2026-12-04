import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { ErrorBoundary, SkeletonLoader, Toast } from './components/common/UI';
import { Shell } from './components/layout/Shell';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthPage } from './pages/auth/AuthPage';
import { Transactions } from './pages/transactions/Transactions';
import { TransactionForm } from './pages/transactions/TransactionForm';
import { TransactionDetails } from './pages/transactions/TransactionDetails';
import { Categories, CategoryForm } from './pages/categories/Categories';
import { Budgets, BudgetForm } from './pages/budgets/Budgets';
import { ChangePassword, Profile, Settings } from './pages/profile/Profile';
import { NotFound } from './pages/errors/NotFound';
import { ProtectedRoute } from './routes/ProtectedRoute';
const Dashboard = lazy(() =>
  import('./pages/dashboard/Dashboard').then((module) => ({ default: module.Dashboard })),
);
const Reports = lazy(() =>
  import('./pages/reports/Reports').then((module) => ({ default: module.Reports })),
);
export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <main className="fatal">
          <SkeletonLoader />
        </main>
      }
    >
      <Routes>
        <Route element={<ProtectedRoute guest />}>
          <Route path="/login" element={<AuthPage key="login" />} />
          <Route path="/register" element={<AuthPage key="register" register />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<Shell />}>
            <Route index element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/transactions/new" element={<TransactionForm />} />
            <Route path="/transactions/:id" element={<TransactionDetails />} />
            <Route path="/transactions/:id/edit" element={<TransactionForm />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/categories/new" element={<CategoryForm />} />
            <Route path="/categories/:id/edit" element={<CategoryForm />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/budgets/new" element={<BudgetForm />} />
            <Route path="/budgets/:id/edit" element={<BudgetForm />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/password" element={<ChangePassword />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <AppRoutes />
            <Toast />
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
