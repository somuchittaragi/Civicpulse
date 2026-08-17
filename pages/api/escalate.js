import { createClient } from '@supabase/supabase-js';
import { SLA_HOURS } from '../../lib/constants';

// Vercel Cron calls this hourly (see vercel.json). It can also be called
// manually for testing — see README for the curl command.
export default async function handler(req, res) {
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );

  const cutoff = new Date(Date.now() - SLA_HOURS * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabaseAdmin
    .from('complaints')
    .update({ status: 'Escalated', escalated_at: new Date().toISOString() })
    .eq('status', 'Submitted')
    .lt('created_at', cutoff)
    .select('id');

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json({ escalated: data.length, cutoff });
}
