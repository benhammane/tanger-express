// Tanger Express — le vrai Tanger : front de mer, ville, relief et marina (plan : contributeurs d'OpenStreetMap, ODbL)
// et la lumiere du film : une carte de lumiere calculee au chargement eclaire tout ce qui se trouve sur la corniche.
import * as THREE from 'three';
import { uni } from './assets.js';

let V = null;
export async function loadVille() {
  const r = await fetch('assets/ville.bin'); if (!r.ok) throw new Error('ville.bin'); const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true);
  V = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const T = { float32: Float32Array, uint16: Uint16Array, uint8: Uint8Array };
  for (const [k, t, o, l] of V.a) V[k] = new T[t](buf.slice(4 + n + o, 4 + n + o + l * T[t].BYTES_PER_ELEMENT));
}

// ---------- carte de lumiere : repere (s, r) de la corniche ; rouge = ambre, vert = blanc
export const LUM = { s0: -430, s1: 770, r0: -240, r1: 0 };
export const lum = { tLum: { value: null }, uLum: { value: 1 } };
export function bornes(CUBES, STANDS) {
  const L = []; let i = 0; for (let s = -232; s < 700; s += 8.5, i++) [-160.5, -151, -141.5, -132].forEach((r, k) => { const S = s + (k % 2 ? 4.2 : 0); if (CUBES.some(c => Math.abs(c - S) < 7 && r < -148) || STANDS.some(c => Math.abs(c.s - S) < 8 && r > -145)) return; L.push([r, S]); }); return L;
}
export function carte(B, STANDS, low) {
  const W = low ? 2048 : 4096, H = low ? 384 : 704, A = new Float32Array(W * H * 2), kx = W / (LUM.s1 - LUM.s0), ky = H / (LUM.r1 - LUM.r0);
  const splat = (s, r, R, f, c) => { const i0 = Math.max(0, Math.floor((s - R - LUM.s0) * kx)), i1 = Math.min(W, Math.ceil((s + R - LUM.s0) * kx)), j0 = Math.max(0, Math.floor((r - R - LUM.r0) * ky)), j1 = Math.min(H, Math.ceil((r + R - LUM.r0) * ky)); for (let j = j0; j < j1; j++) { const v = (j + 0.5) / ky + LUM.r0 - r; for (let i = i0; i < i1; i++) { const u = (i + 0.5) / kx + LUM.s0 - s, q = 1 - (u * u + v * v) / (R * R); if (q > 0) A[(j * W + i) * 2 + c] += f(u, v) * Math.min(1, q * 2); } } };
  const lampe = (s, r, h, k, c = 0) => splat(s, r, h * 4.2, (u, v) => k * Math.pow(1 + (u * u + v * v) / (h * h * 0.7), -1.6), c);
  for (let s = -408; s < 760; s += 28) { lampe(s, -174, 9, 1.05); lampe(s + 14, -195.5, 9, 1.05); lampe(s + 7, -204, 5, 0.32); }
  for (const [r, s] of B) splat(s, r, 12, (u, v) => { const q = u * u + v * v; return 2.1 * Math.exp(-((v / 3.1) ** 2) - (u / 1.05) ** 2) * (1 - 0.85 * Math.exp(-q / 0.4)) + 0.12 * Math.exp(-q / 26); }, 0);
  for (let s = -392; s < -240; s += 16) lampe(s, -145, 3.2, 0.9);
  for (let s = -405; s < 720; s += 17) splat(s, -119, 10, (u, v) => 0.55 * Math.exp(-((v / 3) ** 2) - (u / 1.2) ** 2) + 0.08 * Math.exp(-(u * u + v * v) / 22), 0);
  for (const q of STANDS) lampe(q.s, -132, 3.6, 0.8);
  for (let s = -370; s < 720; s += 75) splat(s, -88, 78, (u, v) => 0.24 * Math.exp(-(u * u + v * v) / 700) + 0.10 * Math.exp(-(u * u + v * v) / 2400), 1);
  for (const [s, r] of [[-262, -80], [-345, -82], [-300, -116]]) splat(s, r, 80, (u, v) => 0.62 * Math.exp(-(u * u + v * v) / 800) + 0.10 * Math.exp(-(u * u + v * v) / 2400), 1);
  const D = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { D[i * 4] = Math.min(255, Math.sqrt(A[i * 2] / 4) * 255); D[i * 4 + 1] = Math.min(255, Math.sqrt(A[i * 2 + 1] / 4) * 255); D[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, W, H); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = low ? 4 : 12; t.needsUpdate = true; lum.tLum.value = t;
}
// ajoute cette lumiere a toutes les matieres de la scene (sols, murs, palmiers, passants, voitures...)
const GL = `
{ vec3 wP=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; vec3 wN=(vec4(geometryNormal,0.)*viewMatrix).xyz; float hL=max(wP.y-2.4,0.); wP+=vec3(wN.x,0.,wN.z)*min(3.4,hL*1.2+.2);
  float s=-wP.z, a=clamp(s,0.,760.), b=min(s,0.), r=wP.x-(.0005*a*a+.00022*b*b); vec2 q=vec2((s-(${LUM.s0}.))/${LUM.s1 - LUM.s0}.,(r-(${LUM.r0}.))/${LUM.r1 - LUM.r0}.); vec2 k=smoothstep(vec2(0.),vec2(.02,.04),q)*smoothstep(vec2(0.),vec2(.02,.04),1.-q);
  vec2 l=texture2D(tLum,q).rg; l*=l*4.*k.x*k.y; float up=.5+.5*wN.y; float h=exp(-hL*.15)*1.02+.03;
  vec3 c=vec3(1.25,.45,.075)*l.r+vec3(1.,.90,.74)*l.g; if(abs(wN.y)<.6) c*=vec3(.85,.95,1.2); reflectedLight.indirectDiffuse+=diffuseColor.rgb*c*h*uLum*(wN.y>.6&&hL>4.?.25:1.); }
#include <lights_fragment_end>`;
export function dorer(root) {
  const vus = new Set(); root.traverse(o => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m || vus.has(m) || !(m.isMeshStandardMaterial) || m.userData.dore) continue; vus.add(m); m.userData.dore = true; const p = m.onBeforeCompile, k = m.customProgramCacheKey, base = Object.hasOwn(m, 'customProgramCacheKey') ? k.call(m) : String(p);
    m.onBeforeCompile = (sh, r) => { p?.call(m, sh, r); sh.uniforms.tLum = lum.tLum; sh.uniforms.uLum = lum.uLum; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tLum; uniform float uLum;').replace('#include <lights_fragment_end>', GL); }; m.customProgramCacheKey = () => base + '|lum'; m.needsUpdate = true; } });
}

// ---------- immeubles
class Murs { constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.w = []; }
  quad(a, b, y0, y1, w0, w1, h0, h1, z, col, e) { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (const [q, y, u, h] of [[a, y0, w0, h0], [b, y0, w1, h0], [b, y1, w1, h1], [a, y0, w0, h0], [b, y1, w1, h1], [a, y1, w0, h1]]) { this.p.push(q[0], y, q[1]); this.n.push(nx, 0, nz); this.c.push(...col); this.e.push(e); this.w.push(u, h, z); } }
  build() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aE', this.e, 1], ['aW', this.w, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; } }
// chaque balcon ou corniche est rattache a son immeuble ; ce qui n'appartient a rien est retire
function rattacher() { const d = V.det, nd = V.nd, own = new Int32Array(nd).fill(-1), L = []; let o = 0; for (let k = 0; k < V.nb; k++) { const n = V.cnt[k], P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const x = V.xy[(o + i) * 2], z = V.xy[(o + i) * 2 + 1]; P.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } o += n; if (V.gt[k * 3 + 2] > -420) L.push([k, P, x0 - 2.6, x1 + 2.6, z0 - 2.6, z1 + 2.6, V.gt[k * 3], V.gt[k * 3 + 1]]); }
  for (let q = 0; q < nd; q++) { const i = q * 12, x = (d[i] + d[i + 6]) / 2, z = (d[i + 2] + d[i + 8]) / 2, y = (d[i + 1] + d[i + 7]) / 2; let best = 2.6; for (const [k, P, x0, x1, z0, z1, g, t] of L) { if (x < x0 || x > x1 || z < z0 || z > z1 || y > t + 3.4 || y < g - 1) continue; let ins = false, m = 1e9; for (let a = 0; a < P.length; a++) { const [ax, az] = P[a], [bx, bz] = P[(a + 1) % P.length], ux = bx - ax, uz = bz - az, s = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); m = Math.min(m, Math.hypot(x - ax - ux * s, z - az - uz * s)); if ((az > z) !== (bz > z) && x < ax + (z - az) * ux / uz) ins = !ins; } if (ins) m = 0; if (m < best) { best = m; own[q] = k; } } }
  let c = 0; const l = new Uint8Array(nd); for (let q = 0; q < nd; q++) { const k = own[q], i = q * 12; if (k < 0) { l[q] = 1; c++; for (let a = 0; a < 12; a++) d[i + a] = 0; continue; } const g = V.gt[k * 3], r = V.gt[k * 3 + 2]; if (r > -285 && g > 2.5) for (let a = 1; a < 12; a += 3) d[i + a] -= g - 2.35; } V.retires = c; }
