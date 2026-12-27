// Tanger Express — regles du jeu, conduite, camera, interface
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { load, A, uni, vatMesh } from './assets.js';
import { ScenePass, GradePass } from './post.js';
import { createWorld, wx, shore, height, surface, angle, setInst, S_MIN, S_MAX, STANDS, CUBES, U, pick, Geo, rgb, litMat } from './world.js';
import { makeScooter, makeTraffic, makePeople, makeCats, makeGulls, makeCamels, lights, Particles } from './actors.js';
import * as snd from './audio.js';
import { MOTOS, RAYONS } from './boutique.js';
import * as net from './classement.js';
import { SOUVENIRS, makeSouvenirs } from './souvenirs.js';
import { GENS, CHAP1, EPILOGUE, SUITE, portrait } from './histoire.js';
import { loadVille, dorer } from './ville.js';
import { AMB, DEFIS, makeAmbiances, makeRival } from './ambiances.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '\u202f');

// --- sauvegarde locale
const KEY = 'tanger-express-1', save = { dh: 0, best: [], own: ['petit'], sel: 'petit', mute: false, seen: false, amb: 'soir', defis: [], eq: { peinture: 'origine', tenue: 'bleu', casque: 'creme' }, col: [], pseudo: '', cle: '', hist: {}, sou: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* navigation privee */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* idem */ } };

// --- rendu
const low = touch, canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: low, powerPreference: 'high-performance' });
renderer.toneMapping = low ? THREE.ACESFilmicToneMapping : THREE.AgXToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio || 1, low ? 1.4 : 1.75);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.3, 6000);
await loadVille(); await load(k => { document.getElementById('bar').style.width = `${Math.round(k * 100)}%`; }, low);
document.getElementById('loadTxt').textContent = 'On installe la corniche…'; await new Promise(r => setTimeout(r, 30));
await document.fonts?.load('40px Bungee').catch(() => {});
const world = createWorld(scene, low), traffic = makeTraffic(scene, low), people = makePeople(scene, low), cats = makeCats(scene), camels = makeCamels(scene, world.solids), gulls = makeGulls(scene), fx = new Particles(scene, world.glowTex);
let composer = null, bloom = null, sp = null, grade = null;
if (!low) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })); sp = new ScenePass(scene, cam, uni); composer.addPass(sp); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.7, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass()); grade = new GradePass(uni); composer.addPass(grade); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer?.setPixelRatio(ratio); composer?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.mat.uniforms.h.value = h * ratio * 0.9; }
addEventListener('resize', resize); resize();

// --- scooter
let scoot = null, spec = MOTOS[0]; const art = (r, id) => { const L = RAYONS.find(q => q[0] === r)[2]; return L.find(q => q.id === id) || L[0]; }, porte = () => ({ moto: save.sel, ...save.eq });
function habiller(v = porte()) { const L = {}; for (const [r] of RAYONS) L[r] = art(r, v[r]); spec = L.moto; if (scoot) { scene.remove(scoot.group); scoot.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } }); } scoot = makeScooter(L); dorer(scoot.group); scene.add(scoot.group); }
habiller();
const beam = new THREE.Mesh(new THREE.PlaneGeometry(7, 15), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), I = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const v = (128 - j) / 128, w = 0.10 + v * 0.36, u = (i / 63 - 0.5) / w, a = Math.exp(-u * u * 2.6) * Math.pow(1 - v, 1.3) * Math.min(1, v * 9) * Math.max(0, 1 - Math.pow(Math.abs(i / 31.5 - 1), 6)); I.data.set([255, 236, 190, a * 255], (j * 64 + i) * 4); } x.putImageData(I, 0, 0); return new THREE.CanvasTexture(c); })(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); beam.geometry.rotateX(-Math.PI / 2); beam.renderOrder = 3; scene.add(beam);

// --- oranges et theieres turbo
const pickups = [];
{ const o = new Geo(); o.sphere(0, 0, 0, 0.36, rgb('#f5851a'), 0.25, 0.94, 14); o.cone(0, 0.32, 0, 0.09, 0.02, 0.015, rgb('#6b5a2a'), 0, 8); for (const [a, w] of [[0.3, 1], [2.6, 0.8]]) { const c = Math.cos(a), q = Math.sin(a), l = rgb('#3f7d2c'), b = [0, 0.36, 0], m1 = [c * 0.16 - q * 0.08, 0.44, q * 0.16 + c * 0.08], m2 = [c * 0.16 + q * 0.08, 0.44, q * 0.16 - c * 0.08], e = [c * 0.36 * w, 0.38, q * 0.36 * w]; o.tri(b, m1, e, l, 0.1); o.tri(b, e, m2, l, 0.1); o.tri(b, e, m1, l, 0.1); o.tri(b, m2, e, l, 0.1); }
  const t = new Geo(), sv = rgb('#dfe5e8'), pr = [[-0.4, 0.2], [-0.36, 0.24], [-0.28, 0.33], [-0.12, 0.40], [0.02, 0.38], [0.14, 0.28], [0.22, 0.17], [0.30, 0.16], [0.34, 0.20], [0.40, 0.17], [0.50, 0.09], [0.58, 0.04], [0.62, 0.05], [0.68, 0.01]]; for (let k = 1; k < pr.length; k++) t.cone(0, pr[k - 1][0], 0, pr[k][0] - pr[k - 1][0], pr[k - 1][1], pr[k][1], sv, 0.12, 20); for (let k = 0; k < 7; k++) { const q = k / 6; t.sphere(0.34 + q * 0.32 + Math.sin(q * 3) * 0.05, -0.12 + q * 0.50, 0, 0.075 - q * 0.035, sv, 0.12, 1.3, 7); } for (let k = 0; k <= 12; k++) { const a = -1.2 + k * 0.2; t.sphere(-0.34 - Math.cos(a) * 0.24, 0.02 + Math.sin(a) * 0.26, 0, 0.035, sv, 0.12, 1.4, 6); }
  const Lo = [], Lt = []; for (let s = -360; s < 700; s += 46) { const r0 = pick([-150, -143, -133, -100, -75, -50, -30, -12, -180, -188]), am = pick([0, 0, 4, 7]); for (let k = 0; k < 6; k++) Lo.push([r0 + Math.sin(k * 0.9) * am, s + k * 4.2, 0.95]); }
  for (const R of world.ramps) { const fxx = -Math.sin(R.ry), fz = -Math.cos(R.ry); for (let k = 0; k < 5; k++) { const d = 9 + k * 3.2, x = R.x + fxx * d, z = R.z + fz * d; Lo.push([x - shore(-z), -z, 3.8 + Math.sin(k / 4 * 3.14) * 1.6]); } }
  for (let s = -345, i = 0; s < 720; s += 88, i++) Lt.push([[-142, -65, -180, -28, -134][i % 5], s, 1]);
  for (const [L, g, kind] of [[Lo, o, 'orange'], [Lt, t, 'the']]) { const m = new THREE.InstancedMesh(g.build(), kind === 'the' ? litMat({ metal: 0.9, rough: 0.2 }) : litMat({ rough: 0.5 }), L.length); m.frustumCulled = false; scene.add(m); L.forEach(([r, s, h], i) => pickups.push({ kind, m, i, x: wx(r, s), z: -s, y: height(r) + h, off: 0 })); } }

// --- balises, fleche, client
const beaconTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.85)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c); })();
const beacon = new THREE.Group(), bm = new THREE.MeshBasicMaterial({ map: beaconTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); { const a = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 46, 28, 1, true), bm); a.position.y = 23; const r = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.16, 6, 40), new THREE.MeshBasicMaterial({ fog: false })); r.rotation.x = Math.PI / 2; r.position.y = 0.3; beacon.add(a, r); beacon.ring = r; scene.add(beacon); beacon.visible = false; beacon.renderOrder = 4; }
const arrow = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: '#ffcf33', depthTest: false, transparent: true, fog: false }), h = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.75, 4), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.6), m); h.rotation.x = -Math.PI / 2; h.scale.set(1, 1, 0.35); h.position.z = -0.55; b.position.z = 0.05; arrow.add(h, b); arrow.mat = m; h.renderOrder = b.renderOrder = 20; scene.add(arrow); arrow.visible = false; }
const client = { visible: false, k: 0, position: new THREE.Vector3(), rotation: { y: 0 } };
const spot = new THREE.SpotLight('#ffeccb', 0, 60, 0.62, 0.7, 1.3); scene.add(spot, spot.target);
const foodSprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, fog: false })); foodSprite.scale.set(1.9, 1.9, 1); foodSprite.renderOrder = 21; scene.add(foodSprite); foodSprite.visible = false;

