import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { UserRole } from '../constants';
import { AppShell } from '../components/layout/AppShell';

/* ── Page imports ── */
import { LoginPage } from '../features/auth/LoginPage';
import { UnauthorizedPage } from '../features/auth/UnauthorizedPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { MenuPage } from '../features/menu/MenuPage';
import { CategoriesPage } from '../features/categories/CategoriesPage';
import { InventoryPage } from '../features/inventory/InventoryPage';
import { OrdersPage } from '../features/orders/OrdersPage';
import { ReservationsPage } from '../features/reservations/ReservationsPage';
import { TablesPage } from '../features/tables/TablesPage';
import { PaymentsPage } from '../features/payments/PaymentsPage';
import { SuppliersPage } from '../features/procurement/SuppliersPage';
import { PurchaseOrdersPage } from '../features/procurement/PurchaseOrdersPage'; // ts-server-kick
import { EmployeesPage } from '../features/personnel/EmployeesPage';
import { AttendancePage } from '../features/personnel/AttendancePage';
import { PayrollPage } from '../features/personnel/PayrollPage';
import { FinancePage } from '../features/finance/FinancePage';
import { ReviewsPage } from '../features/reviews/ReviewsPage';
import { SettingsPage } from '../features/settings/SettingsPage';

const ADMIN_MANAGER = [UserRole.ADMIN, UserRole.MANAGER];
const ALL_STAFF = [UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE];

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/**
 * Route guard that checks user role. Shows UnauthorizedPage if not allowed.
 */
function RoleRoute({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const userRole = useAuthStore((s) => s.user?.role) as UserRole | undefined;
  if (!userRole || !roles.includes(userRole)) {
    return <UnauthorizedPage />;
  }
  return <>{children}</>;
}

/**
 * Determines the default landing page based on role.
 */
function DefaultRedirect() {
  const userRole = useAuthStore((s) => s.user?.role) as UserRole | undefined;
  if (userRole === UserRole.EMPLOYEE) {
    return <Navigate to="/orders" replace />;
  }
  return <DashboardPage />;
}

export function AppRouter() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />

      {/* Protected backoffice routes */}
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        {/* Default route — role-based landing */}
        <Route index element={<DefaultRedirect />} />

        {/* Restaurant — all staff */}
        <Route path="menu" element={<RoleRoute roles={ALL_STAFF}><MenuPage /></RoleRoute>} />
        <Route path="categories" element={<RoleRoute roles={ADMIN_MANAGER}><CategoriesPage /></RoleRoute>} />
        <Route path="orders" element={<RoleRoute roles={ALL_STAFF}><OrdersPage /></RoleRoute>} />
        <Route path="reservations" element={<RoleRoute roles={ALL_STAFF}><ReservationsPage /></RoleRoute>} />
        <Route path="tables" element={<RoleRoute roles={ALL_STAFF}><TablesPage /></RoleRoute>} />

        {/* Supply Chain — all staff can read */}
        <Route path="inventory" element={<RoleRoute roles={ALL_STAFF}><InventoryPage /></RoleRoute>} />
        <Route path="suppliers" element={<RoleRoute roles={ALL_STAFF}><SuppliersPage /></RoleRoute>} />
        <Route path="purchase-orders" element={<RoleRoute roles={ADMIN_MANAGER}><PurchaseOrdersPage /></RoleRoute>} />

        {/* People — admin/manager only */}
        <Route path="employees" element={<RoleRoute roles={ADMIN_MANAGER}><EmployeesPage /></RoleRoute>} />
        <Route path="attendance" element={<RoleRoute roles={ADMIN_MANAGER}><AttendancePage /></RoleRoute>} />
        <Route path="payroll" element={<RoleRoute roles={ADMIN_MANAGER}><PayrollPage /></RoleRoute>} />

        {/* Finance — admin/manager only */}
        <Route path="payments" element={<RoleRoute roles={ADMIN_MANAGER}><PaymentsPage /></RoleRoute>} />
        <Route path="finance" element={<RoleRoute roles={ADMIN_MANAGER}><FinancePage /></RoleRoute>} />

        {/* Insights — reviews are public read, settings for all */}
        <Route path="reviews" element={<RoleRoute roles={ALL_STAFF}><ReviewsPage /></RoleRoute>} />
        <Route path="settings" element={<RoleRoute roles={ALL_STAFF}><SettingsPage /></RoleRoute>} />

        {/* Unauthorized catch */}
        <Route path="unauthorized" element={<UnauthorizedPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
