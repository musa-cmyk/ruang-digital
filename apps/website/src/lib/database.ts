/** Calls a service_role-only database function. Server use only; never log arguments. */
export async function callDatabase<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('database_not_configured');
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
    // Legacy keys are JWTs and also need the Authorization header; sb_secret_ keys do not.
    headers: { 'Content-Type': 'application/json', apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`database_${name}_${response.status}`);
  const body = await response.text();
  return (body ? JSON.parse(body) : null) as T;
}
