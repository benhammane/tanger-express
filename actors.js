// Tanger Express — scooter, circulation, passants, chats, mouettes, particules
import * as THREE from 'three';
import { A, uni, vatMesh, byMaterial, vmat, pbr } from './assets.js';
import { peindre, tenue, tete, accessoire } from './boutique.js';
import { Geo, rgb, litMat, setInst, wx, height, angle, U, pick, rnd, ROAD, S_MIN, S_MAX, CUBES, STANDS, signTexture } from './world.js';


const I4 = new THREE.Matrix4(), glow = [];
export function lights(n) { const k = THREE.MathUtils.smoothstep(n, 0.25, 0.6); for (const [m, a, b] of glow) m.emissiveIntensity = a + k * b; }
export function makeScooter({ moto, peinture, tenue: ten, casque }) {
  const color = moto.color; glow.length = glow.base ?? glow.length;
  const G = new THREE.Group(), tilt = new THREE.Group(); G.add(tilt); const root = A.glb[moto.glb], mats = {}; const M = n => (mats[n] ||= vmat(n));
  peindre(M('paint'), peinture, color, null, moto.glb); glow.push([M('lightF'), 0.5, 7], [M('lightR'), 0.5, 4]);
  const put = (f, to) => { const g = byMaterial(root, f); for (const k in g) { const m = new THREE.Mesh(g[k], M(k)); m.castShadow = m.receiveShadow = true; to.add(m); } };
  put(o => !(o.name.startsWith('roue') || o.parent.name.startsWith('roue')), tilt);
  const wheels = ['roueAV', 'roueAR'].map(n => { const w = new THREE.Group(), t = new THREE.Group(), o = root.getObjectByName(n), p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); put(q => q.name === n || q.parent.name === n, t); t.position.set(p.x, -p.y, p.z); w.add(t); w.position.set(-p.x, p.y, -p.z); tilt.add(w); return w; });
  const rm = new THREE.MeshStandardMaterial({ map: tenue(ten), normalMap: A.tex.rider_n, roughness: 0.78, alphaTest: 0.3 }), rider = vatMesh(A.vat.rider, rm, 1); rm.normalScale.set(0.8, 0.8);
  const hm = [peindre(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide }), casque, '#f3efe2', { y: tete().c.y, z: tete().c.z }), new THREE.MeshPhysicalMaterial({ color: casque.b || (casque.x ? casque.a : color), roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide }), new THREE.MeshPhysicalMaterial({ color: casque.v || 0x1a1410, roughness: 0.05, metalness: 0.4, transparent: true, opacity: casque.v ? 0.78 : 0.62, side: THREE.DoubleSide, clearcoat: 1 })]; const helmet = vatMesh(A.vat.helmet, hm, 1);
  for (const m of [rider, helmet]) { m.setMatrixAt(0, I4); m.castShadow = m.receiveShadow = true; tilt.add(m); }
  const acc = accessoire(casque); if (acc) tilt.add(acc);
  const t = signTexture('TANGER EXPRESS', '#f4b21c', '#8e1f12', 512, 384); for (const [x, z, r] of [[0.2325, 0.90, Math.PI / 2], [-0.2325, 0.90, -Math.PI / 2], [0, 1.1225, 0]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.27), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 })); p.position.set(x, 1.09, z); p.rotation.y = r; tilt.add(p); }
  return { group: G, tilt, wheels, pose(lean, tuck) { const l = Math.min(1, Math.abs(lean)); acc?.pose(l > tuck ? (lean > 0 ? 2 : 1) : 3, Math.max(l, tuck)); for (const m of [rider, helmet]) { m.anim.setXYZW(0, 0, l > tuck ? (lean > 0 ? 2 : 1) : 3, Math.max(l, tuck), 0); m.anim.needsUpdate = true; } } };
}

