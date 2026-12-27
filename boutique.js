// Tanger Express — boutique : motos, peintures, tenues, casques
import * as THREE from 'three';
import { A } from './assets.js';

export const MOTOS = [
  { id: 'petit', name: 'Le Petit Bleu', glb: 'scooter', color: '#1fa3a0', price: 0, top: 25, acc: 13, grip: 7.5, R: 0.25, note: 'Sage et maniable. Parfait pour apprendre.' },
  { id: 'mob', name: 'La Mobylette', glb: 'mobylette', color: '#d9702b', price: 250, top: 23.5, acc: 17, grip: 9.2, R: 0.29, note: 'Celle de l’oncle. Lente, mais elle passe partout.' },
  { id: 'rouge', name: 'La Harissa', glb: 'scooter', color: '#e23b24', price: 400, top: 28, acc: 15, grip: 6.4, R: 0.25, note: 'Elle pique. Plus rapide, plus nerveuse.' },
  { id: 'jaune', name: 'Le Citron', glb: 'scooter', color: '#f5bd1f', price: 1200, top: 27, acc: 20, grip: 8.5, R: 0.25, note: 'Repart au quart de tour après un choc.' },
  { id: 'rif', name: 'La Rifaine', glb: 'trail', color: '#2f8f4e', price: 1800, top: 27.5, acc: 18, grip: 7.6, R: 0.325, sable: 1, note: 'Pneus à crampons : elle ne ralentit presque pas sur le sable.' },
  { id: 'nuit', name: 'La Reine du Détroit', glb: 'scooter', color: '#4a2f8f', price: 3000, top: 32, acc: 18, grip: 7.4, R: 0.25, note: 'Le scooter le plus rapide de la corniche.' },
  { id: 'cafe', name: 'La Café Maure', glb: 'cafe', color: '#8c1d18', price: 4500, top: 35, acc: 20, grip: 7.0, R: 0.31, note: 'Chrome, cuir et gros moteur. À ne pas mettre entre toutes les mains.' },
  { id: 'tresor', name: 'La Tingitane', glb: 'cafe', color: '#d8a22a', price: 0, secret: 1, top: 36, acc: 21, grip: 8.2, R: 0.31, note: 'Une légende, réservée à qui réunit les 20 souvenirs.' },
];
// motifs : 0 uni, 1 bicolore, 2 bandes, 3 damier, 4 degrade, 5 etoile, 6 zellige, 7 nuit etoilee
export const PEINTURES = [
  { id: 'origine', name: 'D’origine', price: 0, a: null, note: 'La couleur de sortie d’usine.' }, { id: 'corail', name: 'Corail', price: 80, a: '#ff5d3d', note: 'Comme le ciel à 20 h.' }, { id: 'menthe', name: 'Menthe', price: 80, a: '#5fc79a', note: 'Fraîche, sans sucre.' }, { id: 'mat', name: 'Noir mat', price: 200, a: '#101113', mat: 1, note: 'Discret. Enfin, presque.' },
  { id: 'bicolore', name: 'Bleu et crème', price: 250, a: '#efe3c6', b: '#1d5f9e', k: 1, note: 'Le style des années 60.' }, { id: 'bandes', name: 'Bandes de course', price: 300, a: '#1746a0', b: '#f4f2ea', k: 2, note: 'Plus rapide. Dans ta tête.' }, { id: 'damier', name: 'Damier', price: 350, a: '#f2efe6', b: '#121214', k: 3, note: 'Drapeau d’arrivée intégré.' },
  { id: 'couchant', name: 'Couchant', price: 500, a: '#ff9a3c', b: '#7a1f7e', k: 4, note: 'Le détroit, un soir d’août.' }, { id: 'maroc', name: 'Rouge et vert', price: 600, a: '#c1272d', b: '#0b6b3a', k: 5, note: 'Dima Maghrib.' }, { id: 'zellige', name: 'Zellige', price: 900, a: '#1c6f8c', b: '#f3ead2', k: 6, note: 'Des milliers de carreaux, posés à la main.' },
  { id: 'etoiles', name: 'Nuit étoilée', price: 1200, a: '#0d1540', b: '#ffe9a8', k: 7, note: 'Pour rouler sous la lune.' }, { id: 'or', name: 'Or massif', price: 2500, a: '#e8b23a', metal: 1, note: 'Lourd à porter, facile à remarquer.' },
];
export const TENUES = [
  { id: 'bleu', name: 'Sweat bleu', price: 0, a: null, note: 'Celui de tous les jours.' }, { id: 'orange', name: 'Livreur orange', price: 80, a: '#f07a1c', b: '#f3e9d8', note: 'On te voit de loin.' }, { id: 'noir', name: 'Tout noir', price: 150, a: '#17181b', b: '#2c2e33', j: '#141519', note: 'La nuit, tu disparais.' }, { id: 'menthe', name: 'Menthe et blanc', price: 200, a: '#3fae84', b: '#f2f5f0', j: '#c9bfa6', note: 'Frais même en plein chergui.' },
  { id: 'marin', name: 'Marinière', price: 300, a: '#17305e', b: '#f4f1e6', m: 'raies', j: '#27406b', note: 'Pour les vrais du port.' }, { id: 'supporter', name: 'Maillot du supporter', price: 450, a: '#0b6b3a', b: '#c1272d', m: 'etoile', j: '#101114', note: 'Le numéro 12, c’est toi.' }, { id: 'coucher', name: 'Violet du soir', price: 500, a: '#5a2a86', b: '#ff9a4a', j: '#2a1d3d', note: 'Assorti au ciel.' }, { id: 'dore', name: 'Veste dorée', price: 1500, a: '#d9a520', b: '#1a1510', j: '#1a1510', note: 'Pour livrer comme une star.' },
];
export const CASQUES = [
  { id: 'creme', name: 'Crème', price: 0, a: '#f3efe2', note: 'Le classique.' }, { id: 'rouge', name: 'Piment', price: 80, a: '#d32a1c', note: 'Ça chauffe là-dedans.' }, { id: 'noir', name: 'Noir brillant', price: 120, a: '#0e0f12', v: '#d98a2a', note: 'Avec une visière ambrée.' }, { id: 'damier', name: 'Damier', price: 250, a: '#f2efe6', b: '#121214', k: 3, note: 'Va avec tout. Ou avec rien.' },
  { id: 'maroc', name: 'Étoile', price: 350, a: '#c1272d', b: '#0b6b3a', k: 5, note: 'L’étoile sur le côté, la fierté partout.' }, { id: 'zellige', name: 'Zellige', price: 600, a: '#1c6f8c', b: '#f3ead2', k: 6, note: 'Une fontaine de Fès sur la tête.' }, { id: 'crete', name: 'La Crête', price: 800, a: '#17181b', x: 'crete', note: 'Crête orange garantie anti-mouettes.' }, { id: 'chat', name: 'Chat de Tanger', price: 1000, a: '#b5672a', b: '#e9c79a', k: 1, x: 'chat', note: 'Les chats te laissent passer. Enfin, on espère.' },
  { id: 'or', name: 'Or', price: 1800, a: '#e8b23a', metal: 1, note: 'Visière noire, coque dorée.' }, { id: 'roi', name: 'La Couronne', price: 3000, a: '#5a1020', x: 'couronne', note: 'Réservé aux légendes de la corniche.' },
];
export const RAYONS = [['moto', 'Motos', MOTOS], ['peinture', 'Peintures', PEINTURES], ['tenue', 'Tenues', TENUES], ['casque', 'Casques', CASQUES]];

