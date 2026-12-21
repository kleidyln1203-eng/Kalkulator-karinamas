// Komite online: daftar kasus (GET) dan pengajuan ke komite (POST)
import { json, log } from '../../lib/auth.js';
import { getLos, TAHAP_KEYS, tahapLabel } from '../../lib/los.js';
import { bersihSyarat } from '../../lib/kesimpulan.js';
import { getCfg, tierFor, getKasus, putKasus, anggotaInfo, syncPengajuan, RETENSI_MAK_HARI, MAKS_TUNGGU_HARI } from '../../lib/komite.js';
const ID_RE = /^[a-z0-9-]{8,64}$/;
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = v => { const n = Math.round(Number(v)); return isFinite(n) && n >= 0 && n < 1e13 ? n : 0; };

export async function onRequestGet({ env }) {
  const out = []; let cursor;
  do {
    const r = await env.PENGAJUAN.list({ prefix: 'k:', cursor });
    r.keys.forEach(k => { if (k.metadata) out.push(k.metadata); });
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return json({ items: out });
}

export async function onRequestPost({ request, env, data }) {
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Data tidak valid.' }, 400); }
  if (!b || !ID_RE.test(String(b.id || ''))) return json({ error: 'ID pengajuan tidak valid. Simpan berkas dulu.' }, 400);
  const lama = await getKasus(env, b.id);
  if (lama && lama.status === 'menunggu' && Object.keys(lama.votes).length) return json({ error: 'Pengajuan ini sedang diproses komite dan sudah ada yang memberi suara. Minta Admin menarik pengajuan dulu kalau mau diajukan ulang.' }, 409);
  if (lama && ['setuju', 'syarat', 'tolak'].includes(lama.status)) return json({ error: 'Pengajuan ini sudah diputus komite.' }, 409);
  const los = await getLos(env, b.id);
  if (los && los.status === 'proses' && TAHAP_KEYS.indexOf(los.tahap) < TAHAP_KEYS.indexOf('komite'))
    return json({ error: 'Di Pipeline Kredit pengajuan ini masih di tahap "' + tahapLabel(los.tahap) + '". Sesuai SOP BK-002-1, ajukan ke komite setelah Opini MR & Kepatuhan dicatat.' }, 409);
  if (los && los.status !== 'proses') return json({ error: 'Pengajuan ini sudah ditutup di Pipeline Kredit (' + los.status + ').' }, 409);
  const rk = num(b.rk), pl = num(b.pl);
  const cfg = await getCfg(env), tier = tierFor(cfg, rk || pl);
  if (!tier || !tier.anggota || !tier.anggota.length) return json({ error: 'Admin belum mengatur anggota komite untuk plafon ini (menu Kelola User → Pengaturan Komite).' }, 400);
  const need = (await anggotaInfo(env, tier.anggota)).filter(x => x.u !== data.user.u);
  if (!need.length) return json({ error: 'Anggota komite untuk plafon ini tidak tersedia (atau hanya pengaju sendiri).' }, 400);
  const k = {
    id: b.id, n: str(b.n, 80), u: str(b.u, 80), p: str(b.p, 40), pl, rk, tenor: num(b.tenor), angsuran: num(b.angsuran),
    ca: str(b.ca, 60), ao: str(b.ao, 60), no: str(b.no, 30), verdict: str(b.verdict, 60), catatanCA: str(b.catatanCA, 600),
    by: data.user.u, byNama: data.user.nama, at: new Date().toISOString(), tier: str(tier.label, 60),
    need, votes: {}, status: 'menunggu', ronde: (lama ? (lama.ronde || 1) + 1 : 1), adaMak: false,
  };
  if (b.syarat && typeof b.syarat === 'object') k.usulan = bersihSyarat(b.syarat);
  const mak = typeof b.mak === 'string' ? b.mak : '';
  if (mak) {
    if (mak.length > 20e6) return json({ error: 'Dokumen MAK terlalu besar (maks 20 MB). Kurangi ukuran foto.' }, 413);
    await env.PENGAJUAN.put('km:' + b.id, mak, { expirationTtl: 60 * 60 * 24 * MAKS_TUNGGU_HARI });
    k.adaMak = true; k.makFoto = !!b.makFoto;
  }
  await putKasus(env, k);
  await syncPengajuan(env, k, data.user);
  await log(env, data.user, 'ajukan komite', `${k.n || k.u} · ${k.tier} · ${need.map(x => x.u).join(', ')}`);
  return json({ ok: true, item: k, retensiHari: RETENSI_MAK_HARI });
}
