// Tanger Express — le decor : corniche, plage, ville, mer, ciel.
// Repere : s = distance le long de la corniche (vers la medina), r = distance laterale
// a partir du bord de l'eau (negatif = terre). La mer est a droite quand on roule vers la medina.
import * as THREE from 'three';
import { A, uni, pbr, plain, facade } from './assets.js';
import { batir, bornes, carte, relief, points, malabata, quai, ville, lum } from './ville.js';

export const S_MIN = -390, S_MAX = 728;
export const CUBES = [-28, 95, 215, 335, 455];
export const ROAD = { lanes: [[-174.8, 1], [-178.9, 1], [-182.7, 1], [-187, -1], [-190.7, -1], [-194.5, -1]], a: -197, b: -172.5 };

export function shore(s) {
  const a = Math.max(0, Math.min(s, 760)), b = Math.min(s, 0);
  return 0.0005 * a * a + 0.00022 * b * b;
}
export const slope = s => (shore(s + 1) - shore(s - 1)) / 2;
export const angle = s => -Math.atan(slope(s));               // rotation.y pour regarder vers la medina
export const wx = (r, s) => shore(s) + r;
export function height(r) {
  if (r > 0) return -0.05 * Math.min(r, 60);
  if (r > -110) return 1.9 * Math.pow(-r / 110, 0.8);
  if (r > -120) return 1.9 + 0.5 * (-110 - r) / 10;
  if (r > -171) return 2.4;
  if (r > -173) return 2.4 - 0.2 * (-171 - r) / 2;
  if (r > -196) return 2.2;
  if (r > -198) return 2.2 + 0.15 * (-196 - r) / 2;
  return 2.35;
}
export function surface(r) {
  if (r > -1) return 'eau';
  if (r > -112) return 'sable';
  if (r > -124) return 'herbe';
  if (r > -166) return 'pave';
  if (r > -172) return 'herbe';
  return 'route';
}

let seed = 7;
export const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const U = (a, b) => a + rnd() * (b - a);
export const pick = a => a[Math.floor(rnd() * a.length)];

export { uni };

const SKY = `
uniform float uTime, uNight; uniform vec3 uSun;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 rmp(float h,vec3 a,float p1,vec3 b,float p2,vec3 c,float p3,vec3 d,float p4,vec3 e){ vec3 r=mix(a,b,smoothstep(0.,p1,h)); r=mix(r,c,smoothstep(p1,p2,h)); r=mix(r,d,smoothstep(p2,p3,h)); return mix(r,e,smoothstep(p3,p4,h)); }
vec3 skyBase(vec3 d){
  float y=max(d.y,0.), h=sqrt(y); float t=dot(normalize(d.xz+1e-4),vec2(-.80,-.60)); float w=smoothstep(-.35,1.,t);
  vec3 f=rmp(h,vec3(.115,.105,.135),.20,vec3(.105,.115,.180),.40,vec3(.058,.090,.180),.65,vec3(.028,.055,.140),1.,vec3(.012,.028,.090));
  vec3 c=rmp(h,vec3(.95,.22,.03),.17,vec3(.80,.27,.07),.31,vec3(.32,.22,.165),.45,vec3(.120,.142,.195),.75,vec3(.035,.070,.155));
  vec3 r=mix(f,c,w)*(1.+pow(max(t,0.),5.)*.5*exp(-y*7.)); return r*mix(1.25,.62,smoothstep(.6,.88,uNight));
}
`;

export class Geo {                                            // petites boites fusionnees
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.u = []; }
  tri(a, b, c, col, e = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); for (const q of [a, b, c]) { if (ay > ax && ay > az) this.u.push(q[0], q[2]); else if (ax > az) this.u.push(q[2], q[1]); else this.u.push(q[0], q[1]); this.p.push(q[0], q[1], q[2]); this.n.push(x, y, z); this.c.push(col[0], col[1], col[2]); this.e.push(e); }
  }
  quad(a, b, c, d, col, e) { this.tri(a, b, c, col, e); this.tri(a, c, d, col, e); }
  // boite centree en x,z ; y0 -> y1 ; rotation ry ; toit d'une autre couleur
  box(x, y0, z, w, h, d, col, e = 0, ry = 0, top = null) {
    const co = Math.cos(ry), si = Math.sin(ry), P = (a, b, y) => [x + a * co + b * si, y, z - a * si + b * co];
    const X = w / 2, Z = d / 2, y1 = y0 + h;
    const a = [P(-X, Z, y0), P(X, Z, y0), P(X, -Z, y0), P(-X, -Z, y0)], b = [P(-X, Z, y1), P(X, Z, y1), P(X, -Z, y1), P(-X, -Z, y1)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(a[i], a[j], b[j], b[i], col, e); }
    this.quad(b[0], b[1], b[2], b[3], top || col, top ? -1 : e);
  }
  cone(x, y0, z, h, r0, r1, col, e = 0, n = 8, col2 = null) { if (n > 5) n = Math.max(n, 14);
    const R = (r, k, y) => [x + r * Math.cos(k / n * 6.2832), y, z - r * Math.sin(k / n * 6.2832)];
    for (let k = 0; k < n; k++) {
      const c = col2 && k % 2 ? col2 : col;
      { const i0 = this.n.length; this.quad(R(r0, k, y0), R(r0, k + 1, y0), R(r1, k + 1, y0 + h), R(r1, k, y0 + h), c, e); if (n > 5) { const sl = (r0 - r1) / h, l = Math.hypot(1, sl); for (let i = i0; i < this.n.length; i += 3) { const px = this.p[i] - x, pz = this.p[i + 2] - z, q = Math.hypot(px, pz) || 1; this.n[i] = px / q / l; this.n[i + 1] = sl / l; this.n[i + 2] = pz / q / l; } } }
      this.tri([x, y0 + h, z], R(r1, k, y0 + h), R(r1, k + 1, y0 + h), c, e);
    }
  }
  sphere(x, y, z, r, col, e = 0, sy = 1, n = 12) { const P = (i, j) => { const t = Math.PI * i / n, a = 2 * Math.PI * j / (n * 2); return [Math.sin(t) * Math.cos(a), Math.cos(t), -Math.sin(t) * Math.sin(a)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], k = this.n.length; this.quad(...q.map(v => [x + v[0] * r, y + v[1] * r * sy, z + v[2] * r]), col, e); [0, 1, 2, 0, 2, 3].forEach((m, w) => { for (let c = 0; c < 3; c++) this.n[k + w * 3 + c] = q[m][c]; }); } }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aE', new THREE.Float32BufferAttribute(this.e, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u.map(v => v / (this.scale || 2)), 2));
    return g;
  }
}
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export const litMat = (o = {}) => plain({ side: o.double ? THREE.DoubleSide : THREE.FrontSide, rough: o.rough, metal: o.metal, coat: o.coat });

