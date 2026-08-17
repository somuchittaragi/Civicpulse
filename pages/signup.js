import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';
import { DEPARTMENTS } from '../lib/constants';

export default function Signup() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('citizen');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          department: role === 'dept' ? department : null,
        },
      },
    });

    setSubmitting(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="auth-wrap">
        <div className="auth-card">
          <div className="brand"><div className="brand-mark">C</div><div className="brand-name">CivicPulse</div></div>
          <p className="auth-tag">Almost there</p>
          <div className="demo-note">
            Account created. If your Supabase project has email confirmation turned on, check your
            inbox to confirm before signing in. Otherwise, you can sign in right away.
          </div>
          <button className="btn-primary" onClick={() => router.push('/login')}>Go to sign in</button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="brand"><div className="brand-mark">C</div><div className="brand-name">CivicPulse</div></div>
        <p className="auth-tag">Create your account</p>

        <form onSubmit={handleSubmit}>
          <label className="field-label">Full name</label>
          <input className="text-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />

          <label className="field-label">Email</label>
          <input className="text-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label className="field-label">Password</label>
          <input
            className="text-input"
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <label className="field-label">I am a</label>
          <div className="role-grid">
            {['citizen', 'dept', 'supervisor'].map((r) => (
              <div
                key={r}
                className={`role-opt ${role === r ? 'active' : ''}`}
                onClick={() => setRole(r)}
              >
                {r === 'citizen' ? 'Citizen' : r === 'dept' ? 'Dept. Staff' : 'Supervisor'}
              </div>
            ))}
          </div>

          {role === 'dept' && (
            <>
              <label className="field-label">Department</label>
              <select className="text-input" value={department} onChange={(e) => setDepartment(e.target.value)}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </>
          )}

          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        {error && <div className="auth-error">{error}</div>}

        <p className="auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
