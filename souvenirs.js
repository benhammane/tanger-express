// Tanger Express — vingt souvenirs de Tanger, caches sur la corniche
import * as THREE from 'three';
import { Geo, rgb, litMat, wx, height, angle } from './world.js';

// place : [r, s] ou numero de tremplin (dans les airs) ; quand : ambiance ou « nuit »
export const SOUVENIRS = [
  { id: 'theiere', nom: 'La théière', txt: 'Trois générations de thé. Toujours trop sucré.', ou: 'Derrière une échoppe qui sent la menthe', p: [-125.6, 28] },
  { id: 'babouches', nom: 'Les babouches jaunes', txt: 'Une paire, la même pointure que grand-père.', ou: 'Tout au début de la corniche, côté sud', p: [-147, -380] },
  { id: 'tarbouche', nom: 'Le tarbouche', txt: 'Pour les mariages et les photos sérieuses.', ou: 'Dans les airs, au tremplin du départ', p: 3 },
  { id: 'carte', nom: 'La carte postale', txt: '« Il fait beau, je ne rentre pas. »', ou: 'Entre les lettres géantes et la mer', p: [-101, 112] },
  { id: 'ballon', nom: 'Le ballon', txt: 'Le match a commencé en 1998. Il n’est pas fini.', ou: 'Là où les enfants jouent, sur la plage', p: [-60, -150] },
  { id: 'darbouka', nom: 'La darbouka', txt: 'Les voisins l’ont cachée. On les comprend.', ou: 'Sur le trottoir d’en face, près d’une pâtisserie', p: [-201, 75] },
  { id: 'cle', nom: 'La grande clé', txt: 'Elle ouvre une porte de la médina. Personne ne sait laquelle.', ou: 'Tout au bout, vers la médina', p: [-140, 722] },
  { id: 'coquillage', nom: 'Le coquillage', txt: 'Colle-le à ton oreille : on entend le ferry.', ou: 'Au bord de l’eau, face aux sardines', p: [-3, 190] },
  { id: 'bouteille', nom: 'La bouteille à la mer', txt: 'Le message dit : « Rapporte du pain ».', ou: 'Les roues dans l’eau, au milieu de la baie', p: [3, -60] },
  { id: 'sardines', nom: 'La boîte de sardines', txt: 'Hassan jure que les siennes sont meilleures.', ou: 'Derrière l’échoppe de Hassan', p: [-125.6, 160] },
  { id: 'photo', nom: 'Le vieil appareil', txt: 'Dedans, une pellicule jamais développée.', ou: 'Dans les airs, au tremplin après chez Hassan', p: 7 },
  { id: 'disque', nom: 'Le disque', txt: 'De la musique de l’été 1972. Ça craque un peu.', ou: 'Sur le trottoir d’en face, devant un resto', p: [-201, 410] },
  { id: 'ancre', nom: 'La petite ancre', txt: 'Trop petite pour un bateau, trop lourde pour une poche.', ou: 'Sur la plage, tout près du port', p: [-20, 700] },
  { id: 'phare', nom: 'Le phare', txt: 'Comme au cap Spartel, mais il tient dans la main.', ou: 'Au bout de la plage, au sud, quand la nuit tombe', p: [-12, -383], quand: 'nuit' },
  { id: 'dromadaire', nom: 'Le dromadaire en bois', txt: 'Le seul qui ne crache pas.', ou: 'Dans les airs, au grand tremplin de la plage', p: 8 },
  { id: 'dirham', nom: 'Le dirham porte-bonheur', txt: 'Ne le dépense pas. Même pour un msemen.', ou: 'Au milieu du boulevard, entre les deux sens', p: [-184.85, 330] },
  { id: 'zellige', nom: 'L’étoile de zellige', txt: 'Huit branches, et pas une droite.', ou: 'Entre le dernier cube de verre et la route', p: [-168.6, 455] },
  { id: 'maillot', nom: 'Le maillot porté', txt: 'Lavé une seule fois. On a perdu ce jour-là.', ou: 'Près de l’écran géant, un soir de match', p: [-117, 246], quand: 'match' },
  { id: 'lanterne', nom: 'La lanterne', txt: 'Elle s’allume seule, une fois par an.', ou: 'Sur la promenade du port, pendant le ramadan', p: [-147, 585], quand: 'ramadan' },
  { id: 'cerfvolant', nom: 'Le cerf-volant', txt: 'Parti un jour de chergui, jamais redescendu.', ou: 'Dans les airs, vers le port, un jour de chergui', p: 12, quand: 'chergui' },
];