function strip(prof, col, s0, s1, ds, sc = 4) {                       // ruban qui suit la baie
  const p = [], n = [], c = [], u = [], ar = [], idx = [], N = prof.length; let row = 0;
  for (let s = s0; s <= s1 + 0.01; s += ds, row++) for (let i = 0; i < N; i++) {
    const [r, h] = prof[i]; p.push(wx(r, s), h ?? height(r), -s); n.push(0, 1, 0); u.push(wx(r, s) / sc, -s / sc); ar.push(r);
    const q = col(r, s); c.push(q[0], q[1], q[2]);
    if (row && i) { const a = (row - 1) * N + i - 1, b = row * N + i - 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(ar, 1)); g.setIndex(idx); return g;
}
const SCALE = { sable: 9, herbe: 3.4, pave: 3.8, route: 6 };
const groundMat = (kind, o = {}) => pbr(kind, { tile: kind !== 'pave', ...o });

export function signTexture(text, bg, fg, w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(9, 9, w - 18, h - 18);
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = h * 0.52; do { x.font = `${f}px Bungee, Impact, sans-serif`; f -= 2; } while (x.measureText(text).width > w - 50);
  x.fillText(text, w / 2, h / 2 + 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
export function setInst(mesh, i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
  E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M4.compose(V.set(x, y, z), Q, SC.set(s, s, s)); mesh.setMatrixAt(i, M4);
}

// grille de collision
export class Grid {
  constructor(c = 8) { this.c = c; this.m = new Map(); }
  k(x, z) { return Math.floor(x / this.c) * 4096 + Math.floor(z / this.c); }
  add(o) { const k = this.k(o.x, o.z); (this.m.get(k) || this.m.set(k, []).get(k)).push(o); }
  near(x, z, f) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = this.m.get(this.k(x + i * this.c, z + j * this.c)); if (a) for (const o of a) f(o); } }
}

function hillMat() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = sh => { sh.uniforms.tG = { value: A.tex.herbe_c }; sh.uniforms.tS = { value: A.tex.sable_c }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform sampler2D tG,tS;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 a=texture2D(tG,vP.xz/60.).rgb*1.3, b=texture2D(tS,vP.xz/90.).rgb; float k=texture2D(tS,vP.xz/700.).r; diffuseColor.rgb*=mix(a*vec3(1.2,1.1,1.),b,smoothstep(.45,.62,k))*1.5; }'); }; return m; }
export const STANDS = [
  { s: -330, name: 'CHEZ BA HMED' }, { s: -170, name: 'MSEMEN EXPRESS' }, { s: 28, name: 'ATAY DU DETROIT' }, { s: 160, name: 'SARDINES HASSAN' },
  { s: 285, name: 'LALLA ZOHRA' }, { s: 400, name: 'JUS DU PORT' }, { s: 560, name: 'LE PETIT SOCCO' },
];

export function createWorld(scene, low) {
  const solids = new Grid(), props = [], propGrid = new Grid(), lm = litMat({ rough: 0.55 }), mWood = pbr('bois', { rough: 1 }), mStone = pbr('pierre'), mWall = pbr('enduit'), W = { solids, props, propGrid };
  const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = sh; scene.add(o); return o; };
  const inst = (g, m, n, sh = true) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };

  const signs = W.signs = [], sign = (t, c) => { const x = signTexture(t, c, '#fff6e0'), q = new THREE.MeshStandardMaterial({ map: x, emissiveMap: x, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.45 }); signs.push(q); return q; };
  // --- ciel
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vD;' + SKY + `
    void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float n=uNight; float sd=max(dot(d,uSun),0.);
      vec2 q=d.xz/(max(d.y,.02)+.16)*1.15+vec2(uTime*.008,0.); vec2 wq=q+.35*vec2(fbm(q*1.3),fbm(q*1.3+5.2)); float den=fbm(wq*vec2(1.,1.5)); float cl=smoothstep(.47,.74,den)*smoothstep(.01,.13,d.y);
      vec2 ls=normalize(uSun.xz+1e-3)*.16; float den2=fbm((wq+ls)*vec2(1.,1.5)); float lit=clamp(.62+(den-den2)*3.2,0.,1.25); float a5=smoothstep(0.,.5,n), b5=smoothstep(.5,1.,n)*.0; float tw=smoothstep(-.35,1.,dot(normalize(d.xz+1e-4),vec2(-.80,-.60)));
      vec3 cHi=mix(vec3(.10,.10,.15),vec3(.66,.24,.11),tw*(1.-smoothstep(.15,.6,d.y)*.7)), cLo=mix(vec3(.045,.055,.095),vec3(.20,.12,.13),tw); vec3 cc=mix(cLo,cHi,lit)*mix(1.2,.62,smoothstep(.6,.88,n)); c=mix(c,cc,cl*.62);
      float up=smoothstep(-.09,.0,uSun.y); vec3 sc=mix(vec3(1.,.95,.82),vec3(1.,.52,.20),smoothstep(0.,.5,n));
      c+=sc*(smoothstep(.99985,.99993,sd)*40.*(1.-cl*.8)+pow(sd,1400.)*5.+pow(sd,60.)*.42+pow(sd,8.)*.16)*up;
      vec3 md=normalize(vec3(-.35,.42,-.85)); float m=0.; float night=smoothstep(.6,1.,n); c+=vec3(1.,.96,.85)*(m*1.3+0.+0.)*night;
      vec2 sq=d.xz/(max(d.y,0.)+.35)*170., sp=floor(sq); float sh=h21(sp); float st=step(.985,sh)*smoothstep(.16,.03,length(fract(sq)-.5+(vec2(h21(sp+1.),h21(sp+2.))-.5)*.5))*night*smoothstep(.05,.3,d.y)*(1.-cl); c+=st*(.35+.65*h21(sp+9.))*(.75+.25*sin(uTime*2.+sh*4000.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky); W.sky = sky;

  // --- mer
  {
    const p = [], a = [], idx = [], rs = [-5, 0, 4, 8, 14, 22, 34, 50, 80, 130, 220, 400, 800, 1700, 3600], ss = [];
    for (let s = -2600; s < -500; s += 300) ss.push(s); for (let s = -500; s <= 770; s += 10) ss.push(s); for (let s = 1000; s < 3800; s += 400) ss.push(s);
    ss.forEach((s, i) => rs.forEach((r, j) => { p.push(wx(r, Math.max(s, -600)), 0.02, -s); a.push(r); if (i && j) { const N = rs.length, A = (i - 1) * N + j - 1, B = i * N + j - 1; idx.push(A, A + 1, B + 1, A, B + 1, B); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { ...uni, tN: { value: A.tex.eau_n }, tF: { value: A.tex.ecume } }, vertexShader: 'attribute float aR; varying float vR; varying vec3 vP; void main(){ vR=aR; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying float vR; varying vec3 vP; uniform sampler2D tN, tF;' + SKY + `
      vec2 nw(vec2 p){ return texture2D(tN,p).rg*2.-1.; }
      void main(){ vec3 e=cameraPosition-vP; float L=length(e); e/=L; float t=uTime; vec2 p=vP.xz; float a=smoothstep(0.,.5,uNight), b=smoothstep(.5,1.,uNight);
        float near=1.-smoothstep(20.,240.,L), mid=1.-smoothstep(200.,1400.,L), calm=smoothstep(0.,14.,vR)*.75+.25;
        vec2 g=nw(p*.011+vec2(t*.006,t*.004))*.42*mid+nw(p*.043+vec2(-t*.013,t*.011))*.40*mid+(nw(p*.17+vec2(t*.03,-t*.024))*.34+nw(p*.41+vec2(-t*.05,t*.04))*.18)*near; g*=calm*.62;
        // houle qui casse
        float w=(vn(p*.045)-.5)*9.+(vn(p*.21)-.5)*2.; float ph=(vR+w+t*1.35)/8.5; float f1=fract(ph); float amp=(1.-smoothstep(9.,34.,vR))*smoothstep(-.5,3.,vR); float face=smoothstep(.72,.98,f1)*(1.-smoothstep(.98,1.,f1)); g.x-=face*amp*1.1;
        vec3 n=normalize(vec3(g.x,1.,g.y)); vec3 r=reflect(-e,n); r.y=abs(r.y)+.01; float nv=max(dot(n,e),0.); float f=.02+.98*pow(clamp(1.-nv,0.,1.),5.); f=min(f,.86-.25*near);
        vec3 deep=.42*mix(mix(vec3(.004,.075,.135),vec3(.012,.035,.075),a),vec3(.0012,.004,.011),b), sh=.42*mix(mix(vec3(.06,.40,.40),vec3(.13,.17,.20),a),vec3(.010,.022,.032),b), sand=.42*mix(mix(vec3(.50,.40,.24),vec3(.28,.17,.11),a),vec3(.025,.02,.018),b);
        vec3 c=mix(sand,sh,smoothstep(.0,7.,vR)); c=mix(c,deep,smoothstep(5.,60.,vR+w)); c*=.78+.5*vn(p*.02+t*.02)*calm; c+=sh*face*amp*.55;
        vec3 sk=skyBase(r); c=mix(c,sk,f);
        float sd=max(dot(r,uSun),0.); c+=mix(vec3(1.,.95,.85),vec3(1.25,.52,.18),a)*(pow(sd,900.)*26.+pow(sd,120.)*1.1)*smoothstep(-.09,.03,uSun.y);
        float md=max(dot(r,normalize(vec3(-.35,.42,-.85))),0.); 
        c+=vec3(1.,.55,.22)*b*pow(max(0.,1.-vR/260.),2.)*.05*(.5+g.x*4.);
        vec2 fp=p*.13; float ft=texture2D(tF,fp+vec2(t*.012,0.)).r, ft2=texture2D(tF,fp*2.3-vec2(0.,t*.017)).r; float tr=pow(1.-f1,2.6)*amp; float crest=smoothstep(.90,.97,f1)*amp;
        float foam=smoothstep(.55,1.15,ft*1.1+ft2*.45+tr*1.15-.42)*smoothstep(.05,.5,tr+.12*amp)*.85+crest*(.55+.6*ft2);
        float sw=sin(t*.55+p.y*.035)*1.1+sin(t*.31+p.y*.013)*.7; float ed=vR+sw+(ft-.4)*1.8; foam=max(foam,(1.-smoothstep(.15,1.1,ed))*(.25+.75*ft2)); foam=clamp(foam,0.,1.);
        vec3 fc=.40*mix(mix(vec3(.95,.97,.98),vec3(.80,.72,.74),a),vec3(.10,.11,.15),b); c=mix(c,fc,foam);
        c=mix(c,skyBase(vec3(-e.x,.03,-e.z)),smoothstep(700.,3600.,L)*.8);
        float al=smoothstep(-.9,.35,vR+sw*.6+.4);
        gl_FragColor=vec4(c,max(al,foam));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; scene.add(m);
  }

  // --- sols
  const one = [1, 1, 1], sable = [1.10, 1.12, 1.14], herbe = [1.12, 0.92, 0.80], pave = [1.08, 1.07, 1.06], bande = [0.60, 0.50, 0.45], route = one, trot = [1.0, 0.98, 0.96];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const sandR = [-114]; for (let r = -108; r < -6; r += 6) sandR.push(r); sandR.push(-6, -4, -2, 0, 3, 9, 30);
  add(strip(sandR.map(r => [r]), () => sable, -700, 780, 5, SCALE.sable), groundMat('sable', { shore: true, ns: 1.1 }), false);
  { const g = strip([[-124], [-120], [-117], [-110]], () => herbe, -700, 760, 5, SCALE.herbe), p = g.attributes.position;
    for (let i = 3; i < p.count; i += 4) { const s = -p.getZ(i), o = 3 * Math.sin(s * 0.035) + 2 * Math.sin(s * 0.083); p.setX(i, p.getX(i) + o); p.setY(i, height(-110 + o) + 0.05); }
    add(g, groundMat('herbe'), false); }
  { const pr = [[-172], [-166.1], [-166]]; add(strip([[-171.6, 2.45], [-166, 2.45]], () => herbe, -700, 760, 5, SCALE.herbe), groundMat('herbe'), false);
    const cols = [-166]; for (let r = -160; r <= -124; r += 6) { cols.push(r - 0.9, r - 0.89, r, r + 0.01); } cols.push(-124);
    const cc = r => { const k = (r + 160.9 + 600) % 6; return k > -0.001 && k < 0.905 && k >= 0.005 ? bande : pave; };
    add(strip(cols.sort((a, b) => a - b).map(r => [r, 2.4]), cc, -700, 760, 5, SCALE.pave), groundMat('pave'), false); }
  add(strip([[-198, 2.2], [-171.6, 2.2]], () => [1.32, 1.24, 1.14], -700, 780, 5, SCALE.route), groundMat('route', { env: 0.6 }), false);
  add(strip([[-240, 2.35], [-197, 2.35], [-196.9, 2.2]], () => trot, -700, 780, 5, SCALE.pave), groundMat('pave'), false);
  add(strip([[-171.6, 2.2], [-171.55, 2.46], [-171.2, 2.46]], () => one, -700, 760, 5, 2), mWall, false);
  { const g = new Geo(), w = rgb('#f3efe4'), y = rgb('#f0b429'), ln = (r, l, st, c, wd = 0.2) => { for (let s = -690; s < 755; s += st) { const a = wx(r, s), b = wx(r, s + l); g.quad([a, 2.225, -s], [a + wd, 2.225, -s], [b + wd, 2.225, -s - l], [b, 2.225, -s - l], c, 0.03); } };
    ln(-173.2, 5, 5, w); ln(-196.6, 5, 5, w); ln(-184.6, 5, 5, y); ln(-185.1, 5, 5, y); for (const r of [-177, -180.8, -188.8, -192.6]) ln(r, 3.5, 9, w);
    W.crossings = [-210, -20, 150, 340, 520]; for (const s of W.crossings) for (let k = 0; k < 12; k++) { const x = wx(-174 - k * 2, s); g.quad([x - 0.5, 2.23, -s + 2], [x + 0.5, 2.23, -s + 2], [x + 0.5, 2.23, -s - 2], [x - 0.5, 2.23, -s - 2], w, 0.03); }
    add(g.build(), lm, false); }

  // --- jardins (sud) : pelouses arrondies
  const lawns = []; { const p = []; const lawn = (cx, cs, w, h) => { lawns.push([cx, cs, w, h]); const R = 5, pts = [];
    for (const [a0, sx, sy] of [[0, 1, 1], [90, -1, 1], [180, -1, -1], [270, 1, -1]]) for (let k = 0; k < 6; k++) { const a = (a0 + k * 18) * Math.PI / 180; const s = cs + sy * (h / 2 - R) + R * Math.sin(a); pts.push([wx(cx + sx * (w / 2 - R) + R * Math.cos(a), s), 2.44, -s]); }
    for (let k = 0; k < pts.length; k++) p.push([wx(cx, cs), 2.44, -cs], pts[k], pts[(k + 1) % pts.length]); };
    let s = -395; while (s < -262) { const h = U(26, 40), m = U(-149, -141), a = m - 2.6 + 163, b = -127 - m - 2.6; lawn(-163 + a / 2, s + h / 2, a, h); lawn(-127 - b / 2, s + h / 2, b, h); s += h + 6; }
    
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.flatMap(() => herbe), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(q => [q[0] / 3.4, q[2] / 3.4]), 2)); add(g, groundMat('herbe'), false); W.lawns = lawns; }

  // --- cubes de verre
  { const g = new Geo(), f = new Geo(), v = rgb('#2fb98a'), a = rgb('#dfeee9');
    for (const s of CUBES) { const x = wx(-156, s), z = -s, ry = angle(s), co = Math.cos(ry), si = Math.sin(ry); g.box(x, 2.4, z, 9.2, 12, 9.2, v, 0.05, ry); f.box(x, 2.4, z, 3.2, 11.4, 3.2, rgb('#7f988f'), 0.06, ry);
      for (const i of [-4.65, 0, 4.65]) for (const j of [-4.65, 0, 4.65]) if (i || j) f.box(x + i * co + j * si, 2.4, z - i * si + j * co, 0.26, 12.1, 0.26, a, 0, ry);
      for (const h of [0.1, 3, 6, 9, 12]) for (const q of [-4.65, 4.65]) { f.box(x + q * si, 2.3 + h, z + q * co, 9.5, 0.2, 0.22, a, 0, ry); f.box(x + q * co, 2.3 + h, z - q * si, 0.22, 0.2, 9.5, a, 0, ry); }
      solids.add({ x, z, r: 5.6 }); }
    const gm = litMat({ rough: 0.04, metal: 0.25 }); gm.transparent = true; gm.opacity = 0.42; gm.depthWrite = false; gm.envMapIntensity = 1.6; add(g.build(), gm, false); add(f.build(), litMat({ rough: 0.3, metal: 0.55 })); }

  // --- palmiers : tronc texture, palmes decoupees, balancement au vent
  { const H = 8.6, tg = new THREE.BufferGeometry(); { const p = [], u = [], c = [], ix = [], n = 10, K = 9; for (let k = 0; k <= K; k++) { const q = k / K, r = 0.24 - 0.07 * q + 0.12 * (1 - q) ** 8 + 0.05 * Math.max(0, q - 0.88) * 8, cx = 0.55 * q * q; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; p.push(cx + r * Math.cos(a), H * q, -r * Math.sin(a)); u.push(i / n, q * 4.6); c.push(1.25, 1.2, 1.15); if (k && i) { const A0 = (k - 1) * (n + 1) + i - 1, B0 = k * (n + 1) + i - 1; ix.push(A0, A0 + 1, B0 + 1, A0, B0 + 1, B0); } } } tg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); tg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); tg.setIndex(ix); tg.computeVertexNormals(); }
    const fg = new THREE.BufferGeometry(); { const p = [], u = [], c = [], nn = [], ix = [], NF = low ? 20 : 30; for (let q = 0; q < NF; q++) { const f = q / NF, az = q * 2.399, dx = Math.cos(az), dz = Math.sin(az), dead = f > 0.86; let el = 1.25 - 1.75 * f, x = 0.55 + dx * 0.1, y = H - 0.05, z = dz * 0.1; const K = 6, L = dead ? 2.4 : 3.5, b0 = p.length / 3, tint = dead ? [1.7, 0.95, 0.55] : [1.0 + 0.5 * f, 1.05 + 0.1 * f, 0.9];
        for (let k = 0; k <= K; k++) { const v = k / K, W0 = 0.82, dr = -0.30 - 0.25 * v; for (const e of [-1, 0, 1]) { p.push(x - dz * W0 * e, y + (e ? dr * W0 : 0), z + dx * W0 * e); u.push(0.5 + e * 0.5, 0.98 - v * 0.98); c.push(...tint.map(t => t * (0.62 + 0.45 * v))); const nx = dx * 0.35 - dz * e * 0.4, nz = dz * 0.35 + dx * e * 0.4, l = Math.hypot(nx, 0.85, nz); nn.push(nx / l, 0.85 / l, nz / l); } if (k) for (const e of [0, 1]) { const a = b0 + (k - 1) * 3 + e, b = b0 + k * 3 + e; ix.push(a, a + 1, b + 1, a, b + 1, b); } x += dx * Math.cos(el) * L / K; z += dz * Math.cos(el) * L / K; y += Math.sin(el) * L / K; el -= (dead ? 0.22 : 0.30) + v * 0.06; } }
      fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); fg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); fg.setIndex(ix); }
    const wind = sh => { sh.uniforms.uTime = uni.uTime; sh.uniforms.uVent = uni.uVent; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uVent;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float ph=instanceMatrix[3].x*.3+instanceMatrix[3].z*.21; float k=length(position.xz-vec2(.55,0.)); transformed+=vec3(sin(uTime*1.3+ph),sin(uTime*2.1+ph+position.x)*.6,cos(uTime*1.1+ph))*(.045+uVent*.10*sin(uTime*7.+ph*3.))*k; float ca=instanceMatrix[0].x, sa=instanceMatrix[0].z; transformed+=vec3(-ca,-.35,-sa)*uVent*.30*k; }'); };
    const fm = new THREE.MeshStandardMaterial({ map: A.tex.palme, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.55 }); fm.onBeforeCompile = sh => { wind(sh); sh.uniforms.uSun = uni.uSun; sh.uniforms.uNight = uni.uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun; uniform float uNight;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', '{ float tr=pow(max(dot(normalize(-vViewPosition),normalize((viewMatrix*vec4(uSun,0.)).xyz)),0.),3.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.,.35)*tr*1.3*smoothstep(-.05,.1,uSun.y); }'); };
    const fd = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: A.tex.palme, alphaTest: 0.42, side: THREE.DoubleSide }); fd.onBeforeCompile = wind;
    const P = []; const put = (r, s, k = 1, solid = true) => P.push([r, s, k * U(0.85, 1.2), solid]);
    for (let s = -415; s < 745; s += 14) { put(-169, s); put(-199.6, s + 7, 1, false); }
    for (const [cx, cs, w, h] of lawns) for (let i = 0, n = Math.floor(w * h / 95); i < n; i++) put(cx + U(-w / 2 + 2, w / 2 - 2), cs + U(-h / 2 + 2, h / 2 - 2), U(0.75, 1));
    for (let s = 14; s < 700; s += 28) put(-126.5, s, 0.9);
    const m = inst(tg, pbr('tronc'), P.length), mf = inst(fg, fm, P.length); mf.customDepthMaterial = fd; P.forEach(([r, s, k, sol], i) => { const x = wx(r, s), a = U(0, 6.28); setInst(m, i, x, height(r) - 0.05, -s, a, k); setInst(mf, i, x, height(r) - 0.05, -s, a, k); if (sol) solids.add({ x, z: -s, r: 0.42 }); }); }

  // --- eclairage public + halos au sol (la nuit)
  const halos = [], lamps = W.lamps = [];
  { const g = new Geo(), d = rgb('#33363b'), l = rgb('#ffc478'); g.cone(0, 0, 0, 9, 0.12, 0.07, d, 0, 6); for (const q of [-1, 1]) { g.box(q * 1, 8.9, 0, 2, 0.12, 0.1, d); g.box(q * 1.9, 8.8, 0, 1, 0.14, 0.34, l, 4); }
    const n = []; for (let s = -408; s < 745; s += 28) { n.push([-171.2, s, 1]); n.push([-198.3, s + 14, 0]); } const m = inst(g.build(), lm, n.length);
    n.forEach(([r, s, sol], i) => { const x = wx(r, s); setInst(m, i, x, 2.35, -s, angle(s)); if (sol) solids.add({ x, z: -s, r: 0.3 }); halos.push([x + (sol ? -2.5 : 2.5), 2.27, -s, 10, 1]); lamps.push([x + (sol ? -2 : 2), 8.4, -s, 1]); }); }
  { const g = new Geo(); g.cone(0, 0, 0, 17, 0.2, 0.1, rgb('#e9ecec'), 0, 6); g.box(0, 16.9, 0, 1.9, 0.35, 0.5, rgb('#ffe0ae'), 4); const n = []; for (let s = -370; s < 720; s += 75) n.push(s); const m = inst(g.build(), lm, n.length);
    n.forEach((s, i) => { const x = wx(-104, s); setInst(m, i, x, height(-104), -s, angle(s)); solids.add({ x, z: -s, r: 0.4 }); halos.push([x + 5, height(-98) + 0.12, -s, 20, 0.75]); lamps.push([x + 3, 15, -s, 2.6]); }); }

  // --- objets que l'on peut renverser
  const propType = (geo, list, r, pts, name) => { const m = inst(geo, litMat({ double: true }), list.length); m.receiveShadow = false; list.forEach(([x, y, z, ry = 0], i) => { setInst(m, i, x, y, z, ry); const o = { mesh: m, i, x, y, z, x0: x, y0: y, z0: z, ry, ry0: ry, r, pts, name, hit: false, t: 0 }; props.push(o); propGrid.add(o); }); return m; };
  { const g = new Geo(); g.cone(0, 0, 0, 1.1, 0.13, 0.10, rgb('#3b3f45'), 0, 6); g.cone(0, 1.1, 0, 0.42, 0.17, 0.2, rgb('#ffc67d'), 3, 8); const n = [];
    W.bornes = bornes(CUBES, STANDS); for (const [r, s] of W.bornes) { n.push([wx(r, s), 2.4, -s]); if (r > -153 && r < -140 && Math.round(s) % 3 === 0) lamps.push([wx(r, s), 3.9, -s, 0.35]); }
    for (let s = -392; s < -262; s += 16) if (!STANDS.some(c => Math.abs(c.s - s) < 9)) n.push([wx(-145, s), 2.4, -s]);
    propType(g.build(), n, 0.35, 10, 'borne'); }
  for (const c of ['#d9432f', '#1f6fb2', '#f2b632']) { const g = new Geo(); g.cone(0, 0, 0, 2.3, 0.04, 0.03, rgb('#eee6d6'), 0, 5); g.cone(0, 1.9, 0, 0.65, 1.55, 0.05, rgb(c), 0, 12, rgb('#f7f1e4')); g.box(0.95, 0.22, 0.1, 0.6, 0.08, 1.8, rgb('#f7f1e4')); g.box(0.95, 0, 0.1, 0.5, 0.22, 1.3, rgb('#b98a57'));
    const n = []; for (const cs of [-270, -110, 60, 190, 330, 480, 620]) for (let i = 0; i < 6; i++) { const r = U(-40, -14), s = cs + U(-26, 26); n.push([wx(r, s), height(r) - 0.05, -s, U(0, 6.28)]); } propType(g.build(), n, 1.1, 15, 'parasol'); }
  { const g = new Geo(); const wd = rgb('#b98a55'); g.box(0, 0, 0, 0.88, 0.04, 0.58, wd); for (const h of [0.04, 0.2, 0.36]) { for (const q of [-0.3, 0.3]) g.box(0, h, q, 0.92, 0.12, 0.025, wd); for (const q of [-0.45, 0.45]) g.box(q, h, 0, 0.025, 0.12, 0.6, wd); } for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) g.sphere(i * 0.17 - 0.34, 0.47 + ((i + j) % 2) * 0.05, j * 0.18 - 0.18, 0.092, rgb((i * j) % 3 ? '#f58a1c' : '#e8771a'), 0, 0.94, 6); const n = [];
    for (const { s } of STANDS) for (const [a, b] of [[-3.2, 3.8], [-2.2, 4.6], [3.4, -3.6]]) n.push([wx(-131 + a, s + b), 2.4, -s - b, U(0, 3)]); propType(g.build(), n, 0.6, 20, 'cageot'); }
  { const g = new Geo(); g.cone(0, 0.7, 0, 0.06, 0.5, 0.5, rgb('#f4efe4'), 0, 10); g.cone(0, 0, 0, 0.7, 0.05, 0.05, rgb('#444'), 0, 5); for (const q of [-0.85, 0.85]) { g.box(q, 0.4, 0, 0.42, 0.06, 0.42, rgb('#1f8f8a')); g.box(q * 1.22, 0.45, 0, 0.05, 0.5, 0.42, rgb('#1f8f8a')); g.box(q, 0, 0, 0.3, 0.4, 0.3, rgb('#555')); }
    const n = []; for (let s = -380; s < 700; s += 17) if (rnd() < 0.7) n.push([wx(-201.8, s), 2.35, -s, U(0, 3)]); propType(g.build(), n, 1, 20, 'table'); }

  // --- tremplins
  W.ramps = []; { const g = new Geo(), b1 = rgb('#c98d4e'), b2 = rgb('#a9703a'), wl = 5.5, L = 9, H = 2.3;
    for (const [r, s, d] of [[-60, -300, 0], [-36, -200, 0.5], [-70, -90, 3.14], [-134, -8, 0], [-60, 20, 0], [-34, 130, 0], [-80, 175, 3.14], [-136, 188, 0], [-55, 270, 0], [-32, 372, 0.3], [-136, 372, 3.14], [-75, 430, 0], [-50, 540, 3.14], [-90, 600, 0], [-40, 670, 3.14]]) {
      const x = wx(r, s), z = -s, y = height(r) - 0.05, ry = angle(s) + d, co = Math.cos(ry), si = Math.sin(ry), P = (a, b, h) => [x + a * co + b * si, y + h, z - a * si + b * co];
      W.ramps.push({ x, z, y, ry, w: wl, L, H });
      for (let k = 0; k < 6; k++) { const a = L / 2 - L * k / 6, b = L / 2 - L * (k + 1) / 6, h0 = H * k / 6, h1 = H * (k + 1) / 6; g.quad(P(-wl / 2, a, h0), P(wl / 2, a, h0), P(wl / 2, b, h1), P(-wl / 2, b, h1), k % 2 ? b1 : b2); }
      g.tri(P(wl / 2, L / 2, 0), P(wl / 2, -L / 2, 0), P(wl / 2, -L / 2, H), b2); g.tri(P(-wl / 2, -L / 2, 0), P(-wl / 2, L / 2, 0), P(-wl / 2, -L / 2, H), b2); g.quad(P(wl / 2, -L / 2, 0), P(-wl / 2, -L / 2, 0), P(-wl / 2, -L / 2, H), P(wl / 2, -L / 2, H), b1);
      for (const e of [0.35, 0.65]) g.quad(P(-0.8, L / 2 - L * e, H * e + 0.03), P(0.8, L / 2 - L * e, H * e + 0.03), P(0, L / 2 - L * (e + 0.13), H * (e + 0.13) + 0.03), P(0, L / 2 - L * (e + 0.13), H * (e + 0.13) + 0.03), rgb('#ffcf33'), 0.6); }
    { const wm = pbr('bois', { side: THREE.DoubleSide }); g.scale = 1.4; for (let i = 0; i < g.c.length; i += 3) if (g.e[i / 3] < 0.5) { g.c[i] = g.c[i + 1] = g.c[i + 2] = 1.5; } else { g.c[i] = 2.6; g.c[i + 1] = 1.9; g.c[i + 2] = 0.5; } add(g.build(), wm); } }

  // --- echoppes
  { const g = new Geo(), wg = new Geo(), cols = ['#d9432f', '#1f8f8a', '#2f6db5', '#e2912a', '#b23a6b', '#3c8f4a', '#d9432f'];
    STANDS.forEach((st, i) => { const s = st.s, r = -131, x = wx(r, s), z = -s, ry = angle(s), c = rgb(cols[i]), w = rgb('#fbf4e6'); st.x = x; st.z = z; st.r = r; st.color = cols[i];
      const co = Math.cos(ry), si = Math.sin(ry), at = (a, b) => [x + a * co + b * si, z - a * si + b * co];
      const B = (a, y, b, w1, h, d, q, e) => { const [X, Z] = at(a, b); g.box(X, 2.4 + y, Z, w1, h, d, q, e, ry); };
      const B2 = (a, y, b, w1, h, d, k = 1.35) => { const [X, Z] = at(a, b); wg.box(X, 2.4 + y, Z, w1, h, d, [k, k, k], 0, ry); }; B2(1.2, 0, 0, 2.3, 1.05, 5.1); B(-0.0, 0.12, 0, 0.06, 0.8, 5.0, c); B2(1.2, 1.05, 0, 2.7, 0.08, 5.5, 1.9); B2(2.3, 1.1, 0, 0.12, 2.3, 5.2, 1.0); for (const q of [-2.6, 2.6]) { B2(0, 0, q, 0.12, 3.6, 0.12); B2(2.35, 0, q, 0.12, 3.6, 0.12); } B2(2.05, 2.0, 0, 0.45, 0.05, 4.8); B2(2.05, 2.6, 0, 0.45, 0.05, 4.8);
      for (let k = 0; k < 8; k++) { const b0 = -2.9 + k * 0.725, [ax, az] = at(-1.0, b0), [bx, bz] = at(-1.0, b0 + 0.725), [cx, cz] = at(2.6, b0 + 0.725), [dx, dz] = at(2.6, b0); g.quad([ax, 5.2, az], [dx, 5.95, dz], [cx, 5.95, cz], [bx, 5.2, bz], k % 2 ? c : w, 0.12); g.quad([ax, 4.95, az], [ax, 5.2, az], [bx, 5.2, bz], [bx, 4.95, bz], k % 2 ? c : w, 0.12); }
      for (let k = 0; k < 26; k++) { const [X, Z] = at(0.45 + U(0, 0.9), -2.3 + (k % 9) * 0.1 + Math.floor(k / 9) * 0.1); g.sphere(X, 3.62 + Math.floor(k / 9) * 0.13, Z, 0.085, rgb(pick(['#f58a1c', '#ef7d18', '#f9a02c'])), 0, 0.95, 6); } for (let k = 0; k < 4; k++) { const [X, Z] = at(0.75, 0.1 + k * 0.62); g.cone(X, 3.56, Z, 0.16, 0.17, 0.2, rgb('#d8dde0'), 0, 14); g.cone(X, 3.72, Z, 0.2, 0.2, 0.06, rgb('#e8ecee'), 0, 14); g.sphere(X, 3.95, Z, 0.045, rgb('#e8ecee'), 0, 1, 6); } for (const h of [2.05, 2.65]) for (let k = 0; k < 13; k++) { const [X, Z] = at(2.05, -2.1 + k * 0.35); const cc = rgb(pick(['#e0a030', '#b3412a', '#3f7f4f', '#efe6d2', '#8a3b22', '#d9c06a'])); g.cone(X, 2.4 + h, Z, 0.26, 0.085, 0.08, cc, 0, 10); g.cone(X, 2.66 + h, Z, 0.05, 0.05, 0.05, rgb('#d9b24a'), 0, 10); } B(0.8, 2.7, 0, 0.3, 0.3, 0.3, rgb('#ffd28a'), 4);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.1), sign(st.name, cols[i])); const [X, Z] = at(-0.95, 0); sg.position.set(X, 6.35, Z); sg.rotation.y = ry - Math.PI / 2; scene.add(sg);
      const sb = sg.clone(); const [X2, Z2] = at(-0.8, 0); sb.position.set(X2, 6.35, Z2); sb.rotation.y = ry + Math.PI / 2; scene.add(sb); solids.add({ x: at(1.4, 1.4)[0], z: at(1.4, 1.4)[1], r: 1.7 }); solids.add({ x: at(1.4, -1.4)[0], z: at(1.4, -1.4)[1], r: 1.7 }); halos.push([x - 1, 2.46, z, 7, 1]); lamps.push([x - 0.6, 4.6, z, 0.7]); });
    wg.scale = 1.6; add(wg.build(), mWood); add(g.build(), litMat({ double: true, rough: 0.6 })); }

  // --- lettres TANGER sur la plage
  { const F = { T: ['111', '010', '010', '010', '010'], A: ['010', '101', '111', '101', '101'], N: ['1001', '1101', '1011', '1001', '1001'], G: ['0111', '1000', '1011', '1001', '0111'], E: ['111', '100', '110', '100', '111'], R: ['110', '101', '110', '101', '101'] }, g = new Geo(); let s = 122; const cs = ['#d9432f', '#f2b632', '#1f8f8a', '#2f6db5', '#e2703a', '#3c8f4a'];
    g.smooth = 1; [...'TANGER'].forEach((ch, i) => { const f = F[ch], w = f[0].length; f.forEach((row, y) => [...row].forEach((v, k) => { if (v === '1') { const S = s - k * 1.0; g.box(wx(-108, S), height(-108) + (4 - y) * 1.0 + 0.3, -S, 1.1, 1.0, 1.0, rgb(cs[i]), 0.35, angle(S)); } })); for (let k = 0; k < w; k += 1.5) { const S = s - k; solids.add({ x: wx(-108, S), z: -S, r: 1 }); } s -= w + 1; });
    add(g.build(), litMat({ coat: 1, rough: 0.35 })); }

  // --- immeubles : le vrai front de mer
  const B = batir(low); W.fronts = B.fronts; { const vm = W.vraie = facade(low, true); add(B.murs, vm); add(B.toits, litMat({ rough: 0.95 }), false); add(B.det, litMat({ rough: 0.8 })); W.facade = facade(low);
    const v = new Geo(), names = ['CAFE DU DETROIT', 'PATISSERIE YASMINE', 'HOTEL AL BAHR', 'EPICERIE BA HMED', 'SNACK LA CORNICHE', 'RESTO LE CAP', 'CAFE DES DEUX MERS', 'GLACES NOUR', 'PHARMACIE DU PORT', 'LIBRAIRIE DU SOUK'], cc = ['#1f8f8a', '#d9432f', '#2f6db5', '#e2912a', '#3c8f4a', '#b23a6b', '#173f5f', '#e2703a', '#2a9d55', '#7a4b2a'];
    const mats = names.map((n, i) => { const q = sign(n, cc[i]); q.side = THREE.DoubleSide; return q; }), pg = new THREE.PlaneGeometry(6, 1.2); let k = 0;
    for (const P of B.fronts) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 9) continue; const nx = -dz / L, nz = dx / L, r0 = a[0] - shore(-a[1]), r1 = b[0] - shore(-b[1]); if (nx < 0.55 || Math.max(r0, r1) < -222) continue; const ux = dx / L, uz = dz / L, ry = Math.atan2(nx, nz);
      for (let t = 5; t < L - 4; t += 10.5, k++) { const c = rgb(cc[k % 10]), at = (u, o, y) => [a[0] + ux * u + nx * o, y, a[1] + uz * u + nz * o]; if (k % 3 !== 2) for (let j = 0; j < 6; j++) { const u = t - 4.2 + j * 1.4; v.quad(at(u, 0.1, 5.2), at(u, 1.75, 4.6), at(u + 1.4, 1.75, 4.6), at(u + 1.4, 0.1, 5.2), j % 2 ? c : rgb('#fbf4e6'), 0.05); }
        if (k % 2 === 0) { const m2 = new THREE.Mesh(pg, mats[(k / 2) % 10]), q = at(t, 2.0, 6.1); m2.position.set(q[0], q[1], q[2]); m2.rotation.y = ry; scene.add(m2); } } }
    add(v.build(), litMat({ double: true, rough: 0.7 }));
    add(relief(shore), litMat({ rough: 1 }), false); add(malabata(), litMat({ rough: 1 }), false); scene.add(W.points = points(shore, low));
    // place aux bassins, sur la plage
    const pl = [], pc = [], ix = [], plate = (r0, r1, s0, s1, h, c) => { const n = 12, m = Math.ceil((s1 - s0) / 4), o = pl.length / 3; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const s = s0 + (s1 - s0) * i / m, r = r0 + (r1 - r0) * j / n; pl.push(wx(r, s), height(r) + h, -s); pc.push(...c); if (i && j) { const A0 = o + (i - 1) * (n + 1) + j - 1, B0 = o + i * (n + 1) + j - 1; ix.push(A0, A0 + 1, B0 + 1, A0, B0 + 1, B0); } } };
    plate(-112, -76, -352, -258, 0.05, [0.42, 0.40, 0.37]); for (let q = 0; q < 3; q++) plate(-110 + q * 11.5, -101 + q * 11.5, -278, -262, 0.08, [0.03, 0.16, 0.42]); plate(-110, -78, -330, -284, 0.08, [0.03, 0.16, 0.42]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pl, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('aE', new THREE.Float32BufferAttribute(new Float32Array(pl.length / 3), 1)); add(g, litMat({ rough: 0.6 }), false); }

  // --- medina, remparts, port, montagnes
  { const HX = 215, HS = 1130, hill = (x, s) => 80 * Math.exp(-1.35 * (((x - HX) / 235) ** 2 + ((s - HS) / 125) ** 2)) + 45 * Math.exp(-1.5 * (((x + 190) / 330) ** 2 + ((s - 1330) / 190) ** 2));
    const p = [], c = [], idx = [], nx = 60, ny = 34, col = rgb('#7c8a4e'); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -650 + i * 21, s = 945 + j * 26; p.push(x, 1 + hill(x, s), -s); c.push(...col); if (i && j) { const a = (j - 1) * nx + i - 1, b = j * nx + i - 1; idx.push(a, a + 1, b + 1, a, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, hillMat(), false);
    const sg = new Geo(), m = new Geo(), wm = ['#fbf8f0', '#fbf8f0', '#f6f1e6', '#f0e2c4', '#a9c9e2', '#ecd2b8'].map(rgb); let n = 0; while (n < (low ? 420 : 950)) { const x = U(-120, 470), s = U(975, HS + 40), z = hill(x, s); if (z < 9) { if (rnd() < 0.02) n++; continue; } const h = U(8, 15); m.box(x, z - 8, -s, U(6, 12), h + 8, U(6, 11), pick(wm), Math.floor(U(1, 480)), U(-0.3, 0.3), rgb('#efe9dc')); n++; }
    const st = rgb('#b98c57'); for (let k = 0; k < 62; k++) { const x = 10 + k * 7, s = 992 - 14 * Math.sin(k * 0.12), z = hill(x, s); sg.box(x, 0, -s, 7.2, z + 11, 2.6, st, -1); for (const q of [-2.4, 0, 2.4]) sg.box(x + q, z + 11, -s + 1, 1.4, 1.2, 0.7, st, -1); if (k % 9 === 4) sg.box(x, 0, -s + 2, 10, z + 16, 9, st, -1); }
    for (const [x, s, H] of [[150, 1050, 46], [285, 1040, 38], [50, 1090, 38]]) { const z = hill(x, s), t = rgb('#f1dfbd'), v = rgb('#2f7f55'); m.box(x, z - 4, -s, 7.4, H + 4, 7.4, t, -1); for (let q = 0; q < 5; q++) m.box(x, z + H * (0.3 + q * 0.15), -s, 7.7, 0.5, 7.7, t, -1); m.box(x, z + H, -s, 8.4, 1.4, 8.4, v, -1); m.box(x, z + H + 1.4, -s, 3.8, H * 0.2, 3.8, t, -1); m.cone(x, z + H * 1.2 + 1.4, -s, H * 0.12, 2.8, 0.1, v, -1, 4); for (const q of [0.42, 0.62, 0.82]) m.box(x, z + H * q, -s + 3.75, 3.4, 3.4, 0.2, v, -1); }
    { sg.scale = 5; for (let i = 0; i < sg.c.length; i++) sg.c[i] = 1.2; add(sg.build(), mStone, false); } add(m.build(), W.facade, false);
    { const VV = ville(), q = new Geo(), dk = rgb('#a08c70'); for (const P of VV.pontons) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.4) q.box((a[0] + b[0]) / 2, 0.45, (a[1] + b[1]) / 2, 2.2, 0.35, L, dk, 0, Math.atan2(b[0] - a[0], b[1] - a[1])); } add(q.build(), lm, false); add(quai(), litMat({ rough: 0.95 }), false);
      const nv = low ? 3 : 1, bw = rgb('#e8e8e4'), nr = rgb('#1b2229'), M2 = [[11, 3.4, 1, 0.9], [9, 3, 1, 0.8], [12, 4, 0, 2.2]]; M2.forEach(([L, l, mat, cab], t) => { const b = new Geo(), h = 0.13 * L, Y = [-0.5, -0.2, 0.15, 0.38, 0.5], X = [0.85, 1, 0.95, 0.5, 0.03]; for (let i = 0; i < 4; i++) { for (const s of [-1, 1]) { const P = [[s * X[i] * l * 0.38, 0, -Y[i] * L], [s * X[i + 1] * l * 0.38, 0, -Y[i + 1] * L * 0.95], [s * X[i + 1] * l / 2, h, -Y[i + 1] * L], [s * X[i] * l / 2, h * 0.8, -Y[i] * L]]; b.quad(...(s > 0 ? P : P.reverse()), bw); } b.quad([-X[i] * l / 2, h * 0.8, -Y[i] * L], [X[i] * l / 2, h * 0.8, -Y[i] * L], [X[i + 1] * l / 2, h, -Y[i + 1] * L], [-X[i + 1] * l / 2, h, -Y[i + 1] * L], rgb('#b8a27e')); }
        b.box(0, h * 0.8, 0.02 * L, l * 0.58, cab, L * 0.38, bw); b.box(0, h * 0.8 + cab * 0.45, 0.02 * L, l * 0.6, cab * 0.35, L * 0.34, nr); if (mat) { b.cone(0, h, -0.06 * L, L * 1.25, 0.08, 0.05, bw, 0, 5); b.box(0, h + 1.3, 0.14 * L, 0.26, 0.3, L * 0.42, rgb('#26334d')); } const K = VV.bateaux.filter((_, i) => i % 3 === t && i % nv === 0), o = inst(b.build(), litMat({ rough: 0.4, double: true }), K.length, false); K.forEach(([x, z, ry, k], i) => setInst(o, i, x, 0, z, ry, k)); }); }
    const r = [], rc = [], ri = [], R = (x, s) => { const e = Math.max(0, Math.min(1, (700 - x) / 900)) * Math.max(0, Math.min(1, (s - 1700) / 700)); return e * (150 + 55 * Math.sin(x * 0.0021 + 1) + 32 * Math.sin(x * 0.0052 + 4) + 12 * Math.sin(x * 0.013)); }; for (let j = 0; j < 9; j++) for (let i = 0; i < 70; i++) { const x = -3400 + i * 60, s = 1600 + j * 130; r.push(x, R(x, s), -s); rc.push(...rgb('#7f8f63')); if (i && j) { const a = (j - 1) * 70 + i - 1, b2 = j * 70 + i - 1; ri.push(a, a + 1, b2 + 1, a, b2 + 1, b2); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(r, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.setIndex(ri); rg.computeVertexNormals(); add(rg, hillMat(), false); }

  // --- barrieres aux deux bouts
  { const g = new Geo(); for (const s of [S_MIN - 6, S_MAX + 6]) for (let r = -204, k = 0; r < 0; r += 3, k++) { const x = wx(r, s); g.box(x, height(r) - 0.2, -s, 3, 1.3, 0.6, k % 2 ? rgb('#d9432f') : rgb('#fbf4e6'), 0.1); } add(g.build(), lm); }

  // --- halos
  { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); W.glowTex = new THREE.CanvasTexture(c);
    W.haloMat = new THREE.MeshBasicMaterial({ map: W.glowTex, color: '#ff9a45', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }); const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const m = inst(g, W.haloMat, halos.length, false); halos.forEach(([X, y, z, r, k], i) => { M4.makeScale(r, 1, r); M4.setPosition(X, y, z); m.setMatrixAt(i, M4); m.setColorAt(i, new THREE.Color(k, k, k)); }); m.renderOrder = 2; W.halo = m; }

  // --- reflets : le ciel est filtre en carte d'environnement
  { const es = new THREE.Scene(), em = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vD;' + SKY + `void main(){ vec3 d=normalize(vD); float a=smoothstep(0.,.5,uNight), b=smoothstep(.5,1.,uNight); vec3 s=skyBase(d); vec2 q=d.xz/(max(d.y,.02)+.16)*1.15; float cl=smoothstep(.47,.74,fbm(q*vec2(1.,1.5)+.3))*smoothstep(.01,.13,d.y); s=mix(s,mix(mix(vec3(1.),vec3(.95,.5,.34),a),vec3(.03),b),cl*.7); float sd=max(dot(d,uSun),0.); s+=mix(vec3(1.,.9,.75),vec3(1.2,.5,.2),a)*(pow(sd,30.)*1.6)*smoothstep(-.09,.03,uSun.y); vec3 g=mix(mix(vec3(.44,.36,.27),vec3(.26,.15,.12),a),vec3(.055,.034,.02),b); gl_FragColor=vec4(mix(g,s,smoothstep(-.06,.05,d.y)),1.); }` })); es.add(em); let pm = null, rt = null, lastN = -1; W.updateEnv = (r, n) => { if (Math.abs(n - lastN) < 0.035) return; lastN = n; pm ||= new THREE.PMREMGenerator(r); const o = rt; rt = pm.fromScene(es, 0, 1, 200); scene.environment = rt.texture; o?.dispose(); }; }
  W.pts = [...Array(low ? 2 : 4)].map(() => { const l = new THREE.PointLight('#ffa255', 0, 24, 1.6); scene.add(l); return l; });
  W.localLights = (x, z, n) => { const k = THREE.MathUtils.smoothstep(n, 0.32, 0.7); for (const m of signs) m.emissiveIntensity = 0.04 + k * 0.85; if (k <= 0) { for (const l of W.pts) l.intensity = 0; return; } const L = []; for (const q of lamps) { const d = Math.hypot(q[0] - x, q[2] - z); if (d < 30) L.push([d, q]); } L.sort((a, b) => a[0] - b[0]); W.pts.forEach((l, i) => { const q = L[i]; if (!q) { l.intensity = 0; return; } l.position.set(q[1][0], q[1][1], q[1][2]); l.intensity = k * q[1][3] * 34 * Math.min(1, Math.max(0, (Math.min(30, L[W.pts.length]?.[0] ?? 30) - q[0]) / 6)); }); };

  // --- brins d'herbe autour du joueur
  { const n = low ? 900 : 3600, g = new THREE.BufferGeometry(), p = [], u = [], nn = [], ix = []; for (let k = 0; k < 2; k++) { const a = k * 1.57, c = Math.cos(a) * 0.36, s = Math.sin(a) * 0.36, b = p.length / 3; p.push(-c, 0, -s, c, 0, s, c, 0.42, s, -c, 0.42, -s); u.push(0, 1, 1, 1, 1, 0, 0, 0); for (let q = 0; q < 4; q++) nn.push(0, 1, 0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix);
    const m = new THREE.MeshStandardMaterial({ map: A.tex.touffe, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8 }); m.onBeforeCompile = sh => { sh.uniforms.uTime = uni.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz+=position.y*vec2(sin(uTime*2.+instanceMatrix[3].x*.7+instanceMatrix[3].z*.4),cos(uTime*1.7+instanceMatrix[3].z))*.13;'); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
    const o = inst(g, m, n, false); let cx = 1e9, cz = 0; const rg = low ? 16 : 26, st = 0.62, hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const lawnAt = (r, s) => { if (r > -171 && r < -166.4) return 2.45; const e = 3 * Math.sin(s * 0.035) + 2 * Math.sin(s * 0.083); if (r > -123.6 && r < -111 + e) return height(r) + 0.03; for (const [a, b, w, h] of lawns) { const dx = Math.abs(r - a) - w / 2, dy = Math.abs(s - b) - h / 2; if (dx < -0.3 && dy < -0.3 && !(dx > -2 && dy > -2)) return 2.44; } return 0; };
    W.grass = (x, z) => { if (Math.hypot(x - cx, z - cz) < 3) return; cx = x; cz = z; let k = 0; const i0 = Math.floor(x / st), j0 = Math.floor(z / st), R = Math.floor(rg / st); for (let i = -R; i <= R && k < n; i++) for (let j = -R; j <= R && k < n; j++) { const a = i0 + i, b = j0 + j, X = (a + hs(a, b)) * st, Z = (b + hs(b, a + 9)) * st, d = Math.hypot(X - x, Z - z); if (d > rg) continue; const y = lawnAt(X - shore(-Z), -Z); if (!y) continue; setInst(o, k++, X, y - 0.03, Z, hs(a + 3, b) * 6, (0.55 + 0.6 * hs(a, b + 5)) * Math.min(1, (rg - d) / 5)); } o.count = k; o.instanceMatrix.needsUpdate = true; }; }

  // --- lumieres
  W.hemi = new THREE.HemisphereLight('#cfe6ff', '#b89a74', 1.3); scene.add(W.hemi);
  const sun = W.sun = new THREE.DirectionalLight('#fff', 3); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 3072, low ? 1024 : 3072); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = low ? 2 : 2.6; const sc = sun.shadow.camera; const SR = low ? 38 : 62; sc.left = sc.bottom = -SR; sc.right = sc.top = SR; sc.near = 1; sc.far = 420;
  scene.fog = new THREE.Fog('#5a4348', 350, 6500);

  const C = h => new THREE.Color(h), lerp3 = (a, b, c, n) => n < 0.5 ? a.clone().lerp(b, n * 2) : b.clone().lerp(c, n * 2 - 1);
  const pal = { sun: [C('#fff0d8'), C('#ffae78'), C('#8fa4d8')], up: [C('#bcd6f5'), C('#c9a5b8'), C('#3a4670')], dn: [C('#b89c78'), C('#96654c'), C('#4a3426')], fog: [C('#aac6dc'), C('#c78f78'), C('#17131c')] };
  const tx = new THREE.Vector3();
  carte(W.bornes, STANDS, low); W.halo.visible = false;
  W.setNight = (n, px, pz) => {
    uni.uNight.value = n; uni.uSun.value.set(-0.79, -0.17, -0.59).normalize(); const k = THREE.MathUtils.smoothstep(n, 0.58, 0.88);
    sun.color.set('#93a6d6'); sun.intensity = 0.16 - 0.05 * k; const d = new THREE.Vector3(-0.45, 0.72, -0.35).normalize(), q = 62 * 2 / 3072 * 8; px = Math.round(px / q) * q; pz = Math.round(pz / q) * q; sun.position.set(px, 0, pz).addScaledVector(d, 200); sun.target.position.set(px, 0, pz);
    W.hemi.color.set('#7f8cb8'); W.hemi.groundColor.set('#6a4327'); W.hemi.intensity = 0.15 - 0.04 * k; scene.environmentIntensity = 0.46 - 0.10 * k; scene.fog.color.set('#6d4a47').lerp(new THREE.Color('#2a2230'), k); lum.uLum.value = 2.3;
  };
  return W;
}
