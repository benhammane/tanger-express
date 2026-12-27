// Tanger Express — chargement des modeles et textures, materiaux physiques, foule animee par texture
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const uni = { uTime: { value: 0 }, uVent: { value: 0 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
export const A = { tex: {}, glb: {}, vat: {} };
const TEX = ['sable', 'pave', 'route', 'herbe', 'enduit', 'pierre', 'bois', 'tronc'], GLB = ['scooter', 'taxi', 'auto', 'suv', 'van', 'bus', 'taxi_lo', 'auto_lo', 'suv_lo', 'van_lo', 'bus_lo', 'chat', 'dromadaire', 'mobylette', 'trail', 'cafe'], CROWD = 9;

export async function load(progress, low) {
  let done = 0; const jobs = [], tick = p => p.then(v => { progress(++done / jobs.length); return v; });
  const get = async (f, k) => { const r = await fetch('assets/' + f); if (!r.ok) throw new Error(f); return r[k](); };
  const tex = (f, key, srgb, wrap = true) => async () => { const b = await createImageBitmap(await get(f, 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new THREE.Texture(b); t.flipY = false; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 4 : 12; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; A.tex[key] = t; };
  const list = []; for (const n of TEX) list.push(tex(n + '_c.webp', n + '_c', true), tex(n + '_n.webp', n + '_n', false));
  list.push(tex('eau_n.webp', 'eau_n', false), tex('ecume.webp', 'ecume', false), tex('palme.webp', 'palme', true, false), tex('touffe.webp', 'touffe', true, false), tex('dromadaire.webp', 'dromadaire', true, false), tex('rider.webp', 'rider', true, false), tex('rider_n.webp', 'rider_n', false, false));
  for (const n of ['sardine_c', 'sardine_g', 'pain_c', 'msemen_c', 'msemen_g', 'braise_c', 'braise_e', 'inox_c', 'plat_c']) list.push(tex(`k_${n}.webp`, 'k_' + n, true)); for (const n of ['sardine_n', 'pain_n', 'msemen_n', 'braise_n', 'inox_r']) list.push(tex(`k_${n}.webp`, 'k_' + n, false)); list.push(tex('k_vapeur.webp', 'k_vapeur', true, false));
  for (let i = 0; i < CROWD; i++) list.push(tex(`p${i}.webp`, 'p' + i, true, false));
  for (const n of [...Array(CROWD).keys()].map(i => 'p' + i).concat('rider', 'helmet')) list.push(async () => { A.vat[n] = parse(await get(n + '.bin', 'arrayBuffer')); });
  const L = new GLTFLoader(); for (const n of GLB) list.push(async () => { const b = await get(n + '.glb', 'arrayBuffer'); A.glb[n] = (await L.parseAsync(b, '')).scene; A.glb[n].updateMatrixWorld(true); });
  for (const f of list) jobs.push(0); await Promise.all(list.map(f => tick(f())));
}
function parse(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), T = { int16: Int16Array, int8: Int8Array, uint16: Uint16Array }, o = { ...h };
  for (const [k, t, off, len] of h.a) o[k] = new T[t](buf.slice(4 + n + off, 4 + n + off + len * T[t].BYTES_PER_ELEMENT)); const { nv, nf } = h, p = new Float32Array(nv * nf * 4), q = new Uint8Array(nv * nf * 4);
  for (let i = 0; i < nv * nf; i++) { p[i * 4] = -o.pos[i * 3] / 32767 * 2.5; p[i * 4 + 1] = o.pos[i * 3 + 1] / 32767 * 2.5; p[i * 4 + 2] = -o.pos[i * 3 + 2] / 32767 * 2.5; q[i * 4] = 128 - o.nor[i * 3]; q[i * 4 + 1] = 128 + o.nor[i * 3 + 1]; q[i * 4 + 2] = 128 - o.nor[i * 3 + 2]; }
  const P = new THREE.DataTexture(p, nv, nf, THREE.RGBAFormat, THREE.FloatType), N = new THREE.DataTexture(q, nv, nf); P.needsUpdate = N.needsUpdate = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3).map((_, i) => p[Math.floor(i / 3) * 4 + i % 3]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(0.577), 3)); const uv = new Float32Array(nv * 2); for (let i = 0; i < nv * 2; i++) uv[i] = o.uv[i] / 65535; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(o.idx, 1));
  if (h.groups) { let s = 0; h.groups.forEach((c, i) => { g.addGroup(s, c, i); s += c; }); } return { g, P, N };
}
// deformation par texture : chaque instance melange deux images-cles
export function vatMat(m, v) {
  const add = (sh, nor) => { sh.uniforms.tP = { value: v.P }; sh.uniforms.tN = { value: v.N }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform highp sampler2D tP; uniform sampler2D tN; attribute vec4 aAnim;'); if (nor) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(texelFetch(tN,ivec2(gl_VertexID,int(aAnim.x)),0).xyz,texelFetch(tN,ivec2(gl_VertexID,int(aAnim.y)),0).xyz,aAnim.z)*2.-1.0039);'); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=mix(texelFetch(tP,ivec2(gl_VertexID,int(aAnim.x)),0).xyz,texelFetch(tP,ivec2(gl_VertexID,int(aAnim.y)),0).xyz,aAnim.z);'); };
  const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { prev?.call(m, sh, r); add(sh, true); }; m.customProgramCacheKey = () => 'vat' + (m.userData.k || ''); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => add(sh, false); d.customProgramCacheKey = () => 'vatd'; return d;
}
export function vatMesh(v, mats, n) { const g = v.g.clone(); const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAnim', a); const L = Array.isArray(mats) ? mats : [mats]; const d = L.map(m => vatMat(m, v)); const m = new THREE.InstancedMesh(g, mats, n); m.customDepthMaterial = d[0]; m.frustumCulled = false; m.anim = a; return m; }

const NOISE = 'float hn(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hn(i),hn(i+vec2(1,0)),f.x),mix(hn(i+vec2(0,1)),hn(i+vec2(1,1)),f.x),f.y); }';
// normale (RG) + rugosite (B) dans une seule texture
const unpack = f => f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).b;').replace('#include <normal_fragment_maps>', 'vec2 nXY=(texture2D(normalMap,vNormalMapUv).rg*2.-1.)*normalScale; vec3 mapN=vec3(nXY,sqrt(max(.04,1.-dot(nXY,nXY)))); normal=normalize(tbn*mapN);');
export function pbr(name, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: A.tex[name + '_c'], normalMap: A.tex[name + '_n'], vertexColors: o.vc ?? true, roughness: o.rough ?? 1, side: o.side ?? THREE.FrontSide }); m.normalScale.setScalar(o.ns ?? 1); m.envMapIntensity = o.env ?? 1;
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = uni.uNight; sh.fragmentShader = unpack(sh.fragmentShader).replace('#include <common>', '#include <common>\nuniform float uNight;' + NOISE);
    if (o.tile) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `vec2 uM=vMapUv; float b0=nn(uM*.37+3.); float b1=nn(uM*.11); vec3 t0=texture2D(map,uM).rgb, t1=texture2D(map,uM*vec2(-.43,.43)+.37).rgb; vec3 tx=mix(t0,t1,smoothstep(.25,.75,b0)*.6); diffuseColor.rgb*=tx*(.82+.36*b1);`);
    if (o.shore) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aR; varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat wet=smoothstep(-6.5,-1.2,vR+nn(vMapUv*3.)*1.6); diffuseColor.rgb*=mix(1.,.42,wet);').replace('float roughnessFactor=roughness*texture2D(normalMap,vNormalMapUv).b;', 'float roughnessFactor=mix(texture2D(normalMap,vNormalMapUv).b,.16,wet);').replace('*normalScale;', '*normalScale*(1.-wet*.88);'); }
  };
  m.customProgramCacheKey = () => 'pbr' + !!o.tile + !!o.shore; return m;
}
// matiere unie : couleur par sommet, aE = lumiere propre
export function plain(o = {}) {
  const m = new (o.coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide }); if (o.coat) { m.clearcoat = o.coat; m.clearcoatRoughness = 0.06; }
  m.onBeforeCompile = sh => { sh.uniforms.uNight = uni.uNight; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aE; varying float vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vE;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*max(vE,0.)*(.06+smoothstep(.25,.6,uNight)*1.8);'); };
  m.customProgramCacheKey = () => 'plain'; return m;
}
// facades : enduit, fenetres en retrait, volets, reflets du ciel, pieces eclairees la nuit
export function facade(low, vraie = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = uni.uNight; sh.uniforms.tW = { value: A.tex.enduit_c };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aE; varying float vE; varying vec3 vP; varying vec3 vNn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE; vP=position; vNn=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uNight; uniform sampler2D tW; varying float vE; varying vec3 vP; varying vec3 vNn;
      float hh(vec3 p){ p=fract(p*.3183099+vec3(.1,.17,.23)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float gW=0.; vec3 gL=vec3(0.); float gR=1.; vec2 gT=vec2(0.);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 N0=normalize(vNn); bool wall=abs(N0.y)<.5; vec3 T0=wall?normalize(vec3(N0.z,0.,-N0.x)):vec3(1.,0.,0.); float u=dot(vP,T0); vec2 wuv=wall?vec2(u,vP.y):vP.xz; diffuseColor.rgb*=texture2D(tW,wuv/7.).rgb*1.06;
      if(wall){ diffuseColor.rgb*=mix(.62,1.,max(smoothstep(2.,8.,vP.y),step(999.5,vE))); }
      float shop=step(999.5,vE); if(vE>=0. && wall && (vP.y>5.9||shop>.5)){
        float gl=step(500.,vE); vec2 cell=shop>.5?vec2(2.4,2.75):gl>.5?vec2(1.75,3.4):vec2(3.5,3.2); vec2 q=vec2(u,vP.y-(shop>.5?2.36:5.9))/cell, f=fract(q)-.5, id=floor(q); vec2 aa=fwidth(q); float far=clamp(1.-max(aa.x,aa.y)*1.7,0.,1.);
        vec3 V=normalize(vP-cameraPosition); vec3 L=vec3(dot(V,T0),V.y,-dot(V,N0)); L.z=max(L.z,.08);
        float sd=floor(vE+.5)+floor(dot(N0,vec3(3.,0.,7.))+.5); float r1=hh(vec3(id,sd)), r2=hh(vec3(id.yx,sd+5.)), r3=hh(vec3(id.x,sd,id.y+9.));
        vec2 hw=gl>.5?vec2(.47,.45):vec2(.25+.05*step(.5,hh(vec3(sd,id.x,1.))),.315);
        float dp=gl>.5?.04:.20; vec2 fp=f+L.xy/L.z*dp/cell*far; vec2 e0=hw-abs(f), e1=hw-abs(fp); vec2 w=aa*.7+.0015;
        float open=smoothstep(-w.x,w.x,e0.x)*smoothstep(-w.y,w.y,e0.y), glass=smoothstep(-w.x,w.x,e1.x-.012)*smoothstep(-w.y,w.y,e1.y-.012);
        float fr=1.-smoothstep(.016-w.x,.016+w.x,min(min(e1.x*cell.x,e1.y*cell.y)/cell.x-.012,abs(fp.x)));
        // volet roulant
        float sh=gl>.5?0.:step(r3,.45)*(r2*.95); float shut=step(hw.y-2.*hw.y*sh,fp.y)*step(.03,sh);
        // piece derriere la vitre
        vec3 room=vec3(0.); float lit=max(step(r1,gl>.5?.24:.20),shop);
        ${low ? 'room=vec3(.35);' : `vec3 o=vec3(fp*cell,0.); vec3 hb=vec3(cell*.5,3.2); vec3 t3=(sign(L)*hb-vec3(o.xy,0.))/L; t3.z=hb.z/L.z; float tt=min(min(t3.x,t3.y),t3.z); vec3 h=o+L*tt; vec3 wc=mix(vec3(.75,.68,.55),vec3(.55,.66,.70),r2); if(tt==t3.y) wc=L.y>0.?vec3(.85):vec3(.36,.24,.15); else if(tt==t3.z){ vec2 pq=abs(h.xy-vec2((r3-.5)*1.4,-.1)); wc=mix(wc,vec3(.22,.14,.10)*(1.+r1),step(pq.x,.55)*step(pq.y,.35)); wc=mix(wc,vec3(.20,.13,.08),step(h.y,-.75)*step(abs(h.x-(r2-.5)),.9)); } if(shop>.5&&(tt==t3.z||tt==t3.x)){ vec2 g=vec2(tt==t3.z?h.x:h.z,h.y)*vec2(3.2,2.6); vec2 gi=floor(g), gf=fract(g); float rr=hh(vec3(gi,sd+id.x)); vec3 pc=mix(mix(vec3(.75,.25,.12),vec3(.9,.7,.25),rr),mix(vec3(.15,.4,.45),vec3(.85,.8,.7),fract(rr*7.)),step(.5,fract(rr*13.))); wc=mix(vec3(.30,.20,.13),pc,step(.12,gf.y)*step(gf.y,.35+.5*fract(rr*5.))*step(.12,gf.x)*step(gf.x,.88)); } float lp=1./(1.+dot(h-vec3(0.,cell.y*.45,1.6),h-vec3(0.,cell.y*.45,1.6))*.42); room=wc*lp;
        float cu=step(.45,r2)*smoothstep(.20,.24,abs(fp.x)/hw.x*.5+.02*sin(fp.x*90.)); room=mix(room,vec3(.62,.52,.42)*(.7+.3*sin(fp.x*150.))*.45,cu*(1.-gl));`}
        vec3 lc=shop>.5?vec3(1.,.78,.52):mix(vec3(1.,.56,.24),mix(vec3(1.,.80,.55),vec3(.75,.88,1.),step(.9,r3)),r2); float nt=smoothstep(.3,.8,uNight);
        vec3 wallc=diffuseColor.rgb; float shade=mix(.50,1.,smoothstep(0.,.10,e1.y+.02*step(0.,-fp.y))*smoothstep(0.,.05,e1.x));
        vec3 winc=mix(vec3(.035,.045,.05)+room*.05,vec3(.72,.71,.68)*shade*(1.-.75*shop),clamp(fr,0.,1.)); if(shop>.5) winc=mix(winc+room*.5,winc,clamp(fr,0.,1.)); winc=mix(winc,vec3(.70,.69,.65)*(.82+.18*step(.35,fract(fp.y*cell.y*14.)))*shade,shut);
        vec3 inr=wallc*.62; vec3 c=mix(inr,winc,glass); float gls=glass*(1.-clamp(fr,0.,1.))*(1.-shut);
        vec3 fc=mix(wallc,c,open); if(gl<.5) fc*=1.-.22*smoothstep(.44,.5,abs(f.y))*far;
        float cov=hw.x*hw.y*4.; diffuseColor.rgb=mix(mix(wallc,vec3(.08,.10,.12),cov*.72),fc,far); gW=mix(cov*.7,gls*open,far); gL=lc*nt*mix(cov*lit*.6*vec3(1.),(room*(2.4+2.2*shop)+shop*vec3(.55,.50,.42))*lit*gls*open,far); gT=(vec2(r1,r2)-.5)*.05;
      } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.07,gW);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gW*.35;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(gT,0.)*gW);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gL;');
  };
  if (vraie) { const o = m.onBeforeCompile; m.onBeforeCompile = sh => { o(sh); sh.vertexShader = sh.vertexShader.replace('attribute float aE;', 'attribute float aE; attribute vec3 aW; varying vec3 vW;').replace('vE=aE;', 'vE=aE; vW=aW;'); sh.fragmentShader = sh.fragmentShader.replace('varying float vE;', 'varying float vE; varying vec3 vW;').replace('float u=dot(vP,T0)', 'float u=vW.x').replaceAll('vP.y', 'vW.y').replace('totalEmissiveRadiance+=gL;', 'totalEmissiveRadiance+=gL; { float v1=step(.5,vW.z)*step(vW.z,1.5), v2=step(1.5,vW.z); totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.16,.05,.75)*v1+vec3(.60,.32,.12)*v2)*exp(-vW.y*.022)*(.4+.6*abs(fract(vW.x/10.5)*2.-1.)); }'); }; }
  m.customProgramCacheKey = () => 'facade' + vraie + low; return m;
}
// extrait d'un GLB une geometrie par materiau, avant = -z
export function byMaterial(root, filter = () => true) {
  const M = {}; root.traverse(o => { if (!o.isMesh || !filter(o)) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.rotateY(Math.PI); const n = o.material.name || 'x'; (M[n] ||= []).push(g); });
  for (const k in M) { const p = [], n = []; for (const g of M[k]) { for (const v of g.attributes.position.array) p.push(v); for (const v of g.attributes.normal.array) n.push(v); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); M[k] = g; } return M;
}
const V = { chrome: [0xe4e8ea, 1, 0.10], rubber: [0x17171a, 0, 0.85], leather: [0x5a3422, 0, 0.45], dark: [0x1a1b1e, 0, 0.42], boxY: [0xf4b21c, 0, 0.4], boxR: [0xc92a18, 0, 0.35], rim: [0xb9bdc2, 0.9, 0.28], yellow: [0xf6b81a, 0, 0.3], white: [0xf1f1ec, 0, 0.32], orange: [0xff7a12, 0, 0.25], blue: [0x1f5fa8, 0, 0.28], plate: [0xe9e9e2, 0, 0.5], poil: [0xffffff, 0, 0.95], oeil: [0xa8d23a, 0, 0.1], noir: [0x0b0908, 0, 0.3] };
export function vmat(n) {
  if (n === 'paint') return new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
  if (n === 'glass') return new THREE.MeshPhysicalMaterial({ color: 0x0c1114, roughness: 0.04, metalness: 0.2, clearcoat: 1 });
  if (n === 'lightF') return new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.12, metalness: 0.3, emissive: 0xfff0d0, emissiveIntensity: 0.2 });
  if (n === 'lightR') return new THREE.MeshStandardMaterial({ color: 0xa80f08, roughness: 0.15, emissive: 0xff1808, emissiveIntensity: 0.2 });
  const v = V[n] || [0x888888, 0, 0.6]; return new THREE.MeshStandardMaterial({ color: v[0], metalness: v[1], roughness: v[2] });
}