export function modele(id) {
  const g = new Geo(); g.smooth = 1; const c = rgb, or = c('#e6b23c'), B = (x, y, z, w, h, d, k, e = 0, r = 0) => g.box(x, y, z, w, h, d, c(k), e, r), C = (x, y, z, h, a, b, k, e = 0, n = 18) => g.cone(x, y, z, h, a, b, c(k), e, n), S = (x, y, z, r, k, e = 0, sy = 1) => g.sphere(x, y, z, r, c(k), e, sy, 10);
  const tube = (P, r, k, e = 0) => { for (let i = 0; i < P.length - 1; i++) for (let t = 0; t < 1; t += 0.25) S(P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t, P[i][2] + (P[i + 1][2] - P[i][2]) * t, r, k, e); }, arc = (x, y, r, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + r * Math.cos(t), y + r * Math.sin(t), 0]; });
  const plaque = (pts, d, k, e = 0) => { const q = c(k), n = pts.length; let mx = 0, my = 0; for (const [x, y] of pts) { mx += x / n; my += y / n; } for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; g.tri([mx, my, d], [a[0], a[1], d], [b[0], b[1], d], q, e); g.tri([mx, my, -d], [b[0], b[1], -d], [a[0], a[1], -d], q, e); g.quad([a[0], a[1], -d], [b[0], b[1], -d], [b[0], b[1], d], [a[0], a[1], d], q, e); } };
  const etoile = (n, R, r, o = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const t = o + i * Math.PI / n, k = i % 2 ? r : R; return [k * Math.cos(t), k * Math.sin(t)]; }), rond = (R, n = 28) => Array.from({ length: n }, (_, i) => [R * Math.cos(i / n * 6.2832), R * Math.sin(i / n * 6.2832)]);
  ({
    theiere() { S(0, -0.08, 0, 0.36, '#dfe5e8', 0.1, 0.9); C(0, -0.48, 0, 0.12, 0.24, 0.2, '#c9d0d4'); C(0, 0.2, 0, 0.2, 0.2, 0.05, '#dfe5e8'); S(0, 0.45, 0, 0.06, '#e6b23c'); tube([[0.3, -0.1, 0], [0.5, 0.1, 0], [0.6, 0.34, 0]], 0.055, '#dfe5e8'); tube(arc(-0.34, 0.02, 0.24, 1.3, 5), 0.035, '#e6b23c'); },
    babouches() { for (const z of [-0.2, 0.2]) { S(0.12, -0.28, z, 0.2, '#f2b81e', 0.05, 0.6); S(-0.2, -0.3, z, 0.17, '#f2b81e', 0.05, 0.55); B(-0.02, -0.42, z, 0.62, 0.07, 0.26, '#8a5a2c'); S(0.38, -0.27, z, 0.1, '#f2b81e', 0.05, 0.8); S(0.46, -0.18, z, 0.05, '#f2b81e'); S(-0.24, -0.2, z, 0.13, '#5d3b1e', 0, 0.4); } },
    tarbouche() { C(0, -0.34, 0, 0.6, 0.38, 0.28, '#b81d24', 0.05); C(0, 0.26, 0, 0.03, 0.05, 0.02, '#1a1412'); tube([[0, 0.29, 0], [0.24, 0.27, 0.1], [0.34, 0.1, 0.12]], 0.022, '#1a1412'); C(0.34, -0.16, 0.12, 0.26, 0.05, 0.025, '#1a1412'); },
    carte() { B(0, -0.32, 0, 0.98, 0.66, 0.04, '#fff6e0', 0.1); B(0, -0.27, 0.025, 0.88, 0.2, 0.02, '#1d86a8', 0.25); B(0, -0.07, 0.025, 0.88, 0.36, 0.02, '#f7a64a', 0.3); for (const [x, h] of [[-0.3, 0.2], [-0.16, 0.13], [0, 0.17], [0.14, 0.11], [0.28, 0.22]]) B(x, -0.08, 0.04, 0.13, h, 0.02, '#fbf4e6', 0.2); S(0.12, 0.14, 0.03, 0.07, '#ffe27a', 0.9); },
    ballon() { S(0, 0, 0, 0.42, '#f6f4ee', 0.08); for (const [a, b] of [[0, 1.57], [0, -1.57], [0, 0.3], [1.26, 0.3], [2.51, 0.3], [3.77, 0.3], [5.03, 0.3], [0.63, -0.5], [1.88, -0.5], [3.14, -0.5], [4.4, -0.5], [5.65, -0.5]]) S(0.34 * Math.cos(a) * Math.cos(b), 0.34 * Math.sin(b), 0.34 * Math.sin(a) * Math.cos(b), 0.115, '#17181c'); },
    darbouka() { C(0, 0.02, 0, 0.36, 0.17, 0.36, '#1f6fa8'); C(0, -0.46, 0, 0.48, 0.27, 0.17, '#1f6fa8'); C(0, 0.38, 0, 0.05, 0.38, 0.38, '#e6b23c'); C(0, 0.43, 0, 0.02, 0.35, 0.35, '#fbf4e6', 0.1); C(0, -0.03, 0, 0.06, 0.19, 0.19, '#e6b23c'); C(0, 0.2, 0, 0.05, 0.31, 0.34, '#f2ead6'); },
    cle() { tube(arc(0, 0.32, 0.18, 0, 6.2832, 12), 0.05, '#caa04a', 0.1); C(0, -0.5, 0, 0.66, 0.05, 0.05, '#caa04a', 0.1); B(0.13, -0.48, 0, 0.22, 0.08, 0.07, '#caa04a', 0.1); B(0.11, -0.32, 0, 0.18, 0.08, 0.07, '#caa04a', 0.1); C(0, 0.06, 0, 0.06, 0.09, 0.09, '#e6b23c'); },
    coquillage() { for (let k = 0; k < 15; k++) { const a = k * 0.62, r = 0.30 * (1 - k / 17); S(Math.cos(a) * r * 0.75, -0.24 + k * 0.045, Math.sin(a) * r * 0.75, 0.24 * (1 - k / 18), k % 2 ? '#f6cdb8' : '#fbe6d6', 0.12); } S(0.32, -0.26, 0.05, 0.16, '#f08a72', 0.15, 0.7); },
    bouteille() { C(0, -0.45, 0, 0.55, 0.2, 0.2, '#3f9a78', 0.15); C(0, 0.1, 0, 0.16, 0.2, 0.075, '#3f9a78', 0.15); C(0, 0.26, 0, 0.2, 0.075, 0.075, '#3f9a78', 0.15); C(0, 0.44, 0, 0.11, 0.07, 0.08, '#b98a55'); C(0, -0.3, 0, 0.32, 0.215, 0.215, '#fbf0d2', 0.25); C(0, -0.17, 0, 0.05, 0.222, 0.222, '#c9321f', 0.1); },
    sardines() { B(0, -0.2, 0, 0.92, 0.24, 0.6, '#c9d0d6'); B(0, 0.04, 0, 0.94, 0.03, 0.62, '#e23b24', 0.1); for (const z of [-0.17, 0, 0.17]) { S(-0.02, 0.09, z, 0.09, '#7fa3b8', 0.1); S(0.12, 0.09, z, 0.085, '#6f93a8', 0.1); S(-0.17, 0.09, z, 0.075, '#7fa3b8', 0.1); C(0.27, 0.05, z, 0.07, 0.09, 0.02, '#5b8197', 0.1); } B(0, -0.15, 0.305, 0.7, 0.13, 0.01, '#ffcf33', 0.25); },
    photo() { B(0, -0.28, 0, 0.9, 0.5, 0.3, '#2a2523'); B(0, 0.1, 0, 0.92, 0.14, 0.31, '#c9ccd0'); B(0, 0.24, 0, 0.3, 0.11, 0.24, '#c9ccd0'); for (let k = 0; k < 5; k++) S(0, -0.04, 0.16 + k * 0.05, 0.2 - k * 0.012, k % 2 ? '#c9ccd0' : '#17181c', 0, 1); S(0, -0.04, 0.40, 0.1, '#6fa7d8', 0.4); C(-0.32, 0.24, 0, 0.05, 0.06, 0.06, '#e23b24'); B(0.32, 0.11, 0.16, 0.14, 0.09, 0.02, '#cfe6f2', 0.4); },
    disque() { plaque(rond(0.5), 0.02, '#15151a'); for (const r of [0.42, 0.34, 0.27]) plaque(rond(r), 0.02 + (0.5 - r) * 0.03, r === 0.34 ? '#15151a' : '#26262e'); plaque(rond(0.19), 0.034, '#e23b24', 0.15); plaque(rond(0.13), 0.038, '#ffcf33', 0.2); plaque(rond(0.03, 10), 0.042, '#15151a'); },
    ancre() { C(0, -0.4, 0, 0.72, 0.05, 0.05, '#5f7480'); tube(arc(0, 0.42, 0.1, 0, 6.2832, 8), 0.035, '#5f7480'); B(0, 0.18, 0, 0.46, 0.07, 0.08, '#8a5a2c'); tube(arc(0, -0.06, 0.38, 3.5, 5.93, 8), 0.055, '#5f7480'); for (const q of [-1, 1]) C(q * 0.36, -0.2, 0, 0.18, 0.1, 0.01, '#5f7480'); },
    phare() { S(0, -0.5, 0, 0.36, '#7a6a58', 0, 0.35); B(0, -0.46, 0, 0.32, 0.62, 0.32, '#f3dfae', 0.08); B(0, 0.16, 0, 0.42, 0.05, 0.42, '#c9793a'); C(0, 0.21, 0, 0.18, 0.11, 0.11, '#ffe9a0', 1.4); C(0, 0.39, 0, 0.13, 0.15, 0.01, '#c9321f'); B(0, -0.44, 0.165, 0.1, 0.18, 0.01, '#6b3f1f'); for (const y of [-0.12, 0.04]) B(0, y, 0.165, 0.07, 0.09, 0.01, '#3a4a55'); },
    dromadaire() { S(0, 0, 0, 0.24, '#b97a42', 0, 0.85); S(0.16, 0, 0, 0.18, '#b97a42'); S(-0.17, 0, 0, 0.19, '#b97a42'); S(-0.02, 0.2, 0, 0.16, '#a56a36', 0, 1.1); tube([[0.28, 0.02, 0], [0.42, 0.06, 0], [0.46, 0.34, 0]], 0.06, '#b97a42'); S(0.52, 0.38, 0, 0.09, '#b97a42', 0, 0.8); S(0.6, 0.35, 0, 0.06, '#a56a36'); for (const x of [-0.2, 0.18]) for (const z of [-0.1, 0.1]) C(x, -0.52, z, 0.42, 0.035, 0.05, '#a56a36'); B(-0.02, 0.1, 0, 0.3, 0.05, 0.42, '#c9321f', 0.1); },
    dirham() { plaque(rond(0.42), 0.045, '#d9dde0', 0.08); plaque(rond(0.36), 0.052, '#b9bfc4', 0.05); plaque(etoile(5, 0.27, 0.105), 0.062, '#f3f5f6', 0.15); },
    zellige() { const q = (R, z, k) => { plaque([[R, R], [-R, R], [-R, -R], [R, -R]], z, k, 0.1); plaque([[0, R * 1.414], [-R * 1.414, 0], [0, -R * 1.414], [R * 1.414, 0]], z, k, 0.1); }; q(0.35, 0.04, '#1c6f8c'); q(0.27, 0.05, '#f3ead2'); q(0.2, 0.06, '#2f8f4e'); q(0.11, 0.07, '#e6b23c'); },
    maillot() { plaque([[-0.28, 0.36], [-0.1, 0.36], [0, 0.27], [0.1, 0.36], [0.28, 0.36], [0.3, -0.42], [-0.3, -0.42]], 0.05, '#c1272d', 0.08); for (const s of [-1, 1]) plaque([[s * 0.27, 0.37], [s * 0.56, 0.12], [s * 0.42, -0.02], [s * 0.27, 0.12]], 0.045, '#0b6b3a', 0.08); plaque(etoile(5, 0.15, 0.06), 0.065, '#0b6b3a', 0.15); B(0, -0.42, 0, 0.6, 0.05, 0.12, '#0b6b3a', 0.08); },
    lanterne() { C(0, -0.46, 0, 0.08, 0.26, 0.22, '#caa04a', 0.1, 6); C(0, -0.38, 0, 0.44, 0.17, 0.17, '#ffb347', 1.5, 6); for (let k = 0; k < 6; k++) { const a = k * 1.0472; C(0.2 * Math.cos(a), -0.38, 0.2 * Math.sin(a), 0.44, 0.025, 0.025, '#caa04a', 0.1, 6); } C(0, 0.06, 0, 0.07, 0.26, 0.26, '#caa04a', 0.1, 6); C(0, 0.13, 0, 0.24, 0.23, 0.03, '#caa04a', 0.1, 6); tube(arc(0, 0.44, 0.08, 0, 6.2832, 8), 0.022, '#caa04a'); },
    cerfvolant() { plaque([[0, 0.52], [0.36, 0.1], [0, 0.1]], 0.02, '#e23b24', 0.15); plaque([[0, 0.52], [0, 0.1], [-0.36, 0.1]], 0.02, '#ffcf33', 0.15); plaque([[0, 0.1], [0.36, 0.1], [0, -0.42]], 0.02, '#ffcf33', 0.15); plaque([[0, 0.1], [0, -0.42], [-0.36, 0.1]], 0.02, '#1fa3a0', 0.15); tube([[0, -0.42, 0], [0.1, -0.56, 0], [-0.05, -0.7, 0], [0.06, -0.84, 0]], 0.014, '#fff6e0'); for (const [x, y] of [[0.1, -0.56], [-0.05, -0.7], [0.06, -0.84]]) B(x, y - 0.03, 0, 0.15, 0.06, 0.03, '#e23b24', 0.1); },
  })[id](); for (let i = 0; i < g.e.length; i++) g.e[i] += 0.16; return g.build();
}

