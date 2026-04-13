import type { ReactNode } from 'react';
import { useAuthStore } from '../../store/auth';
import { UserRole } from '../../constants';

interface RoleGuardProps {
  /** Roles allowed to see this content */
  roles: UserRole[];
  children: ReactNode;
  /** Optional fallback — defaults to null (hidden) */
  fallback?: ReactNode;
}

/**
 * Conditionally renders children based on the current user's role.
 * Use this to hide buttons, actions, or sections that the user doesn't have access to.
 */
export function RoleGuard({ roles, children, fallback = null }: RoleGuardProps) {
  const userRole = useAuthStore((s) => s.user?.role);

  if (!userRole || !roles.includes(userRole as UserRole)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Hook to check if the current user has one of the given roles.
 */
export function useHasRole(...roles: UserRole[]): boolean {
  const userRole = useAuthStore((s) => s.user?.role);
  return !!userRole && roles.includes(userRole as UserRole);
}