// ---------- peinture a motif, calculee dans la matiere
const GL = `
{ vec3 q=vPo*uSc; vec3 an=abs(vNo); vec2 p=an.x>an.y&&an.x>an.z?q.zy:an.y>an.z?q.xz:q.xy; vec3 A=diffuseColor.rgb,B=uB; float m=0.;
  if(uK>.5&&uK<1.5) m=smoothstep(uH-.006*uSc,uH+.006*uSc,vPo.y);
  else if(uK<2.5&&uK>1.5){ float x=abs(vPo.x)*uSc; m=max(smoothstep(.012,.016,x)*(1.-smoothstep(.040,.044,x)),0.); m=max(m,step(.72,an.x)*(1.-smoothstep(.010,.014,abs(fract((q.y+q.z*.45)*3.)-.5)*.33-.02))); }
  else if(uK<3.5&&uK>2.5){ vec2 c=floor(p*13.); m=mod(c.x+c.y,2.); }
  else if(uK<4.5&&uK>3.5){ m=smoothstep(uH-.24,uH+.26,vPo.y+vPo.z*.18); B=mix(B,vec3(.85,.10,.16),4.*m*(1.-m)*.7); }
  else if(uK<5.5&&uK>4.5){ vec2 c=(an.x>.45?vec2(vPo.z*sign(vNo.x),vPo.y)-uE.xy:vec2(9.))/uE.z; float r=length(c), d=9.; for(int k=0;k<5;k++){ float a=1.5708+float(k)*2.51327, b=a+2.51327; vec2 u=vec2(cos(a),sin(a)), v=vec2(cos(b),sin(b)); vec2 e=v-u; float t=clamp(dot(c-u,e)/dot(e,e),0.,1.); d=min(d,length(c-u-e*t)); } m=1.-smoothstep(.09,.13,d); }
  else if(uK<6.5&&uK>5.5){ vec2 g=p*9.; vec2 c=fract(g)-.5, i=floor(g); vec2 a=abs(c); float s1=max(a.x,a.y), s2=(a.x+a.y)*.7071; float et=min(s1,s2); float e8=step(et,.30); vec3 col=mix(A,B,step(.5,fract((i.x+i.y)*.5))); vec3 ce=mix(vec3(.80,.50,.08),vec3(.04,.24,.16),step(.5,fract(i.x*.5))); vec3 r=mix(B,A,e8); r=mix(r,ce,step(et,.17)); float jo=smoothstep(.012,.022,abs(et-.30))*smoothstep(.010,.018,abs(et-.17))*smoothstep(.0,.02,.5-s1); r=mix(vec3(.86,.83,.76),r,jo); diffuseColor.rgb=r; m=0.; A=r; }
  else if(uK>6.5){ vec2 g=p*16.; vec2 i=floor(g); vec3 h=fract(sin(vec3(dot(i,vec2(12.98,78.2)),dot(i,vec2(39.3,11.1)),dot(i,vec2(73.1,52.2))))*43758.5); vec2 c=fract(g)-.2-.6*h.xy; float d=length(c); m=step(.45,h.z)*(1.-smoothstep(.05,.05+.10*h.z,d)); totalEmissiveRadiance+=B*m*.8; }
  diffuseColor.rgb=mix(A,B,m); }`;