export function batir(low) {
  rattacher(); const m = new Murs(), rp = [], rc = [], fronts = [], toit = (P, y, c) => { const v = P.map(q => new THREE.Vector2(q[0], -q[1])); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, d] = t.map(i => P[i]), s = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); for (const q of s < 0 ? [a, b, d] : [a, d, b]) { rp.push(q[0], y, q[1]); rc.push(...c); } } };
  const bloc = (P, g, top, col, shop, up, con, id) => { const e = 1 + (id * 37) % 479, y5 = y => 5.9 + ((y - g) / 3.05 - 1) * 3.2, sol = Math.min(g, 2.3) - 0.3;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue; const nb = Math.max(1, Math.round(L / 3.4)) * 3.5, ns = Math.max(1, Math.round(L / 2.4)) * 2.4; m.quad(a, b, sol, g + 0.02, 0, nb, 2, 2.3, 0, col.map(v => v * 0.8), -1); if (shop > 0.5) m.quad(a, b, g, g + 3.05, 0, ns, 2.36, 5.10, 0, col, 1000 + e); else m.quad(a, b, g, g + 3.05, 0, nb, 2.7, 5.8, 0, col, -1); m.quad(a, b, g + 3.05, top, 0, nb, 5.9, y5(top), up, con ? col : col, con ? -1 : e); }
    toit(P, top - 0.9, col.map((v, i) => v * 0.5 + [0.08, 0.06, 0.05][i])); };
  let o = 0; for (let k = 0; k < V.nb; k++) { const n = V.cnt[k], P = []; for (let i = 0; i < n; i++) P.push([V.xy[(o + i) * 2], V.xy[(o + i) * 2 + 1]]); o += n; let [g, t, r] = V.gt.subarray(k * 3, k * 3 + 3); const c = V.col.subarray(k * 6, k * 6 + 6); if (low && r < -650 && k % 2) continue; if (r > -285 && g > 2.5) { const dy = g - 2.35; g -= dy; t -= dy; } if (r > -260) fronts.push(P); bloc(P, g, t, [c[0], c[1], c[2]], c[3], c[4], c[5], k); }
  V.mbat.forEach(([P, f], i) => bloc(P, 2.4, 2.4 + f * 3.05 + 1, [0.75, 0.73, 0.69], 1, 0, 0, 7 + i));
  const toits = new THREE.BufferGeometry(); toits.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); toits.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); toits.setAttribute('normal', new THREE.Float32BufferAttribute(rp.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); toits.setAttribute('aE', new THREE.Float32BufferAttribute(new Float32Array(rp.length / 3), 1));
  // balcons, corniches, edicules
  const nd = V.nd, d = V.det, p = new Float32Array(nd * 12), nn = new Float32Array(nd * 12), cc = new Float32Array(nd * 12), ix = new Uint32Array(nd * 6); p.set(d); for (let q = 0; q < nd; q++) { const i = q * 12, ax = d[i + 3] - d[i], ay = d[i + 4] - d[i + 1], az = d[i + 5] - d[i + 2], bx = d[i + 6] - d[i], by = d[i + 7] - d[i + 1], bz = d[i + 8] - d[i + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; for (let v = 0; v < 4; v++) { nn.set([x, y, z], i + v * 3); for (let w = 0; w < 3; w++) cc[i + v * 3 + w] = V.dc[q * 3 + w] / 255; } ix.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6); }
  const det = new THREE.BufferGeometry(); det.setAttribute('position', new THREE.BufferAttribute(p, 3)); det.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); det.setAttribute('color', new THREE.BufferAttribute(cc, 3)); det.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(nd * 4), 1)); det.setIndex(new THREE.BufferAttribute(ix, 1));
  return { murs: m.build(), toits, det, fronts };
}
export function relief(shore) { const [s0, ds, ns] = V.gs, [r0, dr, nr] = V.gr, p = [], c = [], ix = [], sh = s => s > 700 ? 245 + (s - 700) * 0.7 : shore(s); for (let i = 0; i < ns; i++) for (let j = 0; j < nr; j++) { const s = s0 + i * ds, r = j === nr - 1 ? -238 : r0 + j * dr; p.push(sh(s) + r, j === nr - 1 ? 2.3 : 2.3 + Math.max(0, V.H[i * nr + j] - 2.3) * Math.min(1, Math.max(0, (-290 - r) / 90)), -s); const v = 0.7 + 0.3 * Math.sin(i * 1.7 + j * 2.3); c.push(0.17 * v, 0.14 * v, 0.11 * v); if (i && j) { const a = (i - 1) * nr + j - 1, b = i * nr + j - 1; ix.push(a, a + 1, b + 1, a, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('aE', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); return g; }
export const ville = () => V;
// points lumineux : rues de la ville, collines de Malabata, pontons, quais
export function points(shore, low) {
  const p = [], c = [], z = [], R = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), sh = s => s > 700 ? 245 + (s - 700) * 0.7 : shore(s), add = (x, y, zz, k, col) => { p.push(x, y, zz); z.push(k); c.push(...col); }, am = [1, 0.50, 0.14], bl = [1, 0.82, 0.60];
  const [s0, ds, ns] = V.gs, [r0, dr, nr] = V.gr; for (let k = 0; k < (low ? 1500 : 4200); k++) { const i = 1 + Math.floor(R() * (ns - 2)), j = Math.floor(R() * (nr - 1)), s = s0 + (i + R()) * ds, r = r0 + (j + R()) * dr; add(sh(s) + r, Math.max(2.3, V.H[i * nr + j]) + 5 + R() * 14, -s, 2.2 + R() * 1.6, R() < 0.7 ? am : bl); }
  for (const q of V.pontons) for (let i = 1; i < q.length; i++) { const L = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); for (let t = 5; t < L; t += 13) add(q[i - 1][0] + (q[i][0] - q[i - 1][0]) * t / L, 2.1, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * t / L, 0.8, bl); }
  const Q = V.quai; for (let i = 1; i < Q.length; i++) { const L = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); for (let t = 8; t < L; t += 24) add(Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * t / L, 8, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * t / L, 1.6, am); }
  for (let k = 0; k < (low ? 700 : 2600); k++) { const t = Math.pow(R(), 1.2), a = R(); const [x, zz, h] = rive(t, a * a * a); add(x, h + 4, zz, 2.2 + R() * 2.6, R() < 0.75 ? am : bl); }
  for (let k = 0; k < 170; k++) { const [x, zz] = rive(k / 170, 0); add(x, 7, zz, 5, am); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(z, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: uni.uNight, h: { value: 900 } }, vertexShader: 'attribute float aS; attribute vec3 color; varying vec3 vC; uniform float h,uNight; void main(){ vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float s=aS*h/-v.z*.62; gl_PointSize=clamp(s,1.5,26.); float d=min(1.,s/1.6); vC=color*mix(.35,1.,d)*exp(v.z/5200.)*smoothstep(.3,.6,uNight); }', fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*4.5)+smoothstep(.45,.2,d)*1.4; gl_FragColor=vec4(vC*a*(1.-smoothstep(.85,1.,d)),1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 3; return o;
}
// rive d'en face (Malabata) : l'arc de la baie derriere le joueur
export function rive(t, a) { const A = -2.35 + t * 1.95, R = 1500 + 500 * t, cx = 480, cz = -150, k = R + a * 900; const x = cx + Math.cos(-A) * k * 0.9, z = cz + Math.sin(-A) * k; return [x, z, 2 + colline(t, a)]; }
const colline = (t, a) => (Math.sin(Math.PI * Math.min(1, a * 0.62)) * (70 + 95 * Math.exp(-(((t - 0.72) / 0.16) ** 2)) + 24 * Math.sin(t * 17)) * Math.min(1, (1.02 - t) * 7));
export function malabata() { const p = [], c = [], ix = [], N = 90, M = 10; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const [x, z, h] = rive(i / N, j / M); p.push(x, j ? h : -2, z); c.push(0.07, 0.065, 0.055); if (i && j) { const a = (i - 1) * (M + 1) + j - 1, b = i * (M + 1) + j - 1; ix.push(a, a + 1, b + 1, a, b + 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('aE', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3), 1)); return g; }
export function quai() { const Q = V.quai, sh = new THREE.Shape(Q.map(q => new THREE.Vector2(q[0], -q[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: 4.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -2, 0); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([0.17, 0.13, 0.095], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; }