// --- plats : dessines une fois, utilises dans l'interface et dans le monde
const FOODS = [
  { id: 'the', name: 'Thé à la menthe' }, { id: 'msemen', name: 'Msemen au miel' }, { id: 'sardines', name: 'Sardines grillées' },
  { id: 'tajine', name: 'Tajine brûlant' }, { id: 'jus', name: 'Jus d’orange' }, { id: 'harira', name: 'Harira de Lalla' }, { id: 'gateau', name: 'Gâteau de mariage' }, { id: 'chebakia', name: 'Chebakia au miel' },
];
function drawFood(x, id, S) {
  x.save(); x.scale(S / 100, S / 100); x.lineJoin = x.lineCap = 'round'; const F = (c, f) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); }, L = (c, w, f) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); f(); x.stroke(); }, el = (a, b, c, d, r = 0) => x.ellipse(a, b, c, d, r, 0, 7);
  F('#fff6e0', () => x.arc(50, 50, 47, 0, 7)); L('#e23b24', 5, () => x.arc(50, 50, 46, 0, 7));
  if (id === 'the') { F('#c98a1c', () => { x.moveTo(33, 38); x.lineTo(67, 38); x.lineTo(61, 80); x.lineTo(39, 80); }); L('#1fa3a0', 3, () => { x.moveTo(31, 26); x.lineTo(38, 81); x.lineTo(62, 81); x.lineTo(69, 26); }); L('#e2b23a', 4, () => { x.moveTo(35, 56); x.lineTo(65, 56); }); for (const [a, b, r] of [[44, 28, -0.7], [56, 26, 0.6], [50, 20, 0]]) F('#3c9a3a', () => el(a, b, 5, 11, r)); }
  if (id === 'msemen') { x.save(); x.translate(50, 52); x.rotate(0.2); F('#b9762c', () => x.roundRect(-28, -25, 56, 54, 7)); F('#eebb62', () => x.roundRect(-28, -29, 56, 54, 7)); L('#c98436', 3, () => { x.moveTo(-28, -8); x.lineTo(28, -10); x.moveTo(-8, -29); x.lineTo(-10, 25); }); for (const [a, b] of [[8, 6], [16, -18], [-18, 10], [14, 16]]) F('#c07a2e', () => el(a, b, 5, 4)); F('#ffcf33', () => { el(4, -4, 14, 8); el(14, 8, 5, 10); }); x.restore(); }
  if (id === 'sardines') { for (const [y, c] of [[34, '#6f93a8'], [52, '#5b8197'], [70, '#6f93a8']]) { F(c, () => { x.moveTo(22, y); x.quadraticCurveTo(46, y - 14, 70, y); x.lineTo(82, y - 9); x.lineTo(80, y + 9); x.lineTo(70, y); x.quadraticCurveTo(46, y + 14, 22, y); }); L('#33505f', 2.4, () => { for (const q of [42, 50, 58]) { x.moveTo(q, y - 5); x.lineTo(q - 4, y + 5); } }); F('#16242c', () => el(31, y - 1, 2.2, 2.2)); } F('#ffd84a', () => { x.moveTo(62, 84); x.arc(62, 78, 12, 0.4, 3.5); }); }
  if (id === 'tajine') { F('#a84a22', () => { x.moveTo(16, 64); x.lineTo(84, 64); x.quadraticCurveTo(76, 82, 62, 82); x.lineTo(38, 82); x.quadraticCurveTo(24, 82, 16, 64); }); F('#d56a34', () => { x.moveTo(22, 62); x.quadraticCurveTo(42, 50, 46, 24); x.lineTo(54, 24); x.quadraticCurveTo(58, 50, 78, 62); }); F('#a84a22', () => el(50, 21, 7, 6)); L('#ffe0a0', 3, () => { x.moveTo(31, 56); for (let k = 0; k < 7; k++) x.lineTo(34 + k * 6, k % 2 ? 56 : 48); }); }
  if (id === 'jus') { F('#ff9a1f', () => { x.moveTo(32, 36); x.lineTo(68, 36); x.lineTo(63, 82); x.lineTo(37, 82); }); L('#c9dfe6', 3, () => { x.moveTo(30, 28); x.lineTo(36, 83); x.lineTo(64, 83); x.lineTo(70, 28); }); L('#e23b24', 4, () => { x.moveTo(50, 70); x.lineTo(60, 16); }); F('#ffb545', () => el(69, 32, 13, 13)); F('#fff0c8', () => el(69, 32, 9, 9)); L('#ffb545', 2, () => { for (let k = 0; k < 3; k++) { const a = k * 1.05; x.moveTo(69 - 9 * Math.cos(a), 32 - 9 * Math.sin(a)); x.lineTo(69 + 9 * Math.cos(a), 32 + 9 * Math.sin(a)); } }); }
  if (id === 'gateau') { for (const [y, q, k] of [[74, 34, 20], [55, 25, 18], [37, 16, 17]]) { F('#f6dfe2', () => x.roundRect(50 - q, y - k + 6, q * 2, k, 4)); F('#fffaf2', () => { x.roundRect(50 - q, y - k + 4, q * 2, 7, 3); }); for (let k2 = 0; k2 < q / 4; k2++) F('#e23b24', () => el(50 - q + 5 + k2 * 8, y - 2, 2, 2)); } F('#e23b24', () => { x.moveTo(50, 24); x.bezierCurveTo(40, 14, 46, 8, 50, 14); x.bezierCurveTo(54, 8, 60, 14, 50, 24); }); }
  if (id === 'chebakia') { F('#d8dde0', () => el(50, 72, 36, 9)); for (const [a, b] of [[34, 60], [64, 60], [49, 42]]) for (let k = 0; k < 5; k++) L(k % 2 ? '#d9822b' : '#b8601a', 5, () => el(a, b, 13, 5, k * 0.63)); for (const [a, b] of [[32, 56], [66, 62], [48, 38], [54, 46]]) F('#fff0c8', () => el(a, b, 1.6, 2.4)); }
  if (id === 'harira') { F('#c0492a', () => el(50, 48, 32, 11)); F('#2f6db5', () => { x.moveTo(17, 49); x.quadraticCurveTo(22, 82, 50, 82); x.quadraticCurveTo(78, 82, 83, 49); x.quadraticCurveTo(50, 66, 17, 49); }); L('#fff6e0', 3, () => { x.moveTo(24, 64); x.quadraticCurveTo(50, 78, 76, 64); }); for (const [a, b] of [[38, 46], [54, 50], [64, 45]]) F('#ffd58a', () => el(a, b, 4, 3)); L('#b8a08a', 3, () => { for (const q of [40, 52, 64]) { x.moveTo(q, 32); x.quadraticCurveTo(q - 6, 25, q, 18); } }); }
  x.restore();
}
for (const f of FOODS) { const c = document.createElement('canvas'); c.width = c.height = 192; drawFood(c.getContext('2d'), f.id, 192); f.canvas = c; f.tex = new THREE.CanvasTexture(c); f.tex.colorSpace = THREE.SRGBColorSpace; }

const PLACES = [
  { r: -147, s: -300, n: 'Jardins de la corniche' }, { r: -30, s: -270, n: 'Parasols du sud' }, { r: -200.5, s: -235, n: 'Hôtel Al Bahr' }, { r: -60, s: -150, n: 'Terrain de foot' }, { r: -200.5, s: -90, n: 'Café du Détroit' },
  { r: -147, s: -28, n: 'Premier cube de verre' }, { r: -25, s: 60, n: 'Parasols de la baie' }, { r: -200.5, s: 75, n: 'Pâtisserie Yasmine' }, { r: -100, s: 104, n: 'Lettres TANGER' }, { r: -147, s: 215, n: 'Troisième cube' },
  { r: -28, s: 190, n: 'Bord de l’eau' }, { r: -200.5, s: 255, n: 'Glaces Nour' }, { r: -55, s: 330, n: 'Milieu de la plage' }, { r: -147, s: 345, n: 'Quatrième cube' }, { r: -200.5, s: 410, n: 'Resto Le Cap' },
  { r: -26, s: 480, n: 'Parasols du port' }, { r: -147, s: 465, n: 'Dernier cube' }, { r: -200.5, s: 560, n: 'Épicerie Ba Hmed' }, { r: -30, s: 620, n: 'Plage du port' }, { r: -140, s: 690, n: 'Porte de la médina' },
];
const SAY = {
  wait: ['Zerbaaan ! J’ai trop faim !', 'Allez khouya, ça refroidit !', 'Je t’attends depuis Ramadan !', 'Zid, zid, zid !', 'Ma belle-mère arrive, vite !'],
  good: ['Tbarkallah 3lik !', 'Chokran khouya, c’est encore chaud !', 'Meilleur livreur de Tanger !', 'Bsahti ! Garde la monnaie.', 'Déjà ? Tu as volé ou quoi ?'],
  late: ['C’est froid… mais bon, merci.', 'J’ai eu le temps de vieillir.', 'La prochaine fois, prends un âne.'],
  lost: ['Safi, je vais manger ailleurs !', 'Trop tard, j’ai fait des œufs !', 'Laisse tomber, khouya…'],
  scare: ['Aji, doucement !', 'Wili wili !', 'Mais t’es fou, toi !', 'Hchouma !', 'Hé, la corniche n’est pas à toi !'],
  spill: ['Tout est par terre ! Retourne en chercher.', 'Les mouettes te disent merci.'],
  taxi: ['Le taxi m’a déjà tout livré, khouya.', 'Trop tard, le taxi est passé !'], gateau: ['Le gâteau ! La mariée pleure…', 'Trois étages… et plus un seul debout.'], mariage: ['Il est parfait ! Tu es invité au mariage !', 'Youyouyou ! Tbarkallah !'], gagne: ['Tu as battu le taxi ? Respect !'], moitie: ['Merci ! L’autre moitié est pour mon cousin.', 'Et maintenant, chez ma tante !'],
  ftour: ['Juste à temps pour le ftour, merci !', 'Allah ykhlef ! La harira est encore chaude.'], match: ['Vite, entre, c’est la mi-temps !', 'Tu as vu ce but ?'],
};
const RANKS = [[0, 'Stagiaire du msemen'], [2500, 'Livreur de quartier'], [6000, 'Pilote du boulevard'], [11000, 'Flèche de la corniche'], [18000, 'Prince du Détroit'], [28000, 'Légende de Tanger']];

// --- etat
const P = { x: 0, y: 0, z: 0, h: 0, v: 0, vx: 0, vz: 0, vy: 0, air: false, airT: 0, lean: 0, dx: 0, dz: -1, s: 0, r: 0, inv: 0, turbo: 0, wob: 0, wh: 0, whV: 0, whT: 0, whP: 0, whL: false, bo: 9, boK: 0, tx: 0 };
const G = { mode: 'menu', t: 0, time: 0, clock: 75, score: 0, dh: 0, mult: 1, chain: 0, chainT: 0, done: 0, gauge: 0.4, order: null, food: 0, drift: 0, driftP: 0, orangeK: 0, orangeT: 0, near: 0, bestAir: 0, night: 0.62, count: 0, stats: {} };
let amb = null, rival = null, ordreSp = []; const SPS = { gateau: ['Gâteau de mariage : un seul choc et c’est perdu. Payé triple !', 7.5], taxi: ['Course ! Arrive avant le taxi jaune.', 0], double: ['Commande double : deux clients, un seul trajet.', 0], jus: ['Jus pressé : ramasse 6 oranges en route pour doubler le pourboire.', 0] };
const keys = {}, tin = { steer: 0, drift: false, turbo: false, brake: false, lever: false }; let shake = 0, camH = 0, slow = 1;

const lvl = () => Math.min(12, G.done), nightAt = t => 0.60 + 0.26 * clamp(t / 140, 0, 1);
function place(o, r, s, h = 0) { o.x = wx(r, s); o.z = -s; o.r = r; o.s = s; if (h !== null) o.h = angle(s) + h; }
function resetProps() { for (const p of world.props) if (p.hit) { p.hit = false; Object.assign(p, { x: p.x0, y: p.y0, z: p.z0, ry: p.ry0 }); setInst(p.mesh, p.i, p.x, p.y, p.z, p.ry); p.mesh.instanceMatrix.needsUpdate = true; } moving.length = 0; }
const moving = [];