export function peindre(m, it, base, casque, glb) {
  const k = it.k || 0; m.color.set(it.a || base); m.metalness = it.metal ? 0.95 : 0.12; m.roughness = it.mat ? 0.78 : it.metal ? 0.22 : 0.36; m.clearcoat = it.mat ? 0 : 1; if (casque) m.userData.k = 'casque' + (k ? 1 : 0); if (!k) return m;
  const u = { uK: { value: k }, uB: { value: new THREE.Color(it.b) }, uSc: { value: casque ? 1.5 : 1 }, uH: { value: casque ? 1.60 : 0.60 }, uE: { value: casque ? new THREE.Vector3(casque.z, casque.y, 0.075) : new THREE.Vector3(...(EMB[glb] || EMB.scooter)) } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo; varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo=position; vNo=objectNormal;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPo; varying vec3 vNo; uniform float uK,uSc,uH; uniform vec3 uB,uE;').replace('#include <color_fragment>', '#include <color_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + GL); }; m.customProgramCacheKey = () => 'peinture'; return m;
}
const EMB = { scooter: [0.45, 0.57, 0.085], mobylette: [0.20, 0.60, 0.06], trail: [-0.27, 0.74, 0.06], cafe: [-0.26, 0.86, 0.055] };

// ---------- tenue : on recolore la texture du livreur, zone par zone
const cacheT = {};
export function tenue(it) {
  if (!it.a) return A.tex.rider; if (cacheT[it.id]) return cacheT[it.id]; const im = A.tex.rider.image, W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const I = x.getImageData(0, 0, W, H), d = I.data, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = rgb(it.a), b = rgb(it.b), j = it.j && rgb(it.j), k = W / 1536;
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const i = (y * W + X) * 4, r = d[i], g = d[i + 1], l = d[i + 2], px = X / k, py = y / k; let t = null, f = 0;
    if (l > 55 && l > r * 1.7 && l > g * 1.22 && px < 1024) { t = a; f = l / 152; } else if (px > 330 && px < 690 && py < 830 && r > 95 && Math.abs(r - l) < 40) { t = b; f = (r + g + l) / 3 / 196; if (it.m === 'raies' && Math.floor(py / 26) % 2) t = a; } else if (j && py < 470 && (px < 310 || (px > 715 && px < 1020)) && r < 175) { t = j; f = 0.45 + (r + g + l) / 3 / 75; }
    if (t) for (let q = 0; q < 3; q++) d[i + q] = Math.min(255, t[q] * f); }
  x.putImageData(I, 0, 0);
  if (it.m === 'etoile') { x.strokeStyle = '#0b6b3a'; x.lineWidth = 9 * k; for (const [u, v] of [[512, 205], [600, 960]]) { x.beginPath(); for (let q = 0; q < 5; q++) { const e = Math.PI / 2 + q * 4 * Math.PI / 5; x[q ? 'lineTo' : 'moveTo']((u + 58 * Math.cos(e)) * k, (v + 58 * Math.sin(e)) * k); } x.closePath(); if (v < 500) x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return cacheT[it.id] = t;
}

// ---------- casque : reperes de la tete pour chaque posture, et accessoires
let TETE = null;
function reperes() {
  if (TETE) return TETE; const v = A.vat.helmet, d = v.P.image.data, n = v.P.image.width, nf = v.P.image.height, P = (f, i) => new THREE.Vector3(d[(f * n + i) * 4], d[(f * n + i) * 4 + 1], d[(f * n + i) * 4 + 2]); const bb = new THREE.Box3(); for (let i = 0; i < n; i++) bb.expandByPoint(P(0, i)); const c = bb.getCenter(new THREE.Vector3()), far = q => { let m = -1, k = 0; for (let i = 0; i < n; i++) { const s = q(P(0, i)); if (s > m) { m = s; k = i; } } return k; }; const a = far(p => p.x - c.x + 1), b = far(p => c.x - p.x + 1), t = far(p => p.y);
  const base = f => { const A_ = P(f, a), B_ = P(f, b), T = P(f, t), X = A_.clone().sub(B_).normalize(), o = A_.clone().add(B_).multiplyScalar(0.5), Z = X.clone().cross(T.clone().sub(o)).normalize(), Y = Z.clone().cross(X); return [new THREE.Matrix4().makeBasis(X, Y, Z), o]; }; const [M0, o0] = base(0), I0 = M0.clone().invert(); TETE = { c, h: bb.max.y - bb.min.y, top: bb.max.y, f: [] };
  for (let f = 0; f < nf; f++) { const [M, o] = base(f), R = M.clone().multiply(I0), q = new THREE.Quaternion().setFromRotationMatrix(R); TETE.f.push({ q, p: o.clone().sub(o0.clone().applyQuaternion(q)) }); } return TETE;
}
export const tete = () => reperes();
export function accessoire(it) {
  if (!it.x) return null; const T = reperes(), g = new THREE.Group(), pivot = new THREE.Group(); g.add(pivot); const phys = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 1, side: THREE.DoubleSide, ...o }), put = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; pivot.add(o); return o; }, rx = 0.128, ry = T.h * 0.5, rz = 0.158; pivot.position.copy(T.c);
  if (it.x === 'crete') for (let k = 0; k < 13; k++) { const a = -0.95 + k * 0.19, h = 0.075 + 0.035 * Math.sin(k / 12 * Math.PI), o = put(new THREE.ConeGeometry(0.030, h, 4), phys(new THREE.Color().setHSL(0.03 + 0.07 * (k / 12), 1, 0.5))); o.scale.x = 0.45; o.position.set(0, Math.cos(a) * (ry + h * 0.36), Math.sin(a) * (rz + h * 0.36)); o.rotation.x = a; }
  if (it.x === 'chat') for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(-0.045, 0); f.quadraticCurveTo(-0.034, 0.05, 0, 0.078); f.quadraticCurveTo(0.034, 0.05, 0.045, 0); f.closePath(); const o = put(new THREE.ExtrudeGeometry(f, { depth: 0.016, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 }), phys(it.a)); o.position.set(s * 0.070, ry * 0.80, -0.008); o.rotation.z = -s * 0.36; const i = put(new THREE.ShapeGeometry(f), phys('#f0a89a', { clearcoat: 0, roughness: 0.8 })); i.scale.setScalar(0.62); i.position.copy(o.position); i.position.z -= 0.0155 - 0.006; i.position.y += 0.012; i.rotation.copy(o.rotation); }
  if (it.x === 'couronne') { const m = phys('#f0bd3e', { metalness: 1, roughness: 0.18 }), n = 60, p = [], ix = []; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, u = (k / n * 7) % 1, h = 0.045 + 0.050 * (1 - Math.abs(u * 2 - 1)); for (const [r, y] of [[1, 0], [1.09, h]]) p.push(Math.cos(a) * 0.098 * r, y, Math.sin(a) * 0.118 * r); if (k) { const b = k * 2; ix.push(b - 2, b, b - 1, b, b + 1, b - 1); } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setIndex(ix); ge.computeVertexNormals(); const o = put(ge, m); o.position.y = ry * 0.68; const b = put(new THREE.TorusGeometry(0.108, 0.009, 8, 40), m); b.rotation.x = Math.PI / 2; b.scale.set(0.93, 1.12, 1); b.position.y = ry * 0.69; for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 7 * Math.PI * 2, j = put(new THREE.SphereGeometry(0.012, 10, 8), phys(k % 2 ? '#c1272d' : '#0b8a4a', { emissive: k % 2 ? '#5a0a0a' : '#04401f' })); j.position.set(Math.cos(a) * 0.108, ry * 0.68 + 0.098, Math.sin(a) * 0.130); } }
  g.pose = (f, k) => { const a = T.f[0], b = T.f[f]; g.quaternion.slerpQuaternions(a.q, b.q, k); g.position.lerpVectors(a.p, b.p, k); }; g.pose(0, 0); return g;
}
