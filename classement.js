// Tanger Express — classement en ligne (Supabase). Le jeu fonctionne aussi sans connexion.
const U = 'https://yyicxmyhaedwojrjzwnw.supabase.co/rest/v1/rpc/', K = 'sb_publishable_VphL3NUCFrm4UdIsM189nQ_MZw1JUgX';
async function rpc(f, b = {}) { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(U + f, { method: 'POST', headers: { apikey: K, 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); } finally { clearTimeout(t); } }
let partie = null;
export const cle = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return [...a].map(v => v.toString(16).padStart(2, '0')).join(''); };
export function demarrer() { partie = rpc('demarrer').catch(() => new Promise(r => setTimeout(r, 2500)).then(() => rpc('demarrer'))).catch(() => null); }
export async function envoyer(o) { const id = await partie; if (!id) throw new Error('hors ligne'); return rpc('envoyer', { p_partie: id, p_cle: o.cle, p_pseudo: o.pseudo, p_score: Math.round(o.score), p_livraisons: o.n, p_ambiance: o.amb, p_moto: o.moto, p_duree: Math.floor(o.t) }); }
export const lire = (semaine, amb) => rpc('classement', { p_semaine: semaine, p_ambiance: amb || null });
export const ERR = { pseudo: 'Choisis un autre pseudo : 2 à 14 lettres ou chiffres, sans gros mots.', pris: 'Ce pseudo est déjà pris. Essaie-en un autre.', score: 'Ce score n’a pas pu être vérifié.', partie: 'Cette partie est trop ancienne pour être envoyée.', cle: 'Le score n’a pas pu être envoyé.' };
