import { apiUrl } from '../config/api';

/**
 * Fetch player overview & career stats from the configured backend API.
 */
export async function fetchPlayerOverview(playerKey) {
  const pf = String(playerKey || '').trim();
  if (!pf) throw new Error('Invalid player key');

  const url = apiUrl(`/api/player/${encodeURIComponent(pf)}`);
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Failed to fetch player profile (${res.status})`);
  }

  const data = await res.json();
  if (!data || !data.player) {
    throw new Error('Invalid player response');
  }
  return data;
}