function start(mission) {
  const M = G.mission = mission?.et ? mission : null; G.et = -1; snd.init(); snd.suspend(false); snd.startMusic(); lot = null; if (!M) net.demarrer(); envoi = null; if (G.shop) { G.shop = false; habiller(); } snd.setHeat(0); resetProps();
  Object.assign(P, { v: 0, vx: 0, vz: 0, vy: 0, air: false, inv: 0, turbo: 0, wob: 0, lean: 0, wh: 0, whV: 0, whT: 0, whP: 0, whL: false, bo: 9, tx: 0 }); place(P, ...(M ? M.dep : [-143, 12])); P.y = height(P.r); camH = P.h; shake = 0;
  Object.assign(G, { mode: 'count', count: 3.2, time: 0, clock: M ? M.limite : 75, score: 0, dh: 0, mult: 1, chain: 0, chainT: 0, done: 0, gauge: 0.4, order: null, drift: 0, orangeK: 0, near: 0, but: 0, retour: 0, sp: null, stats: { near: 0, orange: 0, crash: 0, air: 0, drift: 0, lost: 0, gateau: 0, taxi: 0, double: 0, jus: 0, ftour: 0, roue: 0 }, sou0: save.sou.length }); amb.set(M ? 'soir' : save.amb); rival.stop(); ordreSp = ['gateau', 'taxi', 'jus', 'double'].sort(() => Math.random() - 0.5); G.reussis = [];
  for (const p of pickups) p.off = 0; if (!M) newStand(STANDS[3]); show(null); $('hud').hidden = false; $('pad').hidden = !touch; if (M) etape(); else tip(touch ? 'Glisse à gauche pour tourner. Garde Lever appuyé pour rouler sur une roue.' : 'Flèches ou ZQSD pour rouler, Espace pour déraper, Maj pour le turbo, E pour lever la roue.', 7); hudAll();
}
function setTarget(kind, r, s) { G.target = { kind, r, s, x: wx(r, s), z: -s }; beacon.visible = arrow.visible = true; beacon.position.set(G.target.x, height(r), G.target.z); const c = kind !== 'client' ? '#ffcf33' : '#ff6a4d'; bm.color.set(c); beacon.ring.material.color.set(c); arrow.mat.color.set(c); }
function newStand(st) { if (!st) { const c = STANDS.map(q => [Math.abs(q.s - P.s), q]).filter(q => q[0] > 45).sort((a, b) => a[0] - b[0]); st = c[Math.random() < 0.65 ? 0 : 1][1]; } G.stand = st; G.food = [3, 1, 0, 2, 5, 4, Math.floor(Math.random() * 6)][STANDS.indexOf(st)]; rival.stop(); G.sp = null; if (G.done > 0 && G.done % 2 === 1) { if (!ordreSp.length) ordreSp = ['gateau', 'taxi', 'jus', 'double'].sort(() => Math.random() - 0.5); G.sp = ordreSp.shift(); } if (amb.id === 'ramadan') G.food = Math.random() < 0.5 ? 5 : 7; if (G.sp === 'gateau') G.food = 6; if (G.sp === 'jus') G.food = 4; if (G.sp && G.mode === 'play') { tip(SPS[G.sp][0], 6); snd.play.go(); } G.order = null; setTarget('stand', st.r - 5.5, st.s); client.visible = false; orderCard(); }
function takeOrder() {
  if (G.mission) { prisM(); return; }
  const st = G.stand, max = (G.sp === 'taxi' ? 400 : 260) + lvl() * 22, c = PLACES.filter(p => { const d = Math.hypot(p.s - st.s, p.r - st.r); return d > (G.sp === 'taxi' ? 190 : 110) && d < max && !(G.sp === 'taxi' && p.r > -120); }), p = pick2(c.length ? c : PLACES), d = Math.hypot(wx(p.r, p.s) - P.x, p.s - P.s), t = d / 15.5 + 8 - lvl() * 0.28;
  G.order = { p, d, t, t0: t, hp: 3, or: 0 }; const o = G.order; if (G.sp === 'gateau') { o.hp = 1; o.t = o.t0 = t * 1.3; } if (G.sp === 'double') { const L = PLACES.filter(q => q !== p && Math.abs(q.s - p.s) > 70 && Math.abs(q.s - p.s) < 230); o.reste = pick2(L.length ? L : PLACES.filter(q => q !== p)); } if (G.sp === 'taxi') rival.start(st.s, p.s, t * 0.80); setTarget('client', p.r, p.s); client.k = Math.floor(Math.random() * 9); client.position.set(G.target.x, height(p.r), G.target.z); client.visible = true; foodSprite.material.map = FOODS[G.food].tex; foodSprite.material.needsUpdate = true;
  addTime(3); snd.play.pickup(); burst(P.x, P.y + 1.4, P.z, 16, ['#ffcf33', '#fff6e0'], 5); say(p.n, pick2(SAY.wait)); orderCard(); vib(20);
}
const pick2 = a => a[Math.floor(Math.random() * a.length)];
function deliver() {
  const o = G.order; if (G.mission) { livreM(); return; }
  if (o.reste) { const n = o.reste, d = Math.hypot(wx(n.r, n.s) - P.x, n.s - P.s); addScore(300, 'Premier client', true); addTime(5); snd.play.pickup(); say(o.p.n, pick2(SAY.moitie)); burst(G.target.x, height(o.p.r) + 2, G.target.z, 20, ['#ffcf33', '#fff6e0'], 7); o.p = n; o.reste = null; o.fait = true; o.t = o.t0 = d / 15.5 + 8; o.d += d; setTarget('client', n.r, n.s); client.k = Math.floor(Math.random() * 9); client.position.set(G.target.x, height(n.r), G.target.z); orderCard(); return; }
  const sp = G.sp, jus = sp === 'jus' && o.or >= 6, km = sp === 'gateau' ? 3 : sp === 'taxi' || jus || o.fait ? 2 : 1, kd = amb.avantFtour ? 2 : 1; if (amb.avantFtour) G.stats.ftour++; if (sp === 'gateau') G.stats.gateau++; if (sp === 'taxi') G.stats.taxi++; if (jus) G.stats.jus++; if (o.fait) G.stats.double++;
  const left = clamp(o.t / o.t0, 0, 1), base = (200 + o.d * 1.2 + left * 400 + o.hp * 50) * (km > 1 ? 1 + (km - 1) * 0.5 : 1); G.done++; addScore(base, sp === 'gateau' ? 'Vive les mariés' : sp === 'taxi' ? 'Taxi battu' : jus ? 'Jus pressé' : o.fait ? 'Commande double' : left > 0.45 ? 'Livraison éclair' : 'Livré', true); const tipDh = Math.round((12 + o.d * 0.06 + left * 22 + (o.hp - 1) * 4) * km * kd); G.dh += tipDh; chain(1.0);
  addTime(Math.max(6, o.d / 21 + 5.5 - lvl() * 0.32)); snd.play.deliver(); say(o.p.n, pick2(sp === 'gateau' ? SAY.mariage : sp === 'taxi' ? SAY.gagne : amb.avantFtour ? SAY.ftour : amb.id === 'match' && Math.random() < 0.5 ? SAY.match : left > 0.25 ? SAY.good : SAY.late)); burst(G.target.x, height(o.p.r) + 2, G.target.z, 46, ['#ffcf33', '#e23b24', '#1fa3a0', '#fff6e0', '#2f6db5'], 9); vib(40); G.jump = 1.2;
  if (G.done % 3 === 0) fireworks(); if (G.done === 3) tip('Feu d’artifice toutes les 3 livraisons ! La nuit tombe, et le trafic accélère.', 4); newStand(); hudAll();
}
function loseOrder(k) { if (G.mission) { perduM(k); return; } say(G.order.p.n, pick2(SAY[k])); G.stats.lost++; snd.play.fail(); breakChain(); newStand(); }
const popq = [];
function addScore(n, label, big) { const v = Math.round(n * G.mult * (amb ? amb.bonus() : 1) / 10) * 10; G.score += v; popup(`${label}`, `+${fmt(v)}`, big); }
function addTime(t) { if (G.mission) return; G.clock += t; const e = $('plus'); e.textContent = `+${Math.round(t)} s`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function chain(x) { G.chain += x; G.chainT = 7; G.mult = Math.min(5, 1 + Math.floor(G.chain / 2.5)); snd.setHeat(G.mult > 3 ? 3 : G.mult > 1 ? 2 : G.done ? 1 : 0); }
function breakChain() { G.chain = 0; G.mult = 1; G.chainT = 0; snd.setHeat(G.done ? 1 : 0); }
const vib = n => { try { navigator.vibrate?.(n); } catch { /* absent */ } };
const colr = a => a.map(rgb);
function burst(x, y, z, n, c, sp) { fx.burst(n, x, y, z, sp, colr(c), 0.42, 1.1, 14); }
let fwk = 0; function fireworks(t = 7) { fwk = Math.max(fwk, t); }

// --- interface
let lot = null; const actifs = () => (lot ||= DEFIS.filter(d => !save.defis.includes(d.id)).slice(0, 3));
const popEl = $('pops'); function popup(a, b, big) { const d = document.createElement('div'); d.className = 'pop' + (big ? ' big' : ''); const s = document.createElement('span'); s.textContent = a; const q = document.createElement('b'); q.textContent = b; d.append(s, q); popEl.append(d); while (popEl.children.length > 3) popEl.firstChild.remove(); setTimeout(() => d.remove(), 1300); }
let sayT = 0, tipT = 0; function say(who, txt) { $('sayWho').textContent = who; $('sayTxt').textContent = txt; $('say').classList.add('on'); sayT = 3.2; }
function tip(txt, t) { $('tip').textContent = txt; $('tip').classList.add('on'); tipT = t; }
function orderCard() { const E = G.mission?.et[G.et]; if (E && (E.k === 'aller' || E.n && E.t)) { carteM(E); return; } const o = G.order, f = FOODS[G.food], c = $('food').getContext('2d'); c.clearRect(0, 0, 120, 120); c.drawImage(f.canvas, 0, 0, 120, 120); $('oName').textContent = f.name; $('oTo').textContent = o ? o.p.n : `À prendre : ${G.stand.name.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase())}`; $('card').className = o ? 'carry' : ''; $('hp').innerHTML = !o ? '' : G.sp === 'jus' ? `<b>Oranges ${Math.min(6, o.or)}/6</b>` : G.sp === 'gateau' ? '<b>Fragile !</b>' : G.sp === 'taxi' ? '<b>Avant le taxi</b>' : o.reste ? '<b>Client 1 sur 2</b>' : [0, 1, 2].map(i => `<i class="${i < o.hp ? 'ok' : ''}"></i>`).join(''); $('card').dataset.sp = G.sp || ''; }
function hudAll() { $('dh').textContent = `${fmt(G.dh)} DH`; $('nb').textContent = G.done; }
const cache = {}; const put = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }, sty = (id, p, v) => { const k = id + p; if (cache[k] !== v) { cache[k] = v; $(id).style.setProperty(p, v); } };
const mm = $('map'), mx = mm.getContext('2d');
function drawMap() { const W = mm.width, H = mm.height, X = r => (r + 206) / 214 * W, Y = s => H - (s - S_MIN) / (S_MAX - S_MIN) * H; mx.clearRect(0, 0, W, H); const band = (a, b, c) => { mx.fillStyle = c; mx.fillRect(X(a), 0, X(b) - X(a), H); }; band(-206, -172, '#59606b'); band(-172, -124, '#e6d2b5'); band(-124, -112, '#6fae45'); band(-112, 0, '#f2d49d'); band(0, 10, '#2aa3b8'); mx.fillStyle = '#35c39a'; for (const c of CUBES) mx.fillRect(X(-160), Y(c) - 3, 7, 6); for (const s of STANDS) { mx.fillStyle = s.color; mx.fillRect(X(-134), Y(s.s) - 3, 7, 6); } const t = G.target; if (t) { mx.fillStyle = t.kind === 'stand' ? '#ffcf33' : '#ff5a3c'; mx.strokeStyle = '#12303a'; mx.lineWidth = 2.5; mx.beginPath(); mx.arc(X(t.r), Y(t.s), 7 + Math.sin(G.t * 6) * 1.5, 0, 7); mx.fill(); mx.stroke(); } if (rival.group.visible) { mx.fillStyle = '#ffcf33'; mx.strokeStyle = '#8e1f12'; mx.lineWidth = 3; mx.fillRect(X(rival.r) - 6, Y(rival.s) - 8, 12, 16); mx.strokeRect(X(rival.r) - 6, Y(rival.s) - 8, 12, 16); } mx.save(); mx.translate(X(P.r), Y(P.s)); mx.rotate(-(P.h - angle(P.s))); mx.fillStyle = '#fff'; mx.strokeStyle = '#12303a'; mx.lineWidth = 2.5; mx.beginPath(); mx.moveTo(0, -10); mx.lineTo(7, 7); mx.lineTo(0, 3); mx.lineTo(-7, 7); mx.closePath(); mx.fill(); mx.stroke(); mx.restore(); }
function show(id) { for (const e of document.querySelectorAll('.screen')) e.hidden = e.id !== id; document.body.dataset.mode = id || 'play'; }
function rankOf(s) { let r = RANKS[0]; for (const q of RANKS) if (s >= q[0]) r = q; return r; }
function menuAmb() {
  menuH();
  $('ambs').replaceChildren(...AMB.map(a => { const b = document.createElement('button'); b.className = 'am' + (save.amb === a.id ? ' sel' : ''); b.id = 'am-' + a.id; b.style.setProperty('--c', a.c); b.setAttribute('aria-pressed', save.amb === a.id); b.textContent = a.name; b.onclick = () => { save.amb = a.id; store(); amb.set(a.id); menuAmb(); $('am-' + a.id).focus(); }; return b; })); $('amsg').textContent = AMB.find(a => a.id === save.amb).note;
  lot = null; const L = actifs(); $('defis').replaceChildren(...L.map(d => { const li = document.createElement('li'), t = document.createElement('span'), v = document.createElement('b'); t.textContent = d.t; v.textContent = `${d.dh} DH`; li.append(t, v); return li; })); $('nbd').textContent = `${save.defis.length} / ${DEFIS.length}`; if (!L.length) $('defis').textContent = 'Tous les défis sont réussis. Tbarkallah 3lik !';
}
// --- boutique : on essaie d'abord, on achete ensuite
let rayon = 'moto', essai = null; const possede = (r, id) => art(r, id).secret ? save.sou.length >= SOUVENIRS.length : art(r, id).price === 0 || (r === 'moto' ? save.own.includes(id) : save.col.includes(`${r}:${id}`)), equipe = (r, id) => porte()[r] === id;
function boutique() {
  G.shop = true; essai = porte(); habiller(essai); show('shop'); rayonner(rayon); $('t-' + rayon).focus({ preventScroll: true });
}
function rayonner(r) {
  rayon = r; for (const [q] of RAYONS) { const t = $('t-' + q); t.setAttribute('aria-selected', q === r); t.tabIndex = q === r ? 0 : -1; } $('bank').textContent = `${fmt(save.dh)} DH`; const L = RAYONS.find(q => q[0] === r)[2];
  $('art').replaceChildren(...L.map(o => { const b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('b'), p = document.createElement('span'); b.className = 'it' + (essai[r] === o.id ? ' sel' : ''); b.id = 'it-' + o.id; b.setAttribute('aria-pressed', essai[r] === o.id); const base = o.a || o.color || (r === 'tenue' ? '#1a4fa8' : r === 'peinture' ? art('moto', essai.moto).color : '#f3efe2'); i.style.background = o.b ? `linear-gradient(135deg, ${base} 50%, ${o.b} 50%)` : base; n.textContent = o.name; p.textContent = equipe(r, o.id) ? 'Équipé' : possede(r, o.id) ? 'À toi' : o.secret ? 'Secrète' : `${fmt(o.price)} DH`; if (!possede(r, o.id) && (o.secret || save.dh < o.price)) b.classList.add('lock'); b.append(i, n, p); b.onclick = () => { snd.init(); essai[r] = o.id; habiller(essai); rayonner(r); $('it-' + o.id).focus({ preventScroll: true }); }; return b; })); detail();
}
function detail(msg) {
  const r = rayon, o = art(r, essai[r]), ok = possede(r, o.id), eq = equipe(r, o.id), b = $('achat'); $('dNom').textContent = o.name; $('dNote').textContent = msg || o.note; b.textContent = eq ? 'Équipé' : ok ? 'Équiper' : o.secret ? `Souvenirs : ${save.sou.length} / ${SOUVENIRS.length}` : `Acheter ${fmt(o.price)} DH`; b.disabled = eq || (!ok && !!o.secret); b.classList.toggle('go1', !eq);
  const J = $('jauges'); J.hidden = r !== 'moto'; if (r === 'moto') J.replaceChildren(...[['Vitesse', (o.top - 18) / 18], ['Accélération', (o.acc - 8) / 13], ['Tenue de route', (o.grip - 4) / 5.6], ['Sable', o.sable ? 1 : 0.35]].map(([n, v]) => { const d = document.createElement('div'), s = document.createElement('span'), i = document.createElement('i'); s.textContent = n; i.style.setProperty('--k', clamp(v, 0.08, 1).toFixed(2)); d.append(s, i); return d; }));
}
$('achat').onclick = () => { snd.init(); const r = rayon, o = art(r, essai[r]); if (!possede(r, o.id)) { if (save.dh < o.price) { detail(`Il te manque ${fmt(o.price - save.dh)} DH. Livre encore un peu !`); return; } save.dh -= o.price; if (r === 'moto') save.own.push(o.id); else save.col.push(`${r}:${o.id}`); snd.play.deliver(); } else snd.play.pickup(); if (r === 'moto') save.sel = o.id; else save.eq = { ...save.eq, [r]: o.id }; store(); rayonner(r); $('it-' + o.id).focus({ preventScroll: true }); };
$('rayons').replaceChildren(...RAYONS.map(([r, n]) => { const b = document.createElement('button'); b.id = 't-' + r; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'art'); b.textContent = n; b.onclick = () => rayonner(r); b.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const i = RAYONS.findIndex(q => q[0] === rayon), k = RAYONS[(i + d + RAYONS.length) % RAYONS.length][0]; rayonner(k); $('t-' + k).focus(); } }; return b; }));
$('versShop').onclick = $('versShop2').onclick = () => { if (G.mode !== 'menu') menu(); boutique(); }; $('shopX').onclick = () => { G.shop = false; habiller(); menu(); };

