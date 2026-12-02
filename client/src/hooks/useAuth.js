import { useContext } from 'react';
import { AuthContext } from '../context/contexts';

export function getDashboardPathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'staff') return '/staff';
  return '/student';
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
