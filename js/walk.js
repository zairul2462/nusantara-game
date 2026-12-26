// Walking. Legs, arms and wheels move on the graphics card, and always by the distance really covered, so no foot ever slides.
// Every vertex knows what it belongs to (aL, made by Kit.limb): kind, pivot height, offset, reach.
//   kind 0 body (w = how much it bobs), 1 leg (hip height, step offset, reach), 2 arm (elbow height, step offset, swing), 3 wheel (axle y, axle z, radius), 4 track plate (w = gap), 5 wing (where it starts beside the body, how far it beats), 6 fire (foot of the flame, own rhythm, height)
// Every figure says how it moves (aW): step phase, share of the step with the foot down, walking 0..1 or strike 0..-1, distance rolled.
import * as THREE from 'three';

export const clock = { value: 0 }; // seconds, for the fire
const HEAD = 'attribute vec4 aL; attribute vec4 aW; uniform float uFire; varying float vFire;\n';
const BODY = `
{ float am=max(aW.z,0.), st=max(-aW.z,0.), du=aW.y, run=smoothstep(.54,.34,du), y0=transformed.y;
  vFire=0.;
  float bob=am*(cos(12.56637*(aW.x-(du+.5)*.5))*mix(-.0035,.012,run)+mix(-.003,.006,run)), lean=am*mix(.05,.2,run), push=st*.034;
  if(aL.x<.5){ transformed.y+=bob*aL.w; transformed.z+=(lean*y0+push+st*.3*max(y0-.07,0.)*.5)*min(aL.w,1.); }
  else if(aL.x<1.5){ float f=clamp((aL.y-y0)/aL.y,0.,1.), u=fract(aW.x+aL.z), v=clamp((u-du)/(1.-du),0.,1.), s=u<du?1.-2.*u/du:-cos(3.14159*v), up=u<du?0.:sin(3.14159*v);
    transformed.z+=(lean*aL.y+push)*(1.-f)+am*(s*aL.w*f+up*aL.y*.4*sin(3.14159*f)); transformed.y+=bob*(1.-f)+am*up*aL.y*mix(.2,.42,run)*f;
    if(aL.z<.25){ transformed.z+=st*aL.w*f; } }
  else if(aL.x<2.5){ float hit=aL.z<.25?st:0., a=am*aL.w*cos(6.28319*(aW.x+aL.z))+(aL.w>0.?hit*1.15:0.), c=cos(a), q=sin(a), y=y0-aL.y, z=transformed.z;
    transformed.y=aL.y+y*c-z*q+bob; transformed.z=y*q+z*c+lean*y0+push+st*.02+(aL.w>0.?0.:hit*.05); }
  else if(aL.x<3.5){ float a=aW.w/aL.w, c=cos(a), q=sin(a), y=y0-aL.y, z=transformed.z-aL.z; transformed.y=aL.y+y*c-z*q; transformed.z=aL.z+y*q+z*c; }
  else if(aL.x<4.5) transformed.z-=mod(aW.w,aL.w);
  else if(aL.x>5.5){ float k=clamp((y0-aL.y)/aL.w,0.,1.), p=aL.z*6.28319, t=uFire, w=k*k;
    transformed.y+=bob+k*aL.w*(.2*sin(t*8.3+p)+.12*sin(t*13.7+p*2.3)); transformed.x+=w*aL.w*(.2*sin(t*6.1+p-k*4.)+.09*sin(t*11.3-p-k*7.)); transformed.z+=lean*aL.y+push+st*.15*(aL.y-.07)+w*aL.w*(.16*sin(t*5.3+p*1.7-k*4.)-am*.7);
    vFire=.62+.3*sin(k*9.-t*12.+p); }
  else { float o=max(abs(transformed.x)-aL.y,0.); transformed.y+=(am*sin(6.28319*aW.x)-st*.9)*aL.w*o; transformed.x*=1.-abs(am*sin(6.28319*aW.x))*.12*min(o*3.,1.); transformed.z+=st*o*.5; }
}`;
const patch = m => { m.onBeforeCompile = s => { s.uniforms.uFire = clock; if (s.fragmentShader.includes('#include <emissivemap_fragment>')) s.fragmentShader = 'varying float vFire;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vFire;'); s.vertexShader = s.vertexShader.replace('#include <common>', HEAD + '#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BODY); }; m.customProgramCacheKey = () => 'walk'; return m; };
export const walkMaterial = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }));