// --- classement en ligne
let clSem = false, clN = 0;
async function classement(sem = clSem) {
  clSem = sem; show('ligue'); for (const [id, v] of [['clT', false], ['clS', true]]) $(id).setAttribute('aria-pressed', v === sem); const n = ++clN, L = $('clL'); L.replaceChildren(); $('clM').textContent = 'Chargement…';
  try { const R = await net.lire(sem); if (n !== clN) return; $('clM').textContent = R.length ? '' : 'Personne pour l’instant. La première place est à prendre !'; L.replaceChildren(...R.map(q => { const li = document.createElement('li'), a = document.createElement('i'), p = document.createElement('b'), s = document.createElement('span'), v = document.createElement('strong'); a.textContent = q.rang; p.textContent = q.pseudo; s.textContent = `${q.livraisons} livraison${q.livraisons > 1 ? 's' : ''}, ${(AMB.find(z => z.id === q.ambiance) || AMB[0]).name.toLowerCase()}`; v.textContent = fmt(q.score); if (save.pseudo && q.pseudo === save.pseudo) li.className = 'moi'; if (q.rang < 4) li.dataset.r = q.rang; li.append(a, p, s, v); return li; })); }
  catch { if (n === clN) $('clM').textContent = 'Le classement est injoignable. Vérifie ta connexion et réessaie.'; }
}
$('versLigue').onclick = $('versLigue2').onclick = () => { if (G.mode !== 'menu') menu(); classement(); $('ligueX').focus(); }; $('ligueX').onclick = () => { show('menu'); $('versLigue').focus(); }; $('clT').onclick = () => classement(false); $('clS').onclick = () => classement(true);
let envoi = null;
async function publier() {
  const e = envoi; if (!e || e.fait) return; const f = $('pseudoF'), m = $('clR'); m.textContent = 'Envoi du score…'; $('pseudoB').disabled = true;
  try { save.cle ||= net.cle(); const r = await net.envoyer({ ...e, pseudo: save.pseudo, cle: save.cle }); if (envoi !== e) return; if (r.erreur) { m.textContent = net.ERR[r.erreur] || net.ERR.cle; f.hidden = !(r.erreur === 'pseudo' || r.erreur === 'pris'); if (!f.hidden) save.pseudo = ''; } else { e.fait = true; store(); f.hidden = true; m.textContent = `${save.pseudo}, tu es ${r.rang === 1 ? '1er' : fmt(r.rang) + 'e'} sur ${fmt(r.total)}.`; } }
  catch { if (envoi === e) { m.textContent = 'Classement injoignable. Ton score reste enregistré sur cet appareil.'; f.hidden = !!save.pseudo; } } $('pseudoB').disabled = false;
}
$('pseudoF').onsubmit = e => { e.preventDefault(); const v = $('pseudoI').value.trim().replace(/\s+/g, ' '); if (!/^[\p{L}\p{N} _.-]{2,14}$/u.test(v)) { $('clR').textContent = net.ERR.pseudo; return; } save.pseudo = v; publier(); };
function finEnvoi() { $('clR').textContent = ''; $('pseudoF').hidden = true; envoi = null; if (G.done < 1 || G.time < 15) return; envoi = { score: G.score, n: G.done, amb: amb.id, moto: save.sel, t: G.time }; if (save.pseudo) publier(); else { $('pseudoF').hidden = false; $('clR').textContent = 'Choisis un pseudo pour entrer au classement.'; } }

function garage() {
  const L = $('best'); L.replaceChildren(...(save.best.length ? save.best : []).slice(0, 5).map(q => { const li = document.createElement('li'), a = document.createElement('b'), c = document.createElement('span'); a.textContent = fmt(q.s); c.textContent = `${q.n} livraison${q.n > 1 ? 's' : ''}`; li.append(a, c); return li; })); $('nobest').hidden = !!save.best.length;
}
function menu() { G.mode = 'menu'; G.mission = null; P.wh = P.whV = P.whT = 0; $('equi').hidden = true; beacon.visible = arrow.visible = client.visible = foodSprite.visible = false; $('hud').hidden = $('pad').hidden = true; snd.engine(0, 0, false, false); G.shop = false; place(P, -143, 12); P.y = height(P.r); P.v = 0; P.lean = 0; rival.stop(); amb.set(save.amb); garage(); menuAmb(); show('menu'); $('histoire').focus({ preventScroll: true }); }
function over() {
  if (G.mission) { finM(false, 'Le temps est écoulé.'); return; }
  G.mode = 'over'; rival.stop(); snd.vent(0); $('defisF').textContent = G.reussis.length ? `Défi${G.reussis.length > 1 ? 's' : ''} réussi${G.reussis.length > 1 ? 's' : ''} : ${G.reussis.map(d => d.t.toLowerCase()).join(', ')}.` : actifs()[0] ? `Prochain défi : ${actifs()[0].t.toLowerCase()} (${actifs()[0].dh} DH).` : ''; lot = null; snd.stopMusic(); snd.play.over(); snd.engine(0, 0, false, false); const old = save.best[0]?.s || 0, r = rankOf(G.score); save.dh += G.dh; save.best.push({ s: G.score, n: G.done }); save.best.sort((a, b) => b.s - a.s); save.best.length = Math.min(5, save.best.length); store();
  $('rank').textContent = r[1]; $('final').textContent = fmt(G.score); $('rec').hidden = !(G.score > old && G.score > 0); const nx = RANKS[RANKS.indexOf(r) + 1]; $('nextR').textContent = nx ? `Encore ${fmt(nx[0] - G.score)} points pour devenir « ${nx[1]} ».` : 'Plus personne au-dessus de toi.'; const S = [['Livraisons', G.done], ['Pourboires', `${fmt(G.dh)} DH`], ['Frôlements', G.stats.near], ['Roue arrière', `${G.stats.roue.toFixed(1).replace('.', ',')} s`], ['Plus long saut', `${G.stats.air.toFixed(1).replace('.', ',')} s`], ['Chocs', G.stats.crash]];
  $('stats').replaceChildren(...S.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d; })); $('hud').hidden = $('pad').hidden = true; show('over'); finEnvoi(); $('again').focus({ preventScroll: true });
}
// --- souvenirs caches
function trouve(o) {
  const n = save.sou.length, T = SOUVENIRS.length; save.dh += 50; store(); snd.play.deliver(); vib(60); fx.burst(50, o.x, o.y, o.z, 8, colr(['#ffcf33', '#fff6e0', '#ffb347']), 0.45, 1.2, 6); popup('Souvenir trouvé', `${n} / ${T}`, true); say(o.d.nom, o.d.txt); if (n === T) { fireworks(10); tip('Les 20 souvenirs sont réunis ! Une moto secrète t’attend à la boutique.', 7); }
}
let choixS = null;
function album() {
  show('album'); const n = save.sou.length; $('albN').textContent = `${n} / ${SOUVENIRS.length}`; const dire = d => { choixS = d.id; const ok = save.sou.includes(d.id); $('albT').textContent = ok ? d.nom : 'Pas encore trouvé'; $('albD').textContent = ok ? d.txt : `Indice : ${d.ou.charAt(0).toLowerCase() + d.ou.slice(1)}.`; for (const b of $('albL').children) b.setAttribute('aria-pressed', b.dataset.id === d.id); };
  $('albL').replaceChildren(...SOUVENIRS.map(d => { const ok = save.sou.includes(d.id), b = document.createElement('button'), c = document.createElement('canvas'); b.dataset.id = d.id; b.className = 'sv' + (ok ? '' : ' non'); b.setAttribute('aria-label', ok ? d.nom : 'Souvenir à trouver'); c.width = c.height = 200; c.getContext('2d').drawImage(souv.vignette(renderer, d.id), 0, 0); b.append(c); b.onclick = () => dire(d); return b; }));
  dire(SOUVENIRS.find(d => d.id === choixS) || SOUVENIRS.find(d => !save.sou.includes(d.id)) || SOUVENIRS[0]); $('albB').textContent = n === SOUVENIRS.length ? 'Collection complète : la moto secrète est à toi.' : 'Chaque souvenir rapporte 50 DH. Trouve-les tous pour gagner une moto secrète.';
}
$('versAlbum').onclick = $('versAlbum2').onclick = () => { if (G.mode !== 'menu') menu(); album(); $('albX').focus(); }; $('albX').onclick = () => { show('menu'); $('versAlbum').focus(); };

