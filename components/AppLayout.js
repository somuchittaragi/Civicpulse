import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../lib/AuthContext';

const TABS = {
  citizen: [
    ['/citizen', 'My Reports'],
    ['/citizen/map', 'Map'],
  ],
  dept: [
    ['/dept', 'Department Queue'],
    ['/dept/map', 'Map'],
  ],
  supervisor: [
    ['/supervisor', 'Overview'],
    ['/supervisor/escalations', 'Escalations'],
    ['/supervisor/contractors', 'Contractors'],
    ['/supervisor/all', 'All Complaints'],
    ['/supervisor/map', 'Map'],
  ],
};

export default function AppLayout({ children }) {
  const { profile, signOut } = useAuth();
  const router = useRouter();

  if (!profile) return null;

  const roleLabel =
    profile.role === 'citizen'
      ? 'Citizen'
      : profile.role === 'dept'
      ? `Dept. Staff · ${profile.department}`
      : 'Supervisor';

  const tabs = TABS[profile.role] || [];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark">C</div>
          <div>
            <div className="topbar-title">CivicPulse</div>
            <div className="topbar-role">{profile.full_name} · {roleLabel}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={signOut}>Sign out</button>
      </header>

      <nav className="tabs">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className={`tab-link ${router.pathname === href ? 'active' : ''}`}>
            {label}
          </Link>
        ))}
      </nav>

      <main className="app-main">{children}</main>

      {profile.role === 'citizen' && (
        <Link href="/citizen/report" className="fab">+</Link>
      )}
    </div>
  );
}
