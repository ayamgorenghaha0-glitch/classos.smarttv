import type { HomeContent } from '../types';
import { homeContent } from './mockContent';

/**
 * Satu-satunya titik akses data. Ganti isi fungsi ini dengan fetch() ke backend;
 * bentuk HomeContent tidak perlu berubah.
 *
 *   const res = await fetch(`${API_BASE}/home`);
 *   return (await res.json()) as HomeContent;
 */
export async function loadHomeContent(): Promise<HomeContent> {
  return Promise.resolve(homeContent);
}
