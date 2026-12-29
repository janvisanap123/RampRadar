import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from '../components/states/SystemStates';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_HOME_ROUTES } from '../utils/statusConfig';

/**
 * Frontend route guard paired with backend RBAC enforcement.
 * Waits for live `/auth/me` session verification before redirecting.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: 48 }}>
        <LoadingState message="Verifying your encrypted session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME_ROUTES[user.role] || '/'} replace />;
  }

  return children;
}