// --- histoire : missions a trois etoiles (1 : reussir, 2 : dans le temps, 4 : sans choc)
const nbE = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), ouverte = i => i === 0 || !!(save.hist[CHAP1[i - 1].id] & 1), but3 = M => M.s3 ? M.s3.t : 'Sans un seul choc', suivante = () => CHAP1.find((m, i) => ouverte(i) && !(save.hist[m.id] & 1));
const etoiles = m => { const d = document.createElement('span'); d.className = 'ets'; d.setAttribute('aria-label', `${nbE(m)} étoile${nbE(m) > 1 ? 's' : ''} sur 3`); for (const b of [1, 2, 4]) { const i = document.createElement('i'); i.className = m & b ? 'on' : ''; d.append(i); } return d; };
const buts = (M, m) => [['Réussis la mission', 1], [`Finis en ${M.or} secondes`, 2], [but3(M), 4]].map(([t, b]) => { const li = document.createElement('li'), i = document.createElement('i'), s = document.createElement('span'); i.className = m & b ? 'on' : ''; s.textContent = t; li.append(i, s); return li; });
function menuH() { const s = suivante(), k = CHAP1.reduce((a, m) => a + nbE(save.hist[m.id] || 0), 0); $('suiteH').textContent = s ? `Chapitre 1, mission ${CHAP1.indexOf(s) + 1} : ${s.nom}` : `Chapitre 1 terminé, ${k} étoiles sur ${CHAP1.length * 3}`; $('versAlbum').textContent = `Souvenirs ${save.sou.length}/${SOUVENIRS.length}`; }
function histoire() {
  show('hist'); $('histE').textContent = `${CHAP1.reduce((a, m) => a + nbE(save.hist[m.id] || 0), 0)} / ${CHAP1.length * 3}`; const s = suivante();
  $('histL').replaceChildren(...CHAP1.map((M, i) => { const b = document.createElement('button'), n = document.createElement('i'), t = document.createElement('b'), q = document.createElement('span'), ok = ouverte(i); b.className = 'ms' + (M === s ? ' ici' : ''); b.disabled = !ok; b.id = 'ms-' + M.id; n.className = 'no'; n.textContent = i + 1; t.textContent = M.nom; q.className = 'qui'; q.textContent = ok ? GENS[M.qui] : 'Finis la mission d’avant'; b.append(n, t, q, etoiles(save.hist[M.id] || 0)); b.onclick = () => brief(M); return b; }));
  $('histS').replaceChildren(...SUITE.map(([n, t, d]) => { const li = document.createElement('li'), b = document.createElement('b'), q = document.createElement('span'); b.textContent = `${n}. ${t}`; q.textContent = d; li.append(b, q); return li; })); $('epi').hidden = !!s; $('epi').textContent = EPILOGUE; ($(s ? 'ms-' + s.id : 'histX')).focus({ preventScroll: true });
}
let choixM = null;
function brief(M) { choixM = M; show('brief'); portrait($('bImg'), M.qui); $('bQui').textContent = GENS[M.qui]; $('bNom').textContent = M.nom; $('bTxt').replaceChildren(...M.txt.map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); $('bBut').replaceChildren(...buts(M, save.hist[M.id] || 0)); $('bGo').focus({ preventScroll: true }); }
$('histoire').onclick = histoire; $('histX').onclick = () => { show('menu'); $('histoire').focus(); }; $('bGo').onclick = () => start(choixM); $('bX').onclick = histoire;
const chronoM = () => { const r = G.mission.or - G.time; return r > 0 ? `2e étoile : ${Math.ceil(r)} s` : ''; };
function carteM(E) { const c = $('food').getContext('2d'); c.clearRect(0, 0, 120, 120); c.fillStyle = '#ffcf33'; c.beginPath(); c.arc(60, 60, 55, 0, 7); c.fill(); c.fillStyle = '#0c2f3a'; c.font = '58px Bungee, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(E.k === 'aller' ? '!' : String(E.n - G.fait), 60, 64); $('oName').textContent = E.t || E.n; $('oTo').textContent = E.k === 'aller' ? 'Suis la flèche' : `${G.fait} / ${E.n}`; $('card').className = ''; $('card').dataset.sp = ''; $('hp').innerHTML = ''; }
function etape(re) {
  const M = G.mission; if (!re) { if (G.et >= 0) { snd.play.pickup(); vib(20); } G.et++; } const E = M.et[G.et]; if (!E) { finM(true); return; }
  G.fait = 0; G.order = null; G.sp = null; client.visible = false; rival.stop();
  if (E.k === 'aller') setTarget('point', E.r, E.s); else if (E.k === 'prendre') { G.stand = STANDS[E.stand]; G.food = E.plat; if (M.et[G.et + 1].fragile) G.sp = 'gateau'; setTarget('stand', G.stand.r - 5.5, G.stand.s); }
  else if (E.k === 'livrer') { G.order = { p: E, d: 1, t: 1e6, t0: 1e6, hp: E.fragile ? 1 : 3, or: 0 }; G.sp = E.fragile ? 'gateau' : E.rival ? 'taxi' : null; setTarget('client', E.r, E.s); client.k = (G.et * 4 + E.n.length) % 9; client.position.set(G.target.x, height(E.r), G.target.z); client.visible = true; foodSprite.material.map = FOODS[G.food].tex; foodSprite.material.needsUpdate = true; if (E.rival) rival.start(G.stand.s, E.s, E.rival); if (E.dire) say(E.n, E.dire); }
  else { G.target = null; beacon.visible = arrow.visible = foodSprite.visible = false; }
  if (E.tip) tip(E.tip[touch ? E.tip.length - 1 : 0], 9); orderCard();
}
function compteM(k) { const E = G.mission?.et[G.et]; if (!E || E.k !== k) return; G.fait++; popup('Bien joué', `${G.fait} / ${E.n}`); if (G.fait >= E.n) etape(); else { snd.play.pickup(); orderCard(); } }
function prisM() { burst(P.x, P.y + 1.4, P.z, 16, ['#ffcf33', '#fff6e0'], 5); etape(); }
function livreM() { G.done++; addScore(300, 'Livré', true); chain(1); snd.play.deliver(); burst(G.target.x, P.y + 2, G.target.z, 46, ['#ffcf33', '#e23b24', '#1fa3a0', '#fff6e0', '#2f6db5'], 9); hudAll(); etape(); }
function perduM(k) { const E = G.mission.et[G.et]; if (k === 'taxi') { finM(false, 'Samir est arrivé avant toi.'); return; } if (E.fragile) { finM(false, 'Le gâteau est par terre, et la mariée pleure.'); return; } say(E.n, pick2(SAY.spill)); snd.play.fail(); breakChain(); G.et--; etape(true); }
function finM(ok, pq) {
  const M = G.mission, vieux = save.hist[M.id] || 0, m = ok ? 1 | (G.time <= M.or ? 2 : 0) | ((M.s3 ? M.s3.ok(G) : !G.stats.crash) ? 4 : 0) : 0, nv = nbE(m & ~vieux), i = CHAP1.indexOf(M), gain = ok ? 20 + nv * 30 + (nv && m & ~vieux & 1 && i === CHAP1.length - 1 ? 300 : 0) : 0;
  G.mode = 'over'; rival.stop(); snd.vent(0); snd.stopMusic(); snd.engine(0, 0, false, false); beacon.visible = arrow.visible = client.visible = foodSprite.visible = false; $('equi').hidden = true; if (ok) { save.hist[M.id] = vieux | m; save.dh += gain; fireworks(5); snd.play.deliver(); } else snd.play.over(); store();
  $('hud').hidden = $('pad').hidden = true; show('finm'); portrait($('fImg'), M.qui); $('fT').textContent = ok ? 'Mission réussie' : 'Mission ratée'; $('fE').replaceChildren(...etoiles(m).children); $('fE').hidden = !ok; $('fTxt').textContent = ok ? M.fin : pq; $('fB').replaceChildren(...buts(M, m)); $('fD').textContent = ok ? `${G.time.toFixed(1).replace('.', ',')} s, +${gain} DH` : 'Réessaie, tu connais déjà le chemin.';
  const N = CHAP1[i + 1], s = $('fS'); s.hidden = !ok; s.textContent = N ? 'Mission suivante' : 'Fin du chapitre'; s.onclick = () => { menu(); if (N) brief(N); else histoire(); }; $('fR').className = ok ? '' : 'go1'; (ok ? s : $('fR')).focus({ preventScroll: true }); G.finM = M;
}
$('fR').onclick = () => start(G.finM); $('fX').onclick = () => { menu(); histoire(); };

function pause(p) { if (p && (G.mode === 'play' || G.mode === 'count')) { G.prev = G.mode; G.mode = 'pause'; show('pause'); snd.suspend(true); $('resume').focus(); } else if (!p && G.mode === 'pause') { G.mode = G.prev; show(null); snd.suspend(false); } }

// --- commandes
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'drift', ShiftLeft: 'turbo', ShiftRight: 'turbo', KeyE: 'lever', KeyF: 'lever' };
addEventListener('keydown', e => { if (e.repeat && MAP[e.code]) { if (G.mode === 'play') e.preventDefault(); return; } if (e.code === 'Escape' || e.code === 'KeyP') { pause(G.mode !== 'pause'); return; } if (e.code === 'KeyM' && e.target.tagName !== 'INPUT') { toggleMute(); return; } if (MAP[e.code] && (G.mode === 'play' || G.mode === 'count')) { keys[MAP[e.code]] = true; e.preventDefault(); } });
addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; pause(true); }); document.addEventListener('visibilitychange', () => document.hidden && pause(true));
{ const st = $('stick'), kn = $('knob'); let id = null, x0 = 0; st.addEventListener('pointerdown', e => { id = e.pointerId; x0 = e.clientX; st.setPointerCapture(id); e.preventDefault(); }); st.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = clamp((e.clientX - x0) / 52, -1, 1); tin.steer = Math.sign(d) * Math.abs(d) ** 1.3; kn.style.transform = `translateX(${d * 42}px)`; }); const up = e => { if (e.pointerId === id) { id = null; tin.steer = 0; kn.style.transform = ''; } }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  for (const [b, k] of [['bDrift', 'drift'], ['bTurbo', 'turbo'], ['bBrake', 'brake'], ['bLever', 'lever']]) { const e = $(b); e.addEventListener('pointerdown', q => { tin[k] = true; e.setPointerCapture(q.pointerId); q.preventDefault(); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { tin[k] = false; }); } addEventListener('contextmenu', e => touch && e.preventDefault()); }
function toggleMute() { save.mute = !save.mute; snd.mute(save.mute); store(); for (const b of document.querySelectorAll('.mute')) { b.setAttribute('aria-pressed', save.mute); b.textContent = save.mute ? 'Son coupé' : 'Son activé'; } }
save.mute = !save.mute; toggleMute(); for (const b of document.querySelectorAll('.mute')) b.onclick = toggleMute; $('play').onclick = $('again').onclick = () => start(null); $('restart').onclick = () => start(G.mission); $('resume').onclick = () => pause(false); $('bPause').onclick = () => pause(true); $('home').onclick = $('quit').onclick = () => { snd.suspend(false); snd.stopMusic(); menu(); };