export function makeSouvenirs(scene, world, save) {
  const mat = litMat({ rough: 0.42 }), hm = new THREE.SpriteMaterial({ map: world.glowTex, color: '#ffcf33', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, fog: false });
  const L = SOUVENIRS.map((d, i) => {
    let x, y, z; if (typeof d.p === 'number') { const R = world.ramps[d.p]; x = R.x - Math.sin(R.ry) * 13; z = R.z - Math.cos(R.ry) * 13; y = R.y + 4.1; } else { x = wx(...d.p); z = -d.p[1]; y = Math.max(-0.1, height(d.p[0])) + 1.15; }
    const g = new THREE.Group(), m = new THREE.Mesh(modele(d.id), mat), h = new THREE.Sprite(hm); m.castShadow = true; m.scale.setScalar(1.8); h.scale.setScalar(5.2); g.add(m, h); g.position.set(x, y, z); g.visible = false; scene.add(g); return { d, i, x, y, z, g, m, vu: 0 };
  });
  const la = (o, G, id) => !save.sou.includes(o.d.id) && (!o.d.quand || (o.d.quand === 'nuit' ? G.night > 0.70 : o.d.quand === id));
  // vignettes : chaque objet est photographie une seule fois
  const V = {}; function vignette(r, id) {
    if (V[id]) return V[id]; const N = 200, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20), m = new THREE.Mesh(modele(id), litMat({ rough: 0.45 })), k = new THREE.DirectionalLight('#fff3dd', 3.2), b = new THREE.DirectionalLight('#8fc4ff', 1.6), rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 });
    k.position.set(2, 3, 4); b.position.set(-3, 1, -1); sc.add(m, k, b, new THREE.HemisphereLight('#fff', '#8a6a4a', 1.5)); m.rotation.y = -0.45; cam.position.set(0, 0.55, 3.1); cam.lookAt(0, id === 'cerfvolant' ? -0.12 : 0, 0); const o = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), au = r.autoClear; r.autoClear = true; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam);
    const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(o); r.setClearColor(cc, ca); r.autoClear = au; rt.dispose(); m.geometry.dispose(); m.material.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), I = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (j * N + i) * 4, q = ((N - 1 - j) * N + i) * 4; for (let e = 0; e < 3; e++) I.data[a + e] = 255 * Math.pow(px[q + e] / 255, 1 / 2.2); I.data[a + 3] = px[q + 3]; } x.putImageData(I, 0, 0); return V[id] = c;
  }
  return { L, vignette,
    // renvoie { pris } ou { pres } selon ce qui vient d'arriver
    update(dt, t, P, G, id) { let ev = null; const jeu = G.mode === 'play'; for (const o of L) { const dx = o.x - P.x, dz = o.z - P.z, d2 = dx * dx + dz * dz, v = G.mode !== 'menu' && d2 < 32400 && la(o, G, id); o.g.visible = v; if (!v) continue; o.m.rotation.y = t * 1.5 + o.i; o.g.position.y = o.y + Math.sin(t * 2.2 + o.i) * 0.12; if (!jeu) continue; if (d2 < 5.8 && Math.abs(o.y - P.y - 0.9) < 2.3) { save.sou.push(o.d.id); o.g.visible = false; ev = { pris: o }; } else if (d2 < 1300 && t - o.vu > 60) { o.vu = t; ev ||= { pres: o }; } } return ev; } };
}
