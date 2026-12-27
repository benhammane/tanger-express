// Tanger Express — image finale : ombres de contact, rayons de soleil, etalonnage photo
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class ScenePass extends Pass {
  constructor(scene, cam, uni) {
    super(); this.scene = scene; this.cam = cam; this.uni = uni; this.ao = true; this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.rA = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }); this.rB = this.rA.clone();
    const base = { tD: { value: this.rt.depthTexture }, iP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } }, pos = 'uniform sampler2D tD; uniform mat4 iP,P; uniform vec2 px; vec3 vp(vec2 u){ float d=textureLod(tD,u,0.).r; vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }';
    this.qa = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: base, vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + pos + `
      void main(){ vec3 p=vp(vUv); if(-p.z>160.){ gl_FragColor=vec4(1.); return; } vec3 r=vp(vUv+vec2(px.x,0.)), l=vp(vUv-vec2(px.x,0.)), u=vp(vUv+vec2(0.,px.y)), b=vp(vUv-vec2(0.,px.y)); vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l, dy=abs(u.z-p.z)<abs(b.z-p.z)?u-p:p-b; vec3 n=normalize(cross(dx,dy));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.; float R=.75+.012*-p.z; float sr=min(R*P[1][1]*.5/-p.z,.16);
        for(int i=0;i<10;i++){ float k=(float(i)+.5)/10.; float t=a+float(i)*2.39996; vec2 q=vUv+vec2(cos(t)*px.x/px.y,sin(t))*sr*k; vec3 v=vp(q)-p; float d=length(v); o+=max(0.,dot(n,v/(d+1e-4))-.10-.0012*-p.z)*smoothstep(R*1.6,R*.2,d); }
        gl_FragColor=vec4(vec3(clamp(1.-o*.24,0.,1.)),1.); }` }));
    this.qb = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { ...base, tA: { value: null } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv; uniform sampler2D tA;' + pos + `void main(){ float z=vp(vUv).z, s=0., w=0.; if(-z>150.){ gl_FragColor=vec4(1.); return; } for(int i=-2;i<=1;i++) for(int j=-2;j<=1;j++){ vec2 u=vUv+(vec2(i,j)+.5)*px; float k=exp(-abs(vp(u).z-z)*4./(1.-z*.05)); s+=texture2D(tA,u).r*k; w+=k; } gl_FragColor=vec4(vec3(w>1e-3?s/w:1.),1.); }` }));
    this.qc = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tC: { value: this.rt.texture }, tA: { value: this.rB.texture }, tD: { value: this.rt.depthTexture }, sp: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, k: { value: 1 }, asp: { value: 1 } }, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tA,tD; uniform vec3 sp,sc; uniform float k,asp;
      void main(){ vec3 c=texture2D(tC,vUv).rgb; if(!(dot(c,c)<1e8)) c=vec3(0.); c=min(c,vec3(60.)); float ao=mix(1.,texture2D(tA,vUv).r,k); c*=mix(vec3(ao),vec3(1.),smoothstep(.8,3.,dot(c,vec3(.33)))); 
        if(sp.z>0.){ vec2 d=(sp.xy-vUv)/22.; float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec2 u=vUv+d*n; float s=0.,w=1.; for(int i=0;i<22;i++){ s+=step(.99995,texture2D(tD,u).r)*w; w*=.94; u+=d; } vec2 q=(vUv-sp.xy)*vec2(asp,1.); c+=sc*s*.011*sp.z*exp(-dot(q,q)*2.6); }
        gl_FragColor=vec4(c,1.); }` }));
  }
  setSize(w, h) { this.rt.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rA.setSize(a, b); this.rB.setSize(a, b); }
  render(r, wb) {
    const { cam } = this; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, cam); const m = this.qa.material.uniforms; m.iP.value.copy(cam.projectionMatrixInverse); m.P.value.copy(cam.projectionMatrix); m.px.value.set(1 / this.rA.width, 1 / this.rA.height);
    if (this.ao) { r.setRenderTarget(this.rA); this.qa.render(r); this.qb.material.uniforms.tA.value = this.rA.texture; r.setRenderTarget(this.rB); this.qb.render(r); }
    const c = this.qc.material.uniforms, n = this.uni.uNight.value, s = this.uni.uSun.value; c.k.value = this.ao ? 0.95 : 0; c.asp.value = cam.aspect; const v = new THREE.Vector3().copy(s).multiplyScalar(1000).add(cam.position).project(cam), f = new THREE.Vector3(); cam.getWorldDirection(f); const on = !this.net && f.dot(s) > 0.15 && s.y > -0.03 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6 ? Math.min(1, (f.dot(s) - 0.15) * 2) * Math.min(1, (s.y + 0.03) * 12) : 0; c.sp.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, on); c.sc.value.setRGB(1, 0.86 - n * 0.65, 0.66 - n * 0.9 > 0.12 ? 0.66 - n * 0.9 : 0.12).multiplyScalar(0.7 + n * 1.6);
    r.setRenderTarget(this.renderToScreen ? null : wb); this.qc.render(r);
  }
}
// version legere : meme image de travail (donc aucun materiau a recompiler), une seule passe finale
export class Legere {
  constructor() { this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D t; void main(){ vec3 k=texture2D(t,vUv).rgb; if(!(dot(k,k)<1e8)) k=vec3(0.); gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
vec3 c=clamp(gl_FragColor.rgb,0.,1.); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.24); c=mix(c,c*c*(3.-2.*c),.42); vec2 q=vUv-.5; c*=1.-dot(q,q)*.42; gl_FragColor=vec4(c,1.); }` })); }
  render(r, sp) { r.setRenderTarget(sp.rt); r.clear(); r.render(sp.scene, sp.cam); r.setRenderTarget(null); this.q.material.uniforms.t.value = sp.rt.texture; this.q.render(r); }
}
export class GradePass extends Pass {
  constructor(uni) { super(); this.m = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, uNight: uni.uNight, uTime: uni.uTime }, vertexShader: VS, fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float uNight,uTime;
      void main(){ vec3 c=texture2D(t,vUv).rgb; vec2 px=1./vec2(textureSize(t,0)); vec3 b=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*.25; c+=(c-b)*.28; c=clamp(c,0.,1.);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.24); c=mix(c,c*c*(3.-2.*c),.42); vec3 sh=mix(vec3(-.004,.003,.012),vec3(.0,.002,.014),uNight), hi=vec3(.018,.007,-.012); c+=sh*(1.-l)+hi*l;
        vec2 q=vUv-.5; c*=1.-dot(q,q)*.42; float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.7,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*.014; gl_FragColor=vec4(c,1.); }` }); this.q = new FullScreenQuad(this.m); }
  render(r, wb, rb) { this.m.uniforms.t.value = rb.texture; r.setRenderTarget(this.renderToScreen ? null : wb); this.q.render(r); }
}