function input() {
  let st = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), th = touch ? 1 : keys.u ? 1 : 0, br = keys.d || tin.brake ? 1 : 0, dr = !!(keys.drift || tin.drift), tb = !!(keys.turbo || tin.turbo), lv = !!(keys.lever || tin.lever); if (tin.steer) st = tin.steer;
  const g = navigator.getGamepads?.()?.[0]; if (g) { if (Math.abs(g.axes[0]) > 0.15) st = g.axes[0]; if (g.buttons[7]?.value > 0.1) th = g.buttons[7].value; if (g.buttons[6]?.value > 0.1) br = g.buttons[6].value; if (g.buttons[0]?.pressed) dr = true; if (g.buttons[1]?.pressed || g.buttons[2]?.pressed) tb = true; if (g.buttons[5]?.pressed || g.buttons[3]?.pressed) lv = true; if (g.buttons[9]?.pressed && !G.gp) pause(G.mode !== 'pause'); G.gp = g.buttons[9]?.pressed; }
  if (br) th = 0; return { st, th, br, dr, tb, lv };
}
function groundAt(x, z) { const r = x - shore(-z); let h = height(r); for (const R of world.ramps) { const dx = x - R.x, dz = z - R.z; if (dx * dx + dz * dz > 40) continue; const c = Math.cos(R.ry), s = Math.sin(R.ry), a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) < R.w / 2 && Math.abs(b) < R.L / 2) h = Math.max(h, R.y + (R.L / 2 - b) / R.L * R.H); } return h; }

function crash(k, hard) { if (P.inv > 0) return; P.inv = 1.3; G.stats.crash++; shake = hard ? 0.7 : 0.35; P.wob = 1; P.whL = true; P.whT = P.whP = 0; snd.play.crash(); vib(hard ? 120 : 50); breakChain(); fx.burst(18, P.x, P.y + 0.8, P.z, 7, colr(['#ffd58a', '#fff', '#ff8a3c']), 0.3, 0.6, 12); if (G.order && hard) { G.order.hp--; orderCard(); if (G.order.hp <= 0) loseOrder(G.sp === 'gateau' ? 'gateau' : 'spill'); else popup('Aïe, la commande !', `${G.order.hp}/3`); } }

function step(dt, I) {
  G.time += dt; if (P.inv > 0) P.inv -= dt; P.wob = Math.max(0, P.wob - dt * 1.4);
  const sf = surface(P.r), k = { route: 1, pave: 0.96, herbe: 0.84, sable: spec.sable ? 0.95 : 0.80, eau: 0.4 }[sf]; let top = spec.top * k, acc = spec.acc;
  if (I.tb && G.gauge > 0.02 && P.turbo <= 0 && !P.tbHeld) { P.turbo = 0.01; snd.play.turbo(); popup('Turbo thé', 'Zid !'); } P.tbHeld = I.tb; if (P.turbo > 0) { if (I.tb && G.gauge > 0) { P.turbo = 0.2; G.gauge = Math.max(0, G.gauge - dt * 0.36); top = Math.max(top, spec.top * 0.92) * 1.38; acc *= 2.1; I.th = 1; } else P.turbo -= dt; }
  const fwd = P.vx * P.dx + P.vz * P.dz; let v = fwd;
  if (!P.air) { if (v < top) v += acc * I.th * dt * (1 - 0.55 * clamp(v / top, 0, 1)); else v -= (v - top) * 2.4 * dt; if (I.br) v -= (v > 0 ? 30 : 9) * dt; if (!I.th && !I.br) v -= Math.sign(v) * Math.min(Math.abs(v), 5 * dt); v = Math.max(v, -5); }
  const dr = I.dr && v > 9 && Math.abs(I.st) > 0.2 && !P.air, sp = Math.abs(v); const rate = 2.25 * clamp(sp / 7, 0, 1) * (1 - 0.42 * clamp(sp / 34, 0, 1)) * (dr ? 1.65 : 1) * (P.air ? 0.45 : 1) * (1 - 0.45 * Math.min(1, P.wh / 0.5)); P.h -= I.st * rate * dt * (v < 0 ? -1 : 1);
  P.dx = -Math.sin(P.h); P.dz = -Math.cos(P.h); const lx = -P.dz, lz = P.dx; let lat = P.vx * lx + P.vz * lz; const grip = P.air ? 0.3 : (dr ? 1.9 : spec.grip) * (sf === 'sable' ? (spec.sable ? 0.9 : 0.62) : sf === 'herbe' ? 0.75 : 1); lat *= Math.exp(-grip * dt); if (!P.air) { const old = Math.hypot(P.vx, P.vz); if (dr) v = Math.max(v, Math.min(old, top) * 0.985); } P.vx = P.dx * v + lx * lat; P.vz = P.dz * v + lz * lat;
  if (G.souffle > 0 && P.r > -200) P.x -= G.souffle * (P.air ? 7 : 4.2) * dt; P.x += P.vx * dt; P.z += P.vz * dt; P.s = -P.z; P.r = P.x - shore(P.s); P.v = Math.hypot(P.vx, P.vz);
  // derapage
  if (dr && Math.abs(lat) > 1.6) { G.drift += dt; G.driftP += dt * 90; G.gauge = Math.min(1, G.gauge + dt * 0.13); if (Math.random() < 0.7) fx.emit(P.x - P.dx * 0.8, P.y + 0.15, P.z - P.dz * 0.8, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, sf === 'sable' ? [0.75, 0.55, 0.32] : [0.85, 0.85, 0.85], 0.8, 0.6, -0.5); } else if (G.drift > 0 && !I.dr) { if (G.drift > 0.55) { addScore(G.driftP, 'Dérapage'); chain(0.5); G.stats.drift++; compteM('derape'); } G.drift = G.driftP = 0; }
  if (!P.air && sf === 'sable' && P.v > 9 && Math.random() < 0.5) fx.emit(P.x - P.dx * 0.9, P.y + 0.1, P.z - P.dz * 0.9, -P.vx * 0.12 + (Math.random() - 0.5) * 2, 1.6 * Math.random() + 0.6, -P.vz * 0.12 + (Math.random() - 0.5) * 2, [0.80, 0.60, 0.36], 0.6, 0.6, 5);
  if (P.turbo > 0) for (let k = 0, q; k < 2; k++) q = 1 + Math.random() * 0.5, fx.emit(P.x - P.dx * q + (Math.random() - 0.5) * 0.16, P.y + 0.42 + Math.random() * 0.12, P.z - P.dz * q + (Math.random() - 0.5) * 0.16, P.vx * 0.25 + (Math.random() - 0.5), Math.random() * 1.2, P.vz * 0.25 + (Math.random() - 0.5), Math.random() < 0.5 ? [0.4, 1.4, 0.7] : [1.6, 1.1, 0.4], 0.3 + Math.random() * 0.45, 0.2 + Math.random() * 0.22, 0);
  // relief et sauts
  const g = groundAt(P.x, P.z); if (P.air) { P.vy -= 17 * dt; P.y += P.vy * dt; P.airT += dt; if (P.y <= g) { P.y = g; P.air = false; snd.play.land(); shake = Math.max(shake, 0.12); if (P.airT > 0.5) { addScore(P.airT * 220, `Saut ${P.airT.toFixed(1).replace('.', ',')} s`); chain(1); G.stats.air = Math.max(G.stats.air, P.airT); } for (let i = 0; i < 8; i++) fx.emit(P.x, P.y + 0.1, P.z, (Math.random() - 0.5) * 6, 1.5, (Math.random() - 0.5) * 6, [0.8, 0.65, 0.45], 0.7, 0.5, 3); P.vy = 0; } }
  else { const rise = (g - P.y) / dt; if (P.y - g > 0.35 && P.vy > 1.4) { P.air = true; P.airT = 0; P.vy = Math.min(P.vy * 1.12 + 1, 9.5); snd.play.jump(); } else { if (g - P.y > 0.9) { P.vx *= -0.3; P.vz *= -0.3; crash('rampe', false); P.x += P.vx * dt * 6; P.z += P.vz * dt * 6; } else { P.vy = clamp(rise, -6, 9); P.y = Math.abs(g - P.y) > 0.3 ? g : damp(P.y, g, 30, dt); } } }
  cabrer(dt, I);
  // limites
  if (P.s < S_MIN || P.s > S_MAX) { const q = P.s < S_MIN; P.z = q ? -S_MIN - 0.1 : -S_MAX + 0.1; if (P.v > 8) crash('mur', false); P.vz = (q ? -1 : 1) * Math.abs(P.vz) * 0.35; P.vx *= 0.6; }
  if (P.r < -203.6) { P.x = wx(-203.5, P.s); if (Math.abs(P.vx) > 7) crash('mur', false); P.vx = Math.abs(P.vx) * 0.35; }
  if (P.r > 7 && !P.air) { snd.play.splash(); fx.burst(40, P.x, 0.5, P.z, 9, [[0.8, 0.95, 1], [0.4, 0.8, 0.9]], 0.6, 0.9, 14); place(P, -16, P.s); P.y = height(-16); P.v = P.vx = P.vz = 0; P.inv = 1.2; breakChain(); popup('Plouf !', '−3 s'); G.clock -= 3; camH = P.h; }
  // obstacles
  if (P.y - height(P.r) < 2) { world.solids.near(P.x, P.z, o => { const dx = P.x - o.x, dz = P.z - o.z, R = o.r + 0.45, d = Math.hypot(dx, dz); if (d < R && d > 0.001) { const nx = dx / d, nz = dz / d, vn = P.vx * nx + P.vz * nz; P.x = o.x + nx * R; P.z = o.z + nz * R; if (vn < 0) { P.vx -= 1.45 * vn * nx; P.vz -= 1.45 * vn * nz; if (vn < -7) crash('dur', vn < -13); } } });
    world.propGrid.near(P.x, P.z, o => { if (o.hit) return; const dx = o.x - P.x, dz = o.z - P.z; if (dx * dx + dz * dz < (o.r + 0.5) ** 2) { o.hit = true; o.vx = P.vx * 0.8 + (Math.random() - 0.5) * 4; o.vz = P.vz * 0.8 + (Math.random() - 0.5) * 4; o.vy = 3 + P.v * 0.18; o.t = 0; o.sp = (Math.random() - 0.5) * 9; o.rx = 0; moving.push(o); const bo = o.name === 'borne', fr = bo ? 0.975 : 0.93; P.vx *= fr; P.vz *= fr; snd.play.knock(); if (bo) G.score += 10; else addScore(o.pts, 'Oups'); shake = Math.max(shake, 0.1); if (o.name === 'cageot') fx.burst(12, o.x, o.y + 0.6, o.z, 6, colr(['#ff8a1f']), 0.4, 1, 14); } }); }
  // circulation
  for (const c of traffic.cars) { const dx = P.x - c.x, dz = P.z - c.z; if (dx * dx + dz * dz > 90) continue; const co = Math.cos(c.ry), si = Math.sin(c.ry), a = dx * co - dz * si, b = dx * si + dz * co, ox = Math.abs(a) - c.w / 2, oz = Math.abs(b) - c.L / 2; if (P.y > 2.2 + (c.k === 'bus' ? 3 : 1.5)) { if (ox < 0.3 && oz < 0.3 && !c.over) { c.over = 1; c.near = 3; addScore(400, 'Par-dessus la voiture', true); chain(1.5); } continue; } c.over = 0;
    if (ox < 0.42 && oz < 0.5) { const cvx = -si * c.v, cvz = -co * c.v; const rel = Math.hypot(P.vx - cvx, P.vz - cvz); if (ox > oz) { const q = Math.sign(a) * (c.w / 2 + 0.44); P.x = c.x + q * co + b * si; P.z = c.z - q * si + b * co; const vn = (P.vx * co - P.vz * si) * Math.sign(a); if (vn < 0) { P.vx -= 1.3 * vn * co * Math.sign(a); P.vz += 1.3 * vn * si * Math.sign(a); } } else { const q = Math.sign(b) * (c.L / 2 + 0.55); P.x = c.x + a * co + q * si; P.z = c.z - a * si + q * co; P.vx = cvx * 0.8 + si * Math.sign(b) * 3; P.vz = cvz * 0.8 + co * Math.sign(b) * 3; } if (rel > 5) crash('auto', rel > 11); c.near = 2; }
    else if (ox < 1.35 && oz < 0.6 && c.near <= 0) { const rel = Math.hypot(P.vx + si * c.v, P.vz + co * c.v); if (rel > 11 && P.v > 11 && P.inv <= 0) { c.near = 2.5; G.stats.near++; const ro = P.wh > 0.3; addScore((rel > 28 ? 150 : 80) * (ro ? 2 : 1), ro ? 'Frôlement sur une roue' : rel > 28 ? 'Frôlement à contresens' : 'Frôlement'); chain(0.6); G.gauge = Math.min(1, G.gauge + 0.07); snd.play.near(); if (Math.random() < 0.3) snd.play.honk(); } } }
  P.s = -P.z; P.r = P.x - shore(P.s); P.v = Math.hypot(P.vx, P.vz);
  // ramassage
  for (const p of pickups) { if (p.off > 0) { p.off -= dt; continue; } const dx = p.x - P.x, dz = p.z - P.z, dy = p.y - P.y - 0.9; if (dx * dx + dz * dz < 2.6 && Math.abs(dy) < 1.9) { p.off = 25; if (p.kind === 'orange') { G.orangeK = G.orangeT > 0 ? G.orangeK + 1 : 0; G.orangeT = 1.4; G.stats.orange++; G.score += 20 * G.mult; if (G.order && G.sp === 'jus') { G.order.or++; if (G.order.or === 6) popup('Jus pressé', 'Pourboire x2', true); orderCard(); } G.gauge = Math.min(1, G.gauge + 0.035); snd.play.orange(G.orangeK); if (G.orangeK === 4) { addScore(100, 'Oranges à la suite'); chain(0.4); } fx.burst(6, p.x, p.y, p.z, 4, colr(['#ff9a2b', '#ffd27a']), 0.3, 0.4, 6); } else { G.gauge = Math.min(1, G.gauge + 0.5); snd.play.pickup(); popup('Thé à la menthe', 'Turbo +50 %'); fx.burst(14, p.x, p.y, p.z, 5, colr(['#7ff0a8', '#fff']), 0.4, 0.6, 4); } } } G.orangeT -= dt;
  // commandes
  const t = G.target; if (t && Math.hypot(t.x - P.x, t.z - P.z) < 5.2 && P.y - height(P.r) < 4) { if (t.kind === 'stand') takeOrder(); else if (t.kind === 'point') etape(); else deliver(); if (G.mode !== 'play') return; } if (G.order) { G.order.t -= dt; if (G.order.t <= 0) loseOrder('lost'); } if (rival.update(dt, P) && G.order) { rival.stop(); loseOrder('taxi'); if (G.mode !== 'play') return; }
  if (!G.mission && (G.dfT = (G.dfT || 0) - dt) < 0) { G.dfT = 0.4; for (const d of actifs()) if (!G.reussis.includes(d) && d.ok(G, amb.id)) { G.reussis.push(d); save.dh += d.dh; save.defis.push(d.id); store(); popup('Défi réussi', `+${d.dh} DH`, true); say('Défi réussi', d.t); snd.play.deliver(); fireworks(3); } }
  if (G.chainT > 0) { G.chainT -= dt; if (G.chainT <= 0) breakChain(); }
  const c0 = Math.ceil(G.clock); G.clock -= dt; if (G.clock < 10 && Math.ceil(G.clock) < c0) snd.play.tick(); if (G.clock <= 0) { G.clock = 0; over(); }
}