const tmp = { a: new Float32Array(16), setMatrixAt(i, m) { m.toArray(this.a); } };
export function makeTraffic(scene, low) {
  glow.base = 2;
  const kinds = { auto: 0, suv: 0, taxi: 0, van: 0, bus: 0 }, cars = [], cols = ['#eceeee', '#c3c8cb', '#1b1d20', '#7d120c', '#15305c', '#6d7479', '#cfc4ab', '#33413a', '#eceeee', '#25282c'];
  ROAD.lanes.forEach(([r, d], li) => { let s = S_MIN - 40 + U(0, 30); const v0 = [9, 11.5, 13][li % 3 === 0 ? (d > 0 ? 0 : 2) : li % 3 === 1 ? 1 : (d > 0 ? 2 : 0)]; while (s < S_MAX + 30) { const q = rnd(), k = q < 0.36 ? 'auto' : q < 0.57 ? 'suv' : q < 0.84 ? 'taxi' : q < 0.94 ? 'van' : 'bus'; cars.push({ k, i: kinds[k]++, r, d, s, v0: v0 * U(0.92, 1.05), v: v0, lane: li, near: 0, honk: 0 }); s += U(20, low ? 70 : 52); } });
  const SZ = { taxi: [3.9, 1.7], auto: [4.5, 1.8], suv: [4.5, 1.86], van: [5.2, 1.98], bus: [11, 2.52] }, M = {}, mats = {};
  for (const k0 in kinds) for (const lo of [0, 1]) { const k = k0 + (lo ? '_lo' : ''), g = byMaterial(A.glb[k]); M[k] = []; M[k].n = 0; for (const n in g) { const mt = n === 'paint' ? vmat(n) : (mats[n] ||= vmat(n)); const m = new THREE.InstancedMesh(g[n], mt, Math.max(1, kinds[k0])); m.castShadow = !lo && n !== 'chrome' && n !== 'plate'; m.receiveShadow = true; m.frustumCulled = false; m.paint = n === 'paint'; scene.add(m); M[k].push(m); } for (const m of M[k]) if (m.paint) m.setColorAt(0, new THREE.Color('#fff')); if (!lo) for (const c of cars) if (c.k === k) { [c.L, c.w] = SZ[k]; c.col = new THREE.Color(k === 'taxi' ? '#1c8f96' : k === 'van' ? pick(['#eceeee', '#dfe2e2', '#25282c']) : pick(cols)); } }
  glow.push([mats.lightF, 0.25, 6], [mats.lightR, 0.35, 3.2]);
  const lanes = ROAD.lanes.map((_, i) => cars.filter(c => c.lane === i)), span = S_MAX - S_MIN + 90;
  return {
    cars, update(dt, pl, boost, eye) {
      for (const L of lanes) { L.sort((a, b) => (b.s - a.s) * a.d); for (let i = 0; i < L.length; i++) { const c = L[i], f = L[(i - 1 + L.length) % L.length]; let gap = ((f.s - c.s) * c.d + span) % span - (f.L + c.L) / 2; if (L.length < 2) gap = 99; let t = c.v0 * boost; if (gap < 14) t = Math.min(t, f.v * Math.max(0, (gap - 2) / 9));
        const ps = (pl.s - c.s) * c.d, pr = Math.abs(pl.r - c.r); if (pr < 1.9 && ps > 0 && ps < 9 + c.v * 0.5 && pl.v < c.v) { t = Math.min(t, Math.max(0, (ps - 4) * 1.2)); c.honk = 1; }
        c.v += Math.max(-22 * dt, Math.min(6 * dt, t - c.v)); } }
      for (const c of cars) { c.s += c.d * c.v * dt; if (c.s > S_MAX + 45) c.s -= span; if (c.s < S_MIN - 45) c.s += span; c.x = wx(c.r, c.s); c.z = -c.s; c.ry = angle(c.s) + (c.d > 0 ? 0 : Math.PI); c.near -= dt; if (c.off) { c.x = c.z = 1e5; continue; } const ex = c.x - eye.x, ez = c.z - eye.z, d = Math.hypot(ex, ez); if (d > 620 || (d > 40 && ex * eye.dx + ez * eye.dz < -8)) continue; const L = M[c.k + (d > (low ? 22 : 52) ? '_lo' : '')], i = L.n++; setInst(tmp, 0, c.x, 2.2, c.z, c.ry); for (const m of L) { m.instanceMatrix.array.set(tmp.a, i * 16); if (m.paint) c.col.toArray(m.instanceColor.array, i * 3); } }
      for (const k in M) { for (const m of M[k]) { m.count = M[k].n; m.instanceMatrix.needsUpdate = true; if (m.paint) m.instanceColor.needsUpdate = true; } M[k].n = 0; }
    },
  };
}

