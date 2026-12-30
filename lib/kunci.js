// Password sekali pakai: 8 karakter tanpa huruf/angka yang mirip (0/O, 1/I/L).
export const KUNCI_JAM = 24;
const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function buatKode() {
  let s = '';
  while (s.length < 8) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 248 && s.length < 8) s += HURUF[x % 31];
  return s;
}
export function rapikanKode(v) {
  const s = String(v == null ? '' : v).toUpperCase().replace(/[\s-]/g, '');
  return s.length === 8 && [...s].every(c => HURUF.includes(c)) ? s : '';
}
export async function sidikKode(env, kode) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode('kunci|' + env.KALK_PASS), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(kode)))].map(x => x.toString(16).padStart(2, '0')).join('');
}