// geometry that can walk gets its own list of moves; the shape itself stays shared
export const canWalk = geo => !!geo.attributes.aL;
export const moveList = cap => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
export function walkMesh(geo, mat, cap, list) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.boundingSphere = geo.boundingSphere; g.setAttribute('aW', list); const m = new THREE.InstancedMesh(g, mat, cap); m.customDepthMaterial = depth; return m; }

// L = how far the body travels while one foot is down, f = most steps (left + right) in a second. Faster than that = longer leaps, like real running.
export const FOOT = { L: 0.116, f: 3 }, OX = { L: 0.05, f: 2.6 }, ROLL = { L: 0.1, f: 2, roll: true }, PET = { L: 0.036, f: 3.2 };
const HERO = { L: 0.165, f: 2.5 }, HORSE = { L: 0.16, f: 2.9 }, ELEPHANT = { L: 0.17, f: 2.3 }, WALKER = { L: 0.12, f: 2.4 }, MECHA = { L: 0.2, f: 1.6 }, CART = { L: 0.12, f: 2.8 }, PIXIE = { L: 0.085, f: 4 }, TIGER = { L: 0.13, f: 3.2 }, DRAGON = { L: 0.17, f: 2.2 }, STILT = { L: 0.4, f: 1.25 };
const GHOSTS = { japan: HERO, majapahit: HERO, khmer: { L: 0.13, f: 2.4 }, joseon: { L: 0.14, f: 3 }, ming: { L: 0.13, f: 2.2 }, chola: DRAGON, daiviet: null, mongol: null }; // null: it floats. ming hops, see render.js
export function gaitOf(k, type, age) {
  if (type.startsWith('b_')) return null; if (type === 'ship' || type === 'boat' || type === 'duyung' || type === 'ponti' || type === 'ghost' && k === 'ayutthaya') return null; if (type === 'ghost') return k in GHOSTS ? GHOSTS[k] : PIXIE; if (type === 'scout') return age < 2 ? HORSE : null; if (type === 'cavalry') return age === 2 ? ROLL : k === 'ayutthaya' || age < 2 && (k === 'khmer' || k === 'chola') ? ELEPHANT : age < 3 ? HORSE : null; if (type === 'galah') return STILT; if (type === 'minyak') return HERO; if (type === 'golem') return MECHA; if (type === 'dragon') return DRAGON; if (type === 'ogre') return HERO; if (type === 'tiger') return TIGER;
  if (type === 'hero') return k === 'ayutthaya' ? ELEPHANT : k === 'mongol' ? HORSE : HERO; if (type === 'mecha') return MECHA; if (type === 'siege') return k === 'khmer' ? ELEPHANT : age === 3 ? WALKER : ROLL; if (type === 'wagon') return age < 2 ? CART : age === 2 ? ROLL : null; return FOOT;
}
// S remembers the steps of one figure; d = distance covered since the last picture, in model size
export function stride(S, d, dt, G) {
  if (S.wd === undefined) { S.wd = S.wa = S.wv = 0; S.wp ??= Math.random(); S.wu = 0.6; } if (dt <= 0) return S;
  S.wv += (d / dt - S.wv) * Math.min(1, dt * 14); const on = S.wv > 0.045 && !G.roll ? 1 : 0; S.wa += (on - S.wa) * Math.min(1, dt * 15); if (S.wa < 0.004) S.wa = 0;
  const D = Math.max(G.L / 0.62, S.wv / G.f); S.wp = (S.wp + d / D) % 1; S.wu = Math.min(0.62, G.L / D); S.wd += d; return S;
}
// the same from places on the map: also turns the figure to where it is going
export function track(S, x, z, dt, scale, G) {
  let d = S.tx === undefined ? 0 : Math.hypot(x - S.tx, z - S.tz); if (d > 0.4) d = 0; if (d > 1e-5) S.th = Math.atan2(x - S.tx, z - S.tz); S.tx = x; S.tz = z; return stride(S, d / scale, dt, G);
}
export const turn = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