export function makePeople(scene, low) {
  const n = low ? 64 : 150, list = [], cnt = Array(9).fill(9);
  for (let i = 0; i < n; i++) { const k = i % 9, z = rnd(); let r, s; if (z < 0.55) { r = U(-164, -126); s = U(-60, 700); } else if (z < 0.7) { r = -145 + U(-1, 1); s = U(-385, -60); } else if (z < 0.88) { r = U(-95, -6); s = U(-380, 700); } else { r = U(-203.5, -198.5); s = U(-380, 720); } list.push({ k, i: cnt[k]++, r, s, d: rnd() < 0.5 ? 1 : -1, v: rnd() < 0.75 ? U(0.9, 1.7) : 0, ph: U(0, 12), face: U(0, 6.28), jump: 0, jr: 0, h: 0, said: 0 }); }
  const M = cnt.map((c, k) => { const m = vatMesh(A.vat['p' + k], new THREE.MeshStandardMaterial({ map: A.tex['p' + k], roughness: 0.82, alphaTest: 0.35, side: THREE.DoubleSide }), c); m.castShadow = m.receiveShadow = true; scene.add(m); setInst(m, 0, 0, -60, 0); return m; });
  const N = Array(9).fill(1), anim = (m, i, base, n, ph) => { const a = Math.floor(ph) % n, b = (a + 1) % n; m.anim.setXYZW(i, base + a, base + b, ph % 1, 0); };
  const api = { list, guests: [], zone: null, client(k, x, y, z, ry, t) { for (let q = 0; q < 9; q++) setInst(M[q], 0, x, q === k ? y : -60, z, ry); if (k >= 0) anim(M[k], 0, 18, 12, t * 5.5); }, update(dt, t, pl, onScare, eye) { N.fill(1);
    for (const p of list) { p.said -= dt; const x = wx(p.r, p.s), z = -p.s, dx = x - pl.x, dz = z - pl.z, d2 = dx * dx + dz * dz;
      if (p.jump <= 0 && d2 < 30 && pl.v > 5 && !pl.air) { const f = dx * pl.dx + dz * pl.dz, lat = dx * -pl.dz + dz * pl.dx; if (f > -0.5 && Math.abs(lat) < 2.1) { p.jump = 0.75; p.jr = (lat >= 0 ? 1 : -1); p.jx = -pl.dz * p.jr * 5.2; p.jz = pl.dx * p.jr * 5.2; if (p.said <= 0) { p.said = 4; onScare(p); } } }
      if (p.jump > 0) { p.jump -= dt; p.s -= p.jz * dt; p.r += p.jx * dt; p.r = Math.max(-203.8, Math.min(-3, p.r)); p.h = Math.sin(Math.max(0, p.jump) / 0.75 * 3.1416) * 1.0; } else { p.h = 0; if (d2 > 60 || pl.v < 4) { p.s += p.d * p.v * dt; if (p.s > 715 || p.s < -386) p.d *= -1; for (const c of CUBES) if (Math.abs(p.s - c) < 7 && Math.abs(p.r + 156) < 7) p.r += (p.r > -156 ? 1 : -1) * 3 * dt; } }
      const ex = x - eye.x, ez = z - eye.z, ed = Math.hypot(ex, ez), Z = api.zone; if (Z && (x - Z.x) ** 2 + (z - Z.z) ** 2 < Z.r * Z.r) { p.s += p.d * p.v * dt * 2; continue; } if (p.v && p.jump <= 0) p.ph += dt * p.v * 12 / 1.42; if (ed > (low ? 110 : 190) || (ed > 14 && ex * eye.dx + ez * eye.dz < -4)) continue; p.i = N[p.k]++; const mv = p.v && p.jump <= 0; if (mv) { anim(M[p.k], p.i, 0, 12, p.ph); } else if (p.jump > 0) anim(M[p.k], p.i, 0, 12, (p.ph += dt * 26)); else anim(M[p.k], p.i, 12, 6, p.ph + t * 0.55);
      setInst(M[p.k], p.i, wx(p.r, p.s), height(p.r) + p.h * 0.7, -p.s, p.jump > 0 ? Math.atan2(-p.jx, -p.jz) : (p.v ? angle(p.s) + (p.d > 0 ? 0 : Math.PI) : p.face), p.k < 5 ? 1 : 0.98); }
    for (const g of api.guests) { const i = N[g.k]; if (i >= M[g.k].instanceMatrix.count) continue; N[g.k]++; anim(M[g.k], i, g.base, g.n, g.ph); setInst(M[g.k], i, g.x, g.y, g.z, g.ry, g.k < 5 ? 1 : 0.98); }
    M.forEach((m, k) => { m.count = N[k]; m.anim.needsUpdate = true; });
    for (const m of M) m.instanceMatrix.needsUpdate = true;
  } }; return api;
}