// --- lever la moto : elle monte en douceur, tient autour d'un point d'equilibre, bascule si on insiste
const EQ = 0.74, TROP = 1.30;
function cabrer(dt, I) {
  if (!I.lv) P.whL = false; P.bo += dt; const lv = I.lv && !I.br && !P.whL && P.v > 5; if (P.wh <= 0 && (!lv || P.air)) { P.wh = P.whV = 0; return; }
  const vert = Math.abs(P.wh - EQ) < 0.28; let a = (lv ? 4.8 : -3.5) + (P.wh - EQ) * 3 - P.whV * (vert ? 3.4 : 2.2); if (P.air) a = -4.5 - P.whV * 2; if (I.br || P.v < 5) a -= 8; if (P.whL) a -= 4;
  P.whV += a * dt; P.wh += P.whV * dt;
  if (P.wh > 0.25 && !P.whL) { P.whT += dt; P.whP += dt * (vert ? 70 : 40); G.gauge = Math.min(1, G.gauge + dt * (vert ? 0.17 : 0.08)); G.stats.roue = Math.max(G.stats.roue, P.whT); const E = G.mission?.et[G.et]; if (E?.k === 'lever' && P.whT >= E.sec) { compteM('lever'); if (G.mode !== 'play') return; } }
  if (P.wh > 0.98 && !P.air && Math.random() < 0.6) fx.emit(P.x - P.dx * 0.9, P.y + 0.1, P.z - P.dz * 0.9, -P.vx * 0.2 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2, -P.vz * 0.2 + (Math.random() - 0.5) * 3, [2.4, 1.3, 0.4], 0.22, 0.35, 9);
  if (P.wh > TROP) { P.vx *= 0.4; P.vz *= 0.4; P.wh = 0.9; P.whV = -1; const i = P.inv; P.inv = 0; crash('roue', true); if (G.mode === 'play') popup('Trop haut !', 'Relâche plus tôt'); P.inv = Math.max(i, P.inv); return; }
  if (P.wh <= 0) { const T = P.whT, v = Math.min(3, -P.whV); P.wh = P.whV = 0; P.bo = 0; P.boK = v / 3; P.whT = 0; if (v > 0.8) { snd.play.land(); shake = Math.max(shake, 0.05 + v * 0.03); for (let k = 0; k < 9; k++) fx.emit(P.x + P.dx * 0.9, P.y + 0.12, P.z + P.dz * 0.9, P.vx * 0.5 + (Math.random() - 0.5) * 5, 1 + Math.random() * 2.2, P.vz * 0.5 + (Math.random() - 0.5) * 5, [2.2, 1.4, 0.5], 0.2, 0.4, 10); } if (T > 0.6) { addScore(Math.min(420, P.whP), `Roue arrière ${T.toFixed(1).replace('.', ',')} s`, T > 3); chain(T > 3 ? 1.2 : 0.6); vib(15); } P.whP = 0; }
}

function moveProps(dt) { for (let i = moving.length - 1; i >= 0; i--) { const o = moving[i]; o.t += dt; o.vy -= 18 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; const h = height(o.x - shore(-o.z)) + 0.15; if (o.y < h) { o.y = h; o.vy = Math.abs(o.vy) * 0.35; o.vx *= 0.6; o.vz *= 0.6; o.sp *= 0.6; } o.rx = o.t < 0.25 ? o.t * 6.2 : 1.55; o.ry += o.sp * dt; setInst(o.mesh, o.i, o.x, o.y, o.z, o.ry, 1, o.rx); o.mesh.instanceMatrix.needsUpdate = true; if (o.t > 3) moving.splice(i, 1); } }

