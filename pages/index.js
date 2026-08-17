import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/AuthContext';

export default function Home() {
  const { session, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace('/login');
    } else if (profile) {
      router.replace(`/${profile.role}`);
    }
  }, [loading, session, profile, router]);

  return <div className="loading-wrap">Loading CivicPulse…</div>;
}