export function makeCats(scene) {
  const g = byMaterial(A.glb.chat);
  const list = []; for (let i = 0; i < 16; i++) { const r = i % 4 === 0 ? U(-203, -199) : U(-162, -128); list.push({ i, r, s: S_MIN + 30 + i * 67 + U(-15, 15), a: U(0, 6), run: 0, vx: 0, vz: 0, seen: 0 }); }
  const ms = Object.keys(g).map(n => { const m = new THREE.InstancedMesh(g[n], vmat(n), list.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (n === 'poil') list.forEach((c, i) => m.setColorAt(i, new THREE.Color(['#b5672a', '#23201e', '#d9d2c4', '#77716a', '#a07d58'][i % 5]))); scene.add(m); return m; });
  return { list, update(dt, t, pl, onCat) { for (const c of list) { c.seen -= dt; let x = wx(c.r, c.s), z = -c.s; const dx = x - pl.x, dz = z - pl.z, d = Math.hypot(dx, dz); if (d < 7 && pl.v > 5 && c.run <= 0) { c.run = 1.3; const lat = dx * -pl.dz + dz * pl.dx, q = lat >= 0 ? 1 : -1; c.vx = -pl.dz * q * 9 + pl.dx * 2; c.vz = pl.dx * q * 9 + pl.dz * 2; c.a = Math.atan2(-c.vx, -c.vz); if (c.seen <= 0) { c.seen = 6; onCat(c, d); } }
    let y = 0; if (c.run > 0) { c.run -= dt; c.r += c.vx * dt; c.s -= c.vz * dt; c.r = Math.max(-203.5, Math.min(-20, c.r)); y = Math.abs(Math.sin(c.run * 12)) * 0.3; } for (const m of ms) setInst(m, c.i, wx(c.r, c.s), height(c.r) + y, -c.s, c.a + (c.run > 0 ? 0 : Math.sin(t * 0.5 + c.i) * 0.5), 1.25); } for (const m of ms) m.instanceMatrix.needsUpdate = true; } };
}

export function makeCamels(scene, solids) { const src = []; A.glb.dromadaire.traverse(o => o.isMesh && src.push(o)); const g = src[0].geometry.clone(); g.applyMatrix4(src[0].matrixWorld); g.computeBoundingBox(); const b = g.boundingBox; g.translate(0, -b.min.y, 0); const m = new THREE.MeshStandardMaterial({ map: A.tex.dromadaire, roughness: 0.95 }), L = [[-22, 118], [-25, 123], [-20, 127], [-30, -240], [-33, -235]]; const o = new THREE.InstancedMesh(g, m, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; L.forEach(([r, s], i) => { setInst(o, i, wx(r, s), height(r) - 0.03, -s, 1.2 + i * 0.35, 1.05); solids.add({ x: wx(r, s), z: -s, r: 1.1 }); }); scene.add(o); }

export function makeGulls(scene) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 1.5, 0.25, 0.1, 0, 0, 0.5, 0, 0, -0.5, -1.5, 0.25, 0.1], 3)); g.computeVertexNormals(); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#fdfdfd', side: THREE.DoubleSide }), 26); m.frustumCulled = false; scene.add(m); const L = [...Array(26)].map(() => [U(-120, 60), U(-60, 60), U(12, 34), U(0.2, 0.5), U(0, 6.28), U(14, 40)]);
  return t => { L.forEach(([a, b, h, v, p, r], i) => { const q = t * v + p, s = Math.max(-380, Math.min(720, scene.userData.s + b * 2)); setInst(m, i, wx(a, s) + Math.cos(q) * r, h + Math.sin(q * 2) * 2, -s + Math.sin(q) * r, -q + Math.PI, 0.8, 0, 0.35 + Math.sin(t * 6 + p) * 0.12); }); m.instanceMatrix.needsUpdate = true; };
}

export class Particles {
  constructor(scene, tex, n = 900) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.sz = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.m = new Float32Array(n); this.g = new Float32Array(n); this.s0 = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1)); this.geo = g;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: tex }, h: { value: 700 } }, vertexShader: 'attribute float size; attribute vec3 color; uniform float h; varying vec3 c; varying float q; void main(){ c=color; q=.8*clamp(.26/max(size,.01),.22,1.); vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=min(size*h/-v.z,160.); }', fragmentShader: 'uniform sampler2D map; varying vec3 c; varying float q; void main(){ float a=texture2D(map,gl_PointCoord).a; if(a<.02) discard; gl_FragColor=vec4(c,a*q);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const o = new THREE.Points(g, this.mat); o.frustumCulled = false; o.renderOrder = 5; scene.add(o);
  }
  emit(x, y, z, vx, vy, vz, col, size, life, grav = 0) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set(col, i * 3); this.s0[i] = size; this.l[i] = this.m[i] = life; this.g[i] = grav; }
  burst(n, x, y, z, sp, cols, size, life, grav) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), q = sp * (0.4 + 0.6 * Math.random()); this.emit(x, y, z, Math.sin(b) * Math.cos(a) * q, Math.cos(b) * q + sp * 0.3, Math.sin(b) * Math.sin(a) * q, cols[k % cols.length], size, life * (0.6 + 0.4 * Math.random()), grav); } }
  update(dt) { for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.sz[i] = 0; continue; } this.l[i] -= dt; const j = i * 3; this.v[j + 1] -= this.g[i] * dt; for (let k = 0; k < 3; k++) this.p[j + k] += this.v[j + k] * dt; this.sz[i] = this.s0[i] * Math.min(1, 1.6 * this.l[i] / this.m[i]); } for (const k of ['position', 'color', 'size']) this.geo.attributes[k].needsUpdate = true; }
}
