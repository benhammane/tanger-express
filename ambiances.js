// Tanger Express — ambiances : soir de match, ramadan, chergui. Decors, evenements et regles propres a chacune.
import * as THREE from 'three';
import { uni, A, byMaterial, vmat } from './assets.js';
import { Geo, rgb, litMat, wx, height, angle, shore, setInst } from './world.js';
import { dorer } from './ville.js';

export const AMB = [
  { id: 'soir', name: 'Soir d’été', note: 'La corniche tranquille. Parfait pour apprendre.', c: '#ff9d4d' },
  { id: 'match', name: 'Soir de match', note: 'À chaque but du Maroc, tout compte double pendant 12 secondes.', c: '#d62828' },
  { id: 'ramadan', name: 'Ramadan', note: 'Livre avant le ftour : pourboires doublés jusqu’au coup de canon.', c: '#8f7bff' },
  { id: 'chergui', name: 'Chergui', note: 'Le vent d’est pousse le scooter par rafales. Points +30 %.', c: '#e0b050' },
];
export const FTOUR = 85;
const VENT = uni.uVent ||= { value: 0 };

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function etoile(x, a, b, r, w) { x.strokeStyle = '#0b6b3a'; x.lineWidth = w; x.lineJoin = 'miter'; x.beginPath(); for (let k = 0; k < 5; k++) { const q = -Math.PI / 2 + k * 4 * Math.PI / 5; x[k ? 'lineTo' : 'moveTo'](a + r * Math.cos(q), b + r * Math.sin(q)); } x.closePath(); x.stroke(); }
const drapeau = () => cv(192, 128, (x, w, h) => { x.fillStyle = '#c1272d'; x.fillRect(0, 0, w, h); etoile(x, w / 2, h / 2 + 3, 36, 8); });
// tissu qui ondule : attache a gauche (u = 0) ou en haut
function tissu(map, haut) { const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.75, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.16 }); m.onBeforeCompile = sh => { sh.uniforms.uTime = uni.uTime; sh.uniforms.uVent = VENT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uVent;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5, k=${haut ? '(1.-uv.y)' : 'uv.x'}; transformed.z+=sin(uTime*(4.+uVent*5.)+ph-k*5.)*.16*k*(1.+uVent); }`); }; m.customProgramCacheKey = () => 'tissu' + !!haut; return m; }

export function makeAmbiances({ scene, world, people, traffic, fx, snd, low, say, popup, tip, feu }) {
  const D = {}, groupe = id => { const g = new THREE.Group(); g.visible = false; scene.add(g); D[id] = g; return g; };
  const inst = (g, geo, m, n) => { const o = new THREE.InstancedMesh(geo, m, Math.max(1, n)); o.frustumCulled = false; o.receiveShadow = true; g.add(o); return o; };
  const cable = (geo, r0, r1, s, y0, y1, fl) => { const c = rgb('#22252a'); let p = null; for (let k = 0; k <= 10; k++) { const t = k / 10, q = [wx(r0 + (r1 - r0) * t, s), y0 + (y1 - y0) * t - fl * 4 * t * (1 - t), -s]; if (p) { geo.quad(p, q, [q[0], q[1] + 0.04, q[2]], [p[0], p[1] + 0.04, p[2]], c); geo.quad([p[0], p[1], p[2] - 0.03], [q[0], q[1], q[2] - 0.03], [q[0], q[1], q[2] + 0.03], [p[0], p[1], p[2] + 0.03], c); } p = q; } };
  const pt = (r0, r1, s, y0, y1, fl, t) => [wx(r0 + (r1 - r0) * t, s), y0 + (y1 - y0) * t - fl * 4 * t * (1 - t), -s];
  let ftourFait = false, etat = null, id = 'soir', but = 0, prochain = 0, scoreM = 0, scoreV = 0, rafale = 0, attente = 5, foule = null, ecranT = 0;

  // ---------------- match
  const match = () => {
    const g = groupe('match'), T = drapeau(), cg = new Geo(), fan = new THREE.PlaneGeometry(0.62, 0.42, 5, 1).translate(0, -0.21, 0), L = [];
    for (let s = -380; s < 720; s += 42) { cable(cg, -171.2, -198.3, s, 8.6, 8.6, 0.9); for (let k = 1; k < 20; k++) L.push([...pt(-171.2, -198.3, s, 8.6, 8.6, 0.9, k / 20), angle(s)]); }
    for (let s = -225; s < 700; s += 56) { cable(cg, -165.6, -124.6, s, 6.2, 6.2, 0.9); for (const r of [-165.6, -124.6]) cg.cone(wx(r, s), 2.4, -s, 3.9, 0.06, 0.04, rgb('#33363b'), 0, 6); for (let k = 1; k < 26; k++) L.push([...pt(-165.6, -124.6, s, 6.2, 6.2, 0.9, k / 26), angle(s)]); }
    const f = inst(g, fan, tissu(T, true), L.length); L.forEach(([x, y, z, a], i) => setInst(f, i, x, y, z, a, 1)); 
    // drapeaux aux balcons
    const B = []; let q = 3; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (const P of world.fronts) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; if (l < 8 || nx < 0.4) continue; for (let t = 3; t < l - 2; t += 4) for (let e = 1; e < 7; e++) if (R() < 0.30) B.push([a[0] + dx / l * t + nx * 1.36, 2.35 + e * 3.05 + 1.0, a[1] + dz / l * t + nz * 1.36, Math.atan2(nx, nz), 0.8 + R() * 0.5]); }
    const bf = inst(g, new THREE.PlaneGeometry(2.1, 1.4, 8, 4).translate(0, -0.7, 0), tissu(T, true), B.length); B.forEach(([x, y, z, a, k], i) => setInst(bf, i, x, y, z, a, k));
    // drapeaux portes et sur les voitures
    const pole = new Geo(); pole.cone(0, 0, 0, 1.5, 0.018, 0.014, rgb('#d9c9a0'), 0, 6); const NP = low ? 26 : 60, big = new THREE.PlaneGeometry(1.15, 0.76, 8, 3).translate(0.58, 1.1, 0);
    g.pf = inst(g, big, tissu(T), NP); g.pp = inst(g, pole.build(), litMat(), NP); g.NP = NP;
    // ecran geant
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; g.ec = c; g.et = new THREE.CanvasTexture(c); g.et.colorSpace = THREE.SRGBColorSpace; const er = -107, es = 246, X = wx(er, es), a = angle(es);
    const fr = new Geo(), co = Math.cos(a), si = Math.sin(a), at = (u, w) => [X + u * co + w * si, -es - u * si + w * co]; for (const w of [-4.6, 4.6]) { const [x, z] = at(0.35, w); fr.box(x, 1.6, z, 0.4, 8.4, 0.4, rgb('#2b2f36'), 0, a); } { const [x, z] = at(0.3, 0); fr.box(x, 4.0, z, 0.35, 5.9, 10.3, rgb('#15181c'), 0, a); }
    const em = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 5.5), new THREE.MeshBasicMaterial({ map: g.et, color: '#ffffff' })); const [ex, ez] = at(0.1, 0); em.position.set(ex, 6.95, ez); em.rotation.y = a - Math.PI / 2; g.add(em);
    for (const w of [-4.6, 0, 4.6]) { const [x, z] = at(0.3, w); world.solids.add(g['s' + w] = { x, z, r: 0 }); }
    const lt = new THREE.PointLight('#bfe0ff', 60, 40, 1.4); const [lx, lz] = at(-6, 0); lt.position.set(lx, 6, lz); g.add(lt);
    g.add(new THREE.Mesh(cg.build(), litMat({ double: true })), new THREE.Mesh(fr.build(), litMat())); dorer(g);
  };
  const ecran = (g, t) => { const x = g.ec.getContext('2d'), W = 512, H = 288; x.fillStyle = '#1d7a37'; x.fillRect(0, 0, W, H); for (let k = 0; k < 8; k += 2) { x.fillStyle = '#23893f'; x.fillRect(k * 64, 0, 64, H); } x.strokeStyle = '#e9f5ea'; x.lineWidth = 3; x.strokeRect(18, 44, W - 36, H - 62); x.beginPath(); x.moveTo(256, 44); x.lineTo(256, H - 18); x.moveTo(296, 157); x.arc(256, 157, 40, 0, 7); x.stroke(); x.strokeRect(18, 105, 58, 104); x.strokeRect(W - 76, 105, 58, 104);
    const bx = 256 + 190 * Math.sin(t * 0.63) * Math.cos(t * 0.21), by = 157 + 80 * Math.sin(t * 0.97); for (let k = 0; k < 20; k++) { const e = k < 10, a = k * 1.9, px = 256 + (e ? -1 : 1) * (30 + (k % 5) * 40) * 0.8 + 40 * Math.sin(t * 0.7 + a) + (bx - 256) * 0.3, py = 70 + (k % 4) * 55 + 24 * Math.cos(t * 0.8 + a); x.fillStyle = e ? '#d62828' : '#f2f2f2'; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(bx, by, 4.5, 0, 7); x.fill();
    x.fillStyle = '#0d1a22'; x.fillRect(0, 0, W, 36); x.font = '24px Bungee, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffcf33'; x.fillText(`MAROC ${scoreM} - ${scoreV} VISITEURS`, 256, 20); if (but > 8) { x.fillStyle = '#c1272de8'; x.fillRect(0, 90, W, 120); x.fillStyle = '#ffcf33'; x.font = '84px Bungee, sans-serif'; x.fillText('BUUUT !', 256, 154); } g.et.needsUpdate = true; };

  // ---------------- ramadan
  const ramadan = () => {
    const g = groupe('ramadan'), cg = new Geo(), L = [], F = new Geo(), or = rgb('#c79a3a'), C = [rgb('#ffb347'), rgb('#ff7a3c'), rgb('#ffd27a')];
    F.cone(0, -0.16, 0, 0.16, 0.05, 0.12, or, 0, 6); F.cone(0, -0.62, 0, 0.46, 0.13, 0.2, [1.0, 0.62, 0.22], 1.3, 6); F.cone(0, -0.72, 0, 0.1, 0.2, 0.14, or, 0, 6); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; F.box(Math.cos(a) * 0.17, -0.62, -Math.sin(a) * 0.17, 0.025, 0.46, 0.025, or); } F.cone(0, 0, 0, 0.12, 0.01, 0.01, or, 0, 5);
    for (let s = -380; s < 720; s += 42) { cable(cg, -171.2, -198.3, s, 8.7, 8.7, 0.8); for (let k = 1; k < 8; k++) L.push([...pt(-171.2, -198.3, s, 8.7, 8.7, 0.8, k / 8), k]); }
    for (let s = -225; s < 700; s += 38) { cable(cg, -165.6, -124.6, s, 6.6, 6.6, 0.9); for (const r of [-165.6, -124.6]) cg.cone(wx(r, s), 2.4, -s, 4.3, 0.06, 0.04, rgb('#33363b'), 0, 6); for (let k = 1; k < 10; k++) L.push([...pt(-165.6, -124.6, s, 6.6, 6.6, 0.9, k / 10), k]); }
    const o = inst(g, F.build(), litMat({ rough: 0.4, metal: 0.4 }), L.length); L.forEach(([x, y, z, k], i) => setInst(o, i, x, y, z, k, 1.15 + (k % 3) * 0.2));
    // croissants et etoiles lumineux au-dessus du boulevard
    const cr = new Geo(), N = 26; const arc = (a, R, r, dx) => [R * Math.cos(a), R * Math.sin(a)], col = [1, 0.80, 0.36]; for (let k = 0; k < N; k++) { const f = q => { const a = -2.45 + 4.9 * q + Math.PI; return [arc(a, 1.0), [0.42 + 0.80 * Math.cos(a) * 1.0 * (1) - 0.0, 0.80 * Math.sin(a)]]; }, [p0, i0] = f(k / N), [p1, i1] = f((k + 1) / N), e = q => Math.sin(Math.PI * q); const m0 = [p0[0] + (i0[0] - p0[0]) * e(k / N), p0[1] + (i0[1] - p0[1]) * e(k / N)], m1 = [p1[0] + (i1[0] - p1[0]) * e((k + 1) / N), p1[1] + (i1[1] - p1[1]) * e((k + 1) / N)]; cr.quad([p0[0], p0[1], 0], [m0[0], m0[1], 0], [m1[0], m1[1], 0], [p1[0], p1[1], 0], col, 1.1); }
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, b = a + Math.PI / 5, r0 = k % 2 ? 0.15 : 0.36, r1 = k % 2 ? 0.36 : 0.15; cr.tri([0.42, 0, 0], [0.42 + r0 * Math.cos(a), r0 * Math.sin(a), 0], [0.42 + r1 * Math.cos(b), r1 * Math.sin(b), 0], col, 1.1); }
    const K = []; for (let s = -359; s < 720; s += 84) K.push([-184.8, s, 10.4, 1.7]); for (let s = -206; s < 700; s += 76) K.push([-145, s, 8.0, 1.25]); const kr = inst(g, cr.build(), litMat({ double: true }), K.length); K.forEach(([r, s, y, k], i) => { setInst(kr, i, wx(r, s), y, -s, angle(s), k); cable(cg, r - 9, r + 9, s, y + (r < -170 ? 0.2 : 0.2), y + 0.2, 0.2); });
    // grandes tables du ftour, au bord de l'esplanade
    const tb = new Geo(), nap = rgb('#f3ead6'), bd = rgb('#9c2f22'); g.tables = []; for (const s of [60, 128, 262, 318, 372, 505, 590]) { const x = wx(-127.6, s), a = angle(s), co = Math.cos(a), si = Math.sin(a), at = (u, w) => [x + u * co + w * si, -s - u * si + w * co]; tb.box(x, 3.12, -s, 1.0, 0.07, 9, nap, 0, a); tb.box(x, 3.13, -s, 0.3, 0.075, 9, bd, 0, a); for (const w of [-4, 0, 4]) { const [u, z] = at(0, w); tb.box(u, 2.4, z, 0.8, 0.72, 0.1, rgb('#6b4a2c'), 0, a); } for (const u of [-0.95, 0.95]) { const [p, z] = at(u, 0); tb.box(p, 2.4, z, 0.36, 0.45, 9, rgb('#7d5735'), 0, a); }
      for (let k = 0; k < 11; k++) { const w = -4 + k * 0.8; for (const u of [-0.3, 0.3]) { const [p, z] = at(u, w); tb.cone(p, 3.19, z, 0.09, 0.08, 0.13, rgb('#2f6db5'), 0, 8); tb.cone(p, 3.27, z, 0.02, 0.115, 0.1, rgb('#b8431f'), 0, 8); } const [p, z] = at(0, w + 0.4); if (k % 3 === 0) { tb.cone(p, 3.19, z, 0.05, 0.2, 0.22, rgb('#d9b25a'), 0, 10); for (let j = 0; j < 6; j++) tb.sphere(p + 0.1 * Math.cos(j), 3.28, z + 0.1 * Math.sin(j), 0.05, rgb('#4a2412'), 0, 0.8, 4); } else if (k % 3 === 1) { tb.cone(p, 3.19, z, 0.05, 0.19, 0.2, rgb('#e8e0d0'), 0, 10); tb.sphere(p, 3.3, z, 0.13, rgb('#d9822b'), 0, 0.6, 6); } else tb.sphere(p, 3.32, z, 0.1, [1, 0.6, 0.2], 1.0, 1.2, 6); }
      for (const w of [-3, 0, 3]) { const [p, z] = at(0, w), q = { x: p, z, r: 0, r1: 1.5 }; world.solids.add(q); g.tables.push(q); } g.places ||= []; for (let k = 0; k < 9; k++) g.places.push([s + (k % 5 - 2) * 1.9, -127.6 + (k < 5 ? -1.55 : 1.55), k < 5 ? 1 : -1]); }
    const lune = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float d=length(v)*1.9; float a=smoothstep(1.,.97,d)*smoothstep(.90,.95,length(v*1.9-vec2(.34,.20))); float h=exp(-d*d*1.4)*.10*smoothstep(1.9,1.2,d); gl_FragColor=vec4(vec3(1.,.95,.82)*(a*1.1+h),a+h); }' })); lune.scale.setScalar(150); lune.frustumCulled = false; g.lune = lune; g.add(lune);
    g.add(new THREE.Mesh(cg.build(), litMat({ double: true }))); const t = new THREE.Mesh(tb.build(), litMat({ rough: 0.6 })); t.castShadow = t.receiveShadow = true; g.add(t); dorer(g);
  };

  const Z = new THREE.Color('#8a6a44'), init = { chergui() { groupe('chergui'); }, soir() { groupe('soir'); }, match, ramadan };
  const rangerFoule = () => { if (foule) { for (const [p, o] of foule) Object.assign(p, o); foule = null; } };
  const asseoir = (L, f) => { foule = foule || []; L.forEach((q, i) => { const p = people.list[i * 2 % people.list.length]; if (foule.some(z => z[0] === p)) return; foule.push([p, { r: p.r, s: p.s, v: p.v, face: p.face }]); Object.assign(p, f(q)); }); };
  function set(n) {
    if (!init[n]) n = 'soir'; id = n; if (!D[n]) init[n](); for (const k in D) D[k].visible = k === n; rangerFoule(); VENT.value = 0; for (const c of traffic.cars) c.off = false; ftourFait = false; but = 0; prochain = 16; scoreM = scoreV = 0; rafale = 0; attente = 5; snd.vent(0);
    const m = D.match, r = D.ramadan; if (m) for (const w of [-4.6, 0, 4.6]) m['s' + w].r = n === 'match' ? 1.2 : 0; if (r) for (const q of r.tables) q.r = n === 'ramadan' ? q.r1 : 0;
    if (n === 'match') { const L = []; for (let k = 0; k < (low ? 18 : 40); k++) L.push([246 + (k % 9 - 4) * 1.7 + (k * 0.37 % 1), -114 - Math.floor(k / 9) * 2.2]); asseoir(L, ([s, q]) => ({ s, r: q, v: 0, face: angle(s) - Math.PI / 2 })); }
  }
  const G4 = new THREE.Matrix4();
  function update(dt, G, P, cam) {
    const jeu = G.mode === 'play', g = D[id]; etat = null;
    if (id === 'match') {
      if (jeu) { prochain -= dt; if (prochain <= 0) { prochain = 34 + Math.random() * 14; const m = scoreM <= scoreV + 1 || Math.random() < 0.7; if (m) { scoreM++; but = 12; snd.play.clameur(); feu(5); say('Toute la corniche', scoreM > 1 ? 'Encore un ! Dima Maghrib !' : 'BUUUT ! Dima Maghrib !'); popup('But du Maroc', 'Points x2', true); G.but = (G.but || 0) + 1; for (const p of people.list) { p.jump = 0.75; p.jx = p.jz = 0; } } else { scoreV++; snd.play.fail(); say('Toute la corniche', 'Aïe… On va égaliser, inch’Allah.'); } } }
      if (but > 0) { but -= dt; etat = { t: `But ! Points x2 : ${Math.ceil(but)} s`, on: true }; if (Math.random() < dt * 5) snd.play.honk(); if (Math.random() < dt * 0.9) for (const p of people.list) if (p.jump <= 0 && Math.random() < 0.5) { p.jump = 0.75; p.jx = p.jz = 0; } } else { etat = { t: `Maroc ${scoreM} - ${scoreV} Visiteurs` }; if (jeu && Math.random() < dt * 0.35) snd.play.honk(); }
      ecranT -= dt; if (ecranT <= 0 && Math.hypot(P.s - 246, P.r + 110) < 170) { ecranT = 0.08; ecran(g, G.t); }
      let i = 0; for (const p of people.list) { if (i >= g.NP * 0.6) break; if ((p.k * 7 + p.i) % 2 && !foule?.some(q => q[0] === p)) continue; const x = wx(p.r, p.s), z = -p.s, a = angle(p.s) + p.ph, y = height(p.r) + p.h * 0.7 + 1.15 + Math.sin(G.t * 5 + p.ph) * 0.07; setInst(g.pp, i, x + 0.28, y, z, a, 1, 0, Math.sin(G.t * 3 + p.ph) * 0.25); setInst(g.pf, i, x + 0.28, y, z, a, 1, 0, Math.sin(G.t * 3 + p.ph) * 0.25); i++; }
      for (const c of traffic.cars) { if (i >= g.NP) break; if ((c.s | 0) % 1 || c.k === 'bus' || Math.hypot(c.x - P.x, c.z - P.z) > 120) continue; const sx = Math.cos(c.ry) * c.w * 0.46, sz = -Math.sin(c.ry) * c.w * 0.46; setInst(g.pp, i, c.x + sx, 3.2, c.z + sz, c.ry + Math.PI / 2); setInst(g.pf, i, c.x + sx, 3.2, c.z + sz, c.ry - Math.PI / 2); i++; } g.pp.count = g.pf.count = i; g.pp.instanceMatrix.needsUpdate = g.pf.instanceMatrix.needsUpdate = true;
    }
    if (id === 'ramadan') {
      g.lune.position.set(cam.position.x - 1500, 1050, cam.position.z - 2500); g.lune.lookAt(cam.position); g.lune.material.opacity = 1;
      const left = FTOUR - G.time; if (jeu && !ftourFait && left <= 0) { ftourFait = true; snd.play.canon(); feu(3); G.clock += 12; popup('Le canon du ftour', '+12 s', true); say('Toute la corniche', 'Saha ftourkoum !'); tip('Tout le monde est à table : la route est presque vide. Profites-en !', 5); traffic.cars.forEach((c, i) => { if (i % 6) c.off = true; }); asseoir(g.places, ([s, r, d]) => ({ s, r, v: 0, face: angle(s) - d * Math.PI / 2 })); G.retour = 38; }
      if (ftourFait && jeu && G.retour > 0) { G.retour -= dt; if (G.retour <= 0) { for (const c of traffic.cars) if (Math.hypot(c.s - P.s) > 90) c.off = false; else c.attend = true; tip('Les gens sortent se promener : la circulation reprend.', 4); } } for (const c of traffic.cars) if (c.attend && Math.abs(c.s - P.s) > 90) { c.off = c.attend = false; }
      etat = G.mode === 'menu' ? null : ftourFait ? { t: 'Ramadan moubarak' } : { t: `Ftour dans ${Math.max(0, Math.ceil(left))} s : pourboires x2`, on: left < 20 };
    }
    if (id === 'chergui') {
      if (jeu) { attente -= dt; if (attente <= 0 && rafale <= 0) { rafale = 3.4; attente = 8 + Math.random() * 4; popup('Rafale !', 'Tiens bon'); snd.play.rafale(); const L = world.props.filter(p => p.name === 'parasol' && !p.hit && Math.abs(p.z - P.z) < 120).slice(0, 5); for (const o of L) { o.hit = true; o.vx = -9 - Math.random() * 7; o.vz = (Math.random() - 0.5) * 5; o.vy = 5 + Math.random() * 4; o.t = 0; o.sp = 5; o.rx = 0; G.vole?.(o); } } }
      if (rafale > 0) rafale -= dt; const v = rafale > 0 ? Math.sin(Math.min(1, (3.4 - rafale) / 0.7) * Math.PI / 2) * Math.min(1, rafale / 0.6) : 0; VENT.value += ((0.38 + v * 0.75) - VENT.value) * Math.min(1, dt * 4); G.souffle = v; snd.vent(jeu || G.mode === 'count' ? 0.25 + v * 0.75 : 0); etat = { t: rafale > 0 ? 'Rafale ! Contre-braque vers la mer' : 'Chergui : points +30 %', on: rafale > 0 };
      for (let k = 0; k < (rafale > 0 ? 7 : 2); k++) if (Math.random() < dt * 60) { const f = 4 + Math.random() * 26, l = 8 + Math.random() * 22; fx.emit(P.x + P.dx * f + l, P.y + 0.3 + Math.random() * 3.5, P.z + P.dz * f + (Math.random() - 0.5) * 24, -16 - v * 16, (Math.random() - 0.4) * 1.5, (Math.random() - 0.5) * 3, [0.62, 0.45, 0.27], 0.35 + Math.random() * 0.5, 1.3, 0); }
      scene.fog.color.lerp(Z, 0.62); scene.fog.near = 60; scene.fog.far = 2300;
    } else { G.souffle = 0; scene.fog.near = 350; scene.fog.far = 6500; }
    return etat;
  }
  return { set, update, get id() { return id; }, get double() { return id === 'match' && but > 0; }, get avantFtour() { return id === 'ramadan' && !ftourFait; }, bonus: () => id === 'chergui' ? 1.3 : id === 'match' && but > 0 ? 2 : 1 };
}

// ---------------- taxi rival
export function makeRival(scene) {
  const g = new THREE.Group(), m = byMaterial(A.glb.taxi), c = new THREE.Color('#e8b418'); for (const n in m) { const t = vmat(n); if (n === 'paint') t.color.copy(c); if (n === 'lightF') t.emissiveIntensity = 6; if (n === 'lightR') t.emissiveIntensity = 3; const o = new THREE.Mesh(m[n], t); o.castShadow = o.receiveShadow = true; g.add(o); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cv(256, 96, (x, w, h) => { x.fillStyle = '#8e1f12'; x.beginPath(); x.roundRect(4, 4, w - 8, 66, 14); x.fill(); x.beginPath(); x.moveTo(108, 68); x.lineTo(148, 68); x.lineTo(128, 94); x.fill(); x.fillStyle = '#ffcf33'; x.font = '40px Bungee, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('RIVAL', w / 2, 40); }), depthTest: false, fog: false })); s.scale.set(3.4, 1.28, 1); s.position.y = 3.1; s.renderOrder = 19; g.add(s); g.visible = false; scene.add(g); dorer(g);
  let d = 1, v = 0, S = 0, but = 0; return { group: g, get s() { return S; }, get r() { return d > 0 ? -176.85 : -188.85; }, start(s0, s1, t) { d = Math.sign(s1 - s0) || 1; S = s0 + d * 3; but = s1; v = Math.abs(s1 - S) / t; g.visible = true; }, stop() { g.visible = false; }, update(dt, P) { if (!g.visible) return false; S += d * v * dt; g.position.set(wx(this.r, S), 2.2, -S); g.rotation.y = angle(S) + (d > 0 ? 0 : Math.PI); s.scale.setScalar(1).multiplyScalar(1); const k = Math.max(1, Math.hypot(g.position.x - P.x, g.position.z - P.z) / 22); s.scale.set(3.4 * k, 1.28 * k, 1); s.position.y = 2.6 + 0.6 * k; return (S - but) * d >= 0; } };
}

// ---------------- defis a recompense (trois a la fois)
export const DEFIS = [
  { id: 'l3', t: 'Livre 3 commandes en une partie', dh: 40, ok: G => G.done >= 3 }, { id: 'f5', t: 'Frôle 5 voitures en une partie', dh: 40, ok: G => G.stats.near >= 5 }, { id: 'o20', t: 'Ramasse 20 oranges en une partie', dh: 40, ok: G => G.stats.orange >= 20 },
  { id: 'gat', t: 'Livre un gâteau de mariage intact', dh: 80, ok: G => G.stats.gateau >= 1 }, { id: 'tax', t: 'Bats le taxi rival', dh: 80, ok: G => G.stats.taxi >= 1 }, { id: 'mat', t: 'Vois 2 buts du Maroc un soir de match', dh: 60, ok: (G, a) => a === 'match' && G.but >= 2 },
  { id: 'fto', t: 'Livre 3 commandes avant le ftour', dh: 100, ok: G => G.stats.ftour >= 3 }, { id: 'che', t: 'Livre 4 commandes pendant le chergui', dh: 100, ok: (G, a) => a === 'chergui' && G.done >= 4 }, { id: 'dbl', t: 'Réussis une commande double', dh: 80, ok: G => G.stats.double >= 1 },
  { id: 'sau', t: 'Reste 1,3 seconde en l’air', dh: 60, ok: G => G.stats.air >= 1.3 }, { id: 'jus', t: 'Réussis la commande du jus pressé', dh: 80, ok: G => G.stats.jus >= 1 }, { id: 'x5', t: 'Atteins le multiplicateur x5', dh: 120, ok: G => G.mult >= 5 },
  { id: 'cle', t: 'Livre 4 commandes sans un seul choc', dh: 150, ok: G => G.done >= 4 && !G.stats.crash }, { id: 'l10', t: 'Livre 10 commandes en une partie', dh: 200, ok: G => G.done >= 10 }, { id: 's15', t: 'Dépasse 15 000 points', dh: 250, ok: G => G.score >= 15000 },
];