let shopD = 0, shopH = 0; const cp = new THREE.Vector3(), cl = new THREE.Vector3(), look = new THREE.Vector3(0, 0, -1);
function camera(dt, snap) {
  if (G.mode === 'menu' && G.shop) { const w = innerWidth > 820, t = P.h + 0.95 + Math.sin(G.t * 0.35) * 0.75, tt = rayon === 'casque', D = tt ? 1.75 : rayon === 'tenue' ? 2.9 : 3.5, H = tt ? 1.50 : rayon === 'tenue' ? 1.15 : 0.80, dx = Math.sin(t), dz = -Math.cos(t) , e = 1 - Math.exp(-6 * dt); shopD = shopD ? shopD + (D - shopD) * e : D; shopH = shopH ? shopH + (H - shopH) * e : H; const k = shopD * (w ? 1 : 1.25), cx = P.x + P.dx * (tt ? 0 : -0.1), cz = P.z + P.dz * (tt ? 0 : -0.1); cam.position.set(cx - dx * k, P.y + shopH + 0.35, cz + dz * k); look.set(cx, P.y + shopH, cz); cam.lookAt(look); cam.fov = 42; cam.setViewOffset(innerWidth, innerHeight, w ? -innerWidth * 0.19 : 0, w ? 0 : innerHeight * 0.23, innerWidth, innerHeight); return; }
  if (cam.view?.enabled) cam.clearViewOffset();
  if (G.mode === 'menu') { const a = G.t * 0.09 + 2.45, ry = angle(12); cam.position.set(P.x + Math.sin(ry + a * 0 + 0.62 + Math.sin(G.t * 0.12) * 0.18) * -5.2, P.y + 1.65, P.z - Math.cos(ry + 0.62 + Math.sin(G.t * 0.12) * 0.18) * -5.2 - 1.2); const w = innerWidth > 820; look.set(P.x + (w ? 0.2 : 0), P.y + (w ? 1.35 : -0.9), P.z - (w ? 3.0 : 0)); cam.lookAt(look); cam.fov = w ? 52 : 62; cam.updateProjectionMatrix(); return; }
  let d = P.h - camH; d = Math.atan2(Math.sin(d), Math.cos(d)); camH += d * (snap ? 1 : 1 - Math.exp(-(G.drift > 0 ? 3 : 5.2) * dt)); const q = P.v / 30, L = 5.6 + q * 1.5 - P.wh * 0.9, port = cam.aspect < 0.8 ? 1.25 : 1; cp.set(P.x + Math.sin(camH) * L * port, P.y + 2.7 + q * 0.4 - P.wh * 1.15 + (port > 1 ? 1 : 0), P.z + Math.cos(camH) * L * port); const r = cp.x - shore(-cp.z); if (r < -203.4) cp.x += -203.4 - r; const gh = height(cp.x - shore(-cp.z)) + 0.7; if (cp.y < gh) cp.y = gh; if (snap) cam.position.copy(cp); else { cam.position.x = damp(cam.position.x, cp.x, 16, dt); cam.position.z = damp(cam.position.z, cp.z, 16, dt); cam.position.y = damp(cam.position.y, cp.y, 7, dt); }
  cl.set(P.x - Math.sin(camH) * 5, P.y + 1.5, P.z - Math.cos(camH) * 5); if (snap) look.copy(cl); else { look.x = cl.x; look.z = cl.z; look.y = damp(look.y, cl.y, 9, dt); } cam.lookAt(look); if (shake > 0 && !calm) { cam.position.x += (Math.random() - 0.5) * shake * 0.6; cam.position.y += (Math.random() - 0.5) * shake * 0.5; cam.rotation.z += (Math.random() - 0.5) * shake * 0.05; } shake = Math.max(0, shake - dt * 1.8); const f = 62 + (calm ? 0 : q * 9 + (P.turbo > 0 ? 9 : 0) + P.wh * 7); cam.fov = damp(cam.fov, f, 5, dt); cam.updateProjectionMatrix();
}
function pose(dt, I) {
  const S = scoot; S.group.position.set(P.x, P.y, P.z); S.group.rotation.y = P.h; const t = I.st * clamp(P.v / 16, 0, 1) * (G.drift > 0 ? 0.62 : 0.42); P.lean = damp(P.lean, t, 8, dt); S.tilt.rotation.z = -P.lean + Math.sin(G.t * 34) * P.wob * 0.16; S.tilt.rotation.y = G.drift > 0 ? -P.lean * 0.55 : 0; const pt = P.air ? clamp(P.vy * 0.045, -0.35, 0.4) : clamp(P.vy * 0.05, -0.25, 0.3); P.tx = damp(P.tx, pt + (P.turbo > 0 && !P.air && P.wh < 0.1 ? 0.1 : 0), 9, dt); S.tilt.rotation.x = P.tx + P.wh - (P.bo < 0.7 ? Math.abs(Math.sin(P.bo * 13)) * Math.exp(-P.bo * 6) * 0.10 * P.boK : 0); S.pose(P.lean * 1.9, clamp((P.v - 24) / 14, 0, 1) * (P.turbo > 0 ? 1 : 0.5)); for (const w of S.wheels) w.rotation.x -= P.v * dt / spec.R; { const c = Math.cos(P.wh), q = Math.sin(P.wh), zr = S.wheels[1].position.z, R = spec.R; S.tilt.position.set(0, (G.mode === 'play' ? Math.sin(G.t * 40) * 0.006 : 0) + R - (R * c - zr * q), zr - (R * q + zr * c)); } S.group.visible = P.inv <= 0 || G.mode !== 'play' || Math.floor(G.t * 14) % 2 === 0;
  beam.position.set(P.x + P.dx * 8.5, height(P.r + P.dx * 6) + 0.16, P.z + P.dz * 8.5); beam.rotation.y = P.h; beam.visible = false; spot.intensity = THREE.MathUtils.smoothstep(G.night, 0.3, 0.65) * 260; spot.position.set(P.x + P.dx * 0.8, P.y + 1.05, P.z + P.dz * 0.8); spot.target.position.set(P.x + P.dx * 14, P.y - 0.4 + P.wh * 9, P.z + P.dz * 14);
}

const eye = { x: 0, z: 0, dx: 0, dz: -1 }, cd = new THREE.Vector3(); let last = performance.now(), acc = 0, slowT = 0, fpsN = 0; const DT = 1 / 90;
function tick(dt, bot) {
  G.t += dt; uni.uTime.value = G.t; const I = bot || ((G.mode === 'play') ? input() : { st: 0, th: 0, br: 0, dr: false, tb: false });
  if (G.mode === 'count') { const a = Math.ceil(G.count); G.count -= dt; const b = Math.ceil(G.count); if (b !== a) { if (b > 0 && b < 4) { put('count', String(b)); snd.play.go(); } if (b === 0) { put('count', 'Yallah !'); snd.play.start(); G.mode = 'play'; setTimeout(() => put('count', ''), 700); } } }
  if (G.mode === 'pause') return; if (G.mode === 'play') { acc += dt; while (acc >= DT && G.mode === 'play') { step(DT, I); acc -= DT; } } else if (G.mode === 'over') { P.vx *= 0.96; P.vz *= 0.96; P.x += P.vx * dt; P.z += P.vz * dt; P.v = Math.hypot(P.vx, P.vz); }
  G.night = damp(G.night, G.mode === 'menu' ? 0.62 : nightAt(G.time), G.mode === 'play' ? 3 : 2, dt); world.setNight(G.night, P.x, P.z); if (bloom) bloom.strength = 0.10 + 0.26 * THREE.MathUtils.smoothstep(G.night, 0.3, 0.9); scene.userData.s = P.s; { const e = amb.update(dt, G, P, cam), t = G.mission ? chronoM() : e && G.mode !== 'menu' ? e.t : ''; put('etat', t); $('etat').hidden = !t; $('etat').classList.toggle('on', !G.mission && !!e?.on); }
  cam.getWorldDirection(cd); eye.x = cam.position.x; eye.z = cam.position.z; eye.dx = cd.x; eye.dz = cd.z; traffic.update(dt, P, (1 + lvl() * 0.035) * (amb.avantFtour ? 1.12 : 1), eye); for (const c of traffic.cars) if (c.honk) { c.honk = 0; if (Math.random() < 0.012 && G.mode === 'play') snd.play.honk(); } people.update(dt, G.t, P, p => { if (G.mode === 'play') { say('Un passant', pick2(SAY.scare)); } }, eye); cats.update(dt, G.t, P, (c, d) => { if (G.mode === 'play') { snd.play.meow(); addScore(60, 'Chat évité'); } }); gulls(G.t); moveProps(dt); { const v = souv.update(dt, G.t, P, G, amb.id); if (v?.pris) trouve(v.pris); else if (v?.pres) { tip('Quelque chose brille, tout près…', 3); snd.play.go(); } } fx.update(dt); pose(dt, I);
  for (const p of pickups) { const d = Math.abs(p.z - P.z); if (d < 260) setInst(p.m, p.i, p.x, p.off > 0 ? -50 : p.y + Math.sin(G.t * 3 + p.i) * 0.1, p.z, G.t * 1.6 + p.i * 0.4, p.kind === 'the' ? 1.1 : 0.95); p.m.instanceMatrix.needsUpdate = true; }
  if (!beacon.visible) put('dist', ''); if (beacon.visible) { const s = 1 + Math.sin(G.t * 5) * 0.06; beacon.ring.scale.set(s, s, 1); const dx = G.target.x - P.x, dz = G.target.z - P.z, d = Math.hypot(dx, dz); arrow.position.set(P.x, P.y + 3.05 + Math.sin(G.t * 5) * 0.06, P.z); arrow.rotation.y = Math.atan2(-dx, -dz); bm.opacity = clamp(d / 14, 0.15, 0.55); put('dist', `${Math.round(d)} m`); if (client.visible) { client.rotation.y = Math.atan2(-(P.x - client.position.x), -(P.z - client.position.z)); client.position.y = height(G.target.r); foodSprite.visible = true; foodSprite.position.set(client.position.x, client.position.y + 3.0, client.position.z); const q = clamp(d * 0.035, 1.6, 7); foodSprite.scale.set(q, q, 1); foodSprite.position.y += q * 0.3; } else foodSprite.visible = false; }
  people.client(client.visible ? client.k : -1, client.position.x, client.position.y, client.position.z, client.rotation.y, G.t); renderer.toneMappingExposure = low ? 0.95 : 1.3; lights(G.night); world.updateEnv(renderer, G.night); world.localLights(P.x, P.z, G.night); world.grass(P.x, P.z);
  if (fwk > 0) { fwk -= dt; if (Math.random() < dt * 2.4) { const x = P.x + P.dx * 90 + (Math.random() - 0.5) * 90, z = P.z + P.dz * 90 + (Math.random() - 0.5) * 90; const c = pick2([['#ffcf33', '#fff0b0'], ['#ff5a3c', '#ffb08a'], ['#4fe0c0', '#d8fff2'], ['#8f8cff', '#e0dcff']]); fx.burst(70, x, 38 + Math.random() * 18, z, 17, colr(c).map(q => q.map(v => v * 2.4)), 1.5, 1.7, 7); snd.play.boom(); } }
  camera(dt, G.mode === 'count' && G.count > 3.1); snd.engine(P.v + P.wh * 7, I.th, G.drift > 0, G.mode === 'play');
  if (G.mode === 'play' || G.mode === 'count') { const c = Math.max(0, G.clock); put('clock', c < 10 ? c.toFixed(1).replace('.', ',') : String(Math.ceil(c))); $('clock').classList.toggle('low', c < 10); put('score', fmt(G.score)); put('mult', `x${G.mult}`); sty('combo', '--k', (G.chainT / 7).toFixed(2)); $('combo').classList.toggle('hot', G.mult > 1); sty('turbo', '--k', G.gauge.toFixed(2)); $('turbo').classList.toggle('full', G.gauge > 0.98); sty('card', '--k', G.order ? clamp(G.order.t / G.order.t0, 0, 1).toFixed(2) : '0'); put('kmh', String(Math.round(P.v * 3.1))); drawMap(); const q = P.wh > 0.05 && G.mode === 'play'; if ($('equi').hidden === q) $('equi').hidden = !q; if (q) { sty('equi', '--a', clamp(P.wh / TROP, 0, 1).toFixed(3)); $('equi').classList.toggle('ok', Math.abs(P.wh - EQ) < 0.28); $('equi').classList.toggle('mal', P.wh > EQ + 0.28); } }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on'); if (tipT > 0 && (tipT -= dt) <= 0) $('tip').classList.remove('on');
}
const draw = () => composer ? composer.render() : renderer.render(scene, cam);
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 0.05); tick(dt); draw();
  if (raw < 0.2 && G.mode === 'play') { slowT += raw; fpsN++; if (slowT > 2.5) { const f = fpsN / slowT; slowT = fpsN = 0; if (f < 42) { if (ratio > 1.05) { ratio = Math.max(1, ratio - 0.3); resize(); } else if (sp?.ao) { sp.ao = false; } else if (composer) { composer = null; bloom = sp = grade = null; resize(); } else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; world.sun.castShadow = false; } else if (ratio > 0.65) { ratio -= 0.15; resize(); } } } }
}
const souv = makeSouvenirs(scene, world, save); dorer(scene); amb = makeAmbiances({ scene, world, people, traffic, fx, snd, low, say, popup, tip, feu: fireworks }); rival = makeRival(scene); G.vole = o => moving.push(o); window.tangerExpress = { souv, album, histoire, brief, finM, CHAP1, boutique, classement, amb, rival, save, people, scene, world, renderer, G, P, tick, draw, start, over, menu, STANDS, traffic, cam, step };
menu(); $('load').remove();
if (!location.hash.includes('test')) requestAnimationFrame(frame);
