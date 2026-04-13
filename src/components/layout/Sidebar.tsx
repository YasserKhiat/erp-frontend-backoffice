import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Tags,
  Package,
  ClipboardList,
  CalendarClock,
  Armchair,
  CreditCard,
  Truck,
  ShoppingCart,
  Users,
  Clock,
  Receipt,
  TrendingUp,
  Star,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { UserRole } from '../../constants';
import { getInitials } from '../../utils/formatters';
import './Sidebar.css';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  /** Roles that can see this item. If omitted, visible to all backoffice roles. */
  roles?: UserRole[];
}

interface NavSection {
  title: string;
  items: NavItem[];
  /** Roles that can see this entire section. If omitted, visible to all. */
  roles?: UserRole[];
}

const ALL_STAFF = [UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE];
const ADMIN_MANAGER = [UserRole.ADMIN, UserRole.MANAGER];

const navigation: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} />, roles: ADMIN_MANAGER },
    ],
    roles: ADMIN_MANAGER,
  },
  {
    title: 'Restaurant',
    items: [
      { label: 'Menu Items', path: '/menu', icon: <UtensilsCrossed size={20} /> },
      { label: 'Categories', path: '/categories', icon: <Tags size={20} />, roles: ADMIN_MANAGER },
      { label: 'Orders', path: '/orders', icon: <ClipboardList size={20} /> },
      { label: 'Reservations', path: '/reservations', icon: <CalendarClock size={20} /> },
      { label: 'Tables', path: '/tables', icon: <Armchair size={20} /> },
    ],
  },
  {
    title: 'Supply Chain',
    items: [
      { label: 'Inventory', path: '/inventory', icon: <Package size={20} /> },
      { label: 'Suppliers', path: '/suppliers', icon: <Truck size={20} /> },
      { label: 'Purchase Orders', path: '/purchase-orders', icon: <ShoppingCart size={20} />, roles: ADMIN_MANAGER },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Employees', path: '/employees', icon: <Users size={20} /> },
      { label: 'Attendance', path: '/attendance', icon: <Clock size={20} /> },
      { label: 'Payroll', path: '/payroll', icon: <Receipt size={20} /> },
    ],
    roles: ADMIN_MANAGER,
  },
  {
    title: 'Finance',
    items: [
      { label: 'Payments', path: '/payments', icon: <CreditCard size={20} /> },
      { label: 'Finance', path: '/finance', icon: <TrendingUp size={20} /> },
    ],
    roles: ADMIN_MANAGER,
  },
  {
    title: 'Insights',
    items: [
      { label: 'Reviews', path: '/reviews', icon: <Star size={20} /> },
      { label: 'Settings', path: '/settings', icon: <Settings size={20} /> },
    ],
  },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const userRole = (user?.role as UserRole) || UserRole.EMPLOYEE;

  // Filter navigation based on role
  const filteredNav = navigation
    .filter((section) => !section.roles || section.roles.includes(userRole))
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.roles || item.roles.includes(userRole)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <motion.aside
      className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}
      animate={{ width: collapsed ? 72 : 260 }}
      transition={{ duration: 0.3, ease: 'easeOut' as const }}
    >
      {/* Brand */}
      <div className="sidebar__brand">
        <div className="sidebar__logo">
          <span className="sidebar__logo-icon">M</span>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                className="sidebar__logo-text"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.2 }}
              >
                Maison
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <button
          className="sidebar__toggle"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar__nav">
        {filteredNav.map((section) => (
          <div key={section.title} className="sidebar__section">
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  className="sidebar__section-title"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {section.title}
                </motion.span>
              )}
            </AnimatePresence>
            {section.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <span className="sidebar__link-icon">{item.icon}</span>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      className="sidebar__link-label"
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {location.pathname === item.path && (
                  <motion.div
                    className="sidebar__link-indicator"
                    layoutId="sidebar-indicator"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User section */}
      <div className="sidebar__footer">
        <div className="sidebar__user">
          <div className="sidebar__avatar">
            {getInitials(user?.fullName || 'User')}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                className="sidebar__user-info"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.15 }}
              >
                <span className="sidebar__user-name">{user?.fullName}</span>
                <span className="sidebar__user-role">{user?.role}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          className="sidebar__logout"
          onClick={logout}
          title="Sign out"
        >
          <LogOut size={18} />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                Sign out
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
