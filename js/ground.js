// Painted ground, water and shore foam. All made in small shaders, so there is nothing to download.
import * as THREE from 'three';

const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.3)*.3+vn(p*4.7+3.1)*.15;}`;

export function groundMaterial() {
  const m = new THREE.MeshLambertMaterial({ flatShading: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 gw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ngw=instanceMatrix*gw;\n#endif\nvW=(modelMatrix*gw).xyz; vUp=step(.5,normal.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c=diffuseColor.rgb; float a=fb(vW.xz*.9), b=fb(vW.xz*2.3+20.), d=fb(vW.xz*7.); float green=smoothstep(.02,.12,c.g-c.r*.86);
        vec3 lush=mix(c*vec3(.86,.93,.8),c*vec3(1.13,1.09,.95),smoothstep(.3,.7,a)); lush=mix(lush,vec3(.60,.47,.23),green*.62*smoothstep(.60,.76,b)); lush*=.93+.14*d;
        vec3 side=mix(vec3(.36,.24,.13),vec3(.27,.17,.09),step(.5,fract(vW.y*7.+a*.8))); diffuseColor.rgb=mix(mix(side,c,.25),lush,vUp); }`);
  };
  return m;
}
export function waterMaterial() {
  const m = new THREE.MeshPhongMaterial({ color: 0x2f9ab4, transparent: true, opacity: 0.74, shininess: 90 }); m.userData.t = { value: 0 }; m.userData.hole = { value: new THREE.Vector3(0, 0, 0) };
  m.onBeforeCompile = s => {
    s.uniforms.t = m.userData.t; s.uniforms.hole = m.userData.hole; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float t; uniform vec3 hole;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      if(hole.z>0.&&distance(vW.xz,hole.xy)<hole.z) discard; // the pit of the ogre king stays dry
      { float w=fb(vW.xz*1.1+vec2(t*.08,t*.05)), q=vn(vW.xz*3.4+vec2(-t*.35,t*.22)+w*2.); diffuseColor.rgb*=.86+.34*w; diffuseColor.rgb+=vec3(.5,.6,.6)*smoothstep(.80,.93,q)*.55; }`);
  };
  return m;
}
// soft white waves that roll toward the beach
export function foamMesh(map) {
  const P = [], U = [];
  for (let i = 0; i < map.n; i++) if (!map.isWater(i)) {
    const [x, z] = map.world(i);
    for (const j of map.nb(i)) if (map.isWater(j)) {
      const [a, b] = map.world(j), an = Math.atan2(b - z, a - x), c = (r, s) => [x + Math.cos(an + s * Math.PI / 6) * r, z + Math.sin(an + s * Math.PI / 6) * r];
      const p = c(0.995, -1), q = c(0.995, 1), e = c(1.42, 1), f = c(1.42, -1);
      for (const [v, u] of [[p, 0], [q, 0], [e, 1], [p, 0], [e, 1], [f, 1]]) { P.push(v[0], -0.108, v[1]); U.push(u); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(U, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute float u; varying float vu; varying vec3 w; void main(){vu=u; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t; varying float vu; varying vec3 w; ${NOISE}
      void main(){ float n=fb(w.xz*2.6), e=vu+(n-.5)*.34; float edge=1.-smoothstep(.10,.2,e); float r=fract(t*.13+n*.35); float wave=smoothstep(.05,.0,abs(e-(.75-.62*r)))*sin(r*3.14159); gl_FragColor=vec4(1.,1.,1.,max(edge*.85,wave*.65)); if(gl_FragColor.a<.02) discard; }`,
  });
  const me = new THREE.Mesh(g, m); me.renderOrder = 2; return me;
}
