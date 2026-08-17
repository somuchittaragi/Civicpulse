import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/AuthContext';

export default function RequireRole({ role, children }) {
  const { session, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace('/login');
      return;
    }
    if (role && profile && profile.role !== role) {
      router.replace(`/${profile.role}`);
    }
  }, [loading, session, profile, role, router]);

  if (loading || !session || !profile || (role && profile.role !== role)) {
    return <div className="loading-wrap">Loading…</div>;
  }

  return children;
}
