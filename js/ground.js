// Painted ground, water and shore foam. All made in small shaders, so there is nothing to download.
import * as THREE from 'three';

// h21: a random number for a grid point. Whole numbers only: with fractions some phones got another number for the same point in the next square, and the ground looked cut into squares
const NOISE = `float h21(vec2 p){uvec2 q=uvec2(ivec2(floor(p+.5)))*uvec2(1597334673u,3812015801u);highp uint h=(q.x^q.y)*1597334673u;h=(h^(h>>15u))*2246822519u;return float(h>>12u)*9.5367431640625e-7;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.3)*.3+vn(p*4.7+3.1)*.15;}`;

// o.tint: picture with the colour and the kind of every tile (biomes.js). Without it every tile keeps its own colour (showroom).
// Kinds: 1 sand, 2 burnt land with fire in the cracks, 3 haunted soil, 4 old stones, 5 dry grass, 6 gold dust, 7 flower field, 8 bare rock, 9 trampled earth, 10 oil swamp, 11 misty wood, 12 pink sand
const MIX3 = `uniform highp sampler2D tint; uniform vec2 grid; uniform float t; vec3 gGlow; vec4 K1; vec4 K2; vec4 K3;
void corner(int q,int r,float w,inout vec3 c){ r=clamp(r,0,int(grid.y)-1); int o=q+((r-(r&1))>>1); vec4 v=texelFetch(tint,ivec2(clamp(o,0,int(grid.x)-1),r),0); c+=v.rgb*w; int k=int(v.a+.5);
 if(k==1)K1.x+=w; else if(k==2)K1.y+=w; else if(k==3)K1.z+=w; else if(k==4)K1.w+=w; else if(k==5)K2.x+=w; else if(k==6)K2.y+=w; else if(k==7)K2.z+=w; else if(k==8)K2.w+=w; else if(k==9)K3.x+=w; else if(k==10)K3.y+=w; else if(k==11)K3.z+=w; else if(k==12)K3.w+=w; }
vec3 landColour(vec2 p){ p+=(vec2(vn(p*1.9),vn(p*1.9+31.7))-.5)*.62+(vec2(vn(p*6.),vn(p*6.+11.))-.5)*.14; float r=p.y/1.5,q=p.x/1.7320508-r*.5,a=fract(q),b=fract(r); int fq=int(floor(q)),fr=int(floor(r)); vec3 w,c=vec3(0.); K1=vec4(0.);K2=vec4(0.);K3=vec4(0.);
 bool lo=a+b<1.; w=lo?vec3(1.-a-b,a,b):vec3(a+b-1.,1.-a,1.-b); w=w*w*w; w/=w.x+w.y+w.z; if(lo){corner(fq,fr,w.x,c);corner(fq+1,fr,w.y,c);corner(fq,fr+1,w.z,c);}else{corner(fq+1,fr+1,w.x,c);corner(fq,fr+1,w.y,c);corner(fq+1,fr,w.z,c);} return c; }
float crack(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+17.3)); float d=length(g+o-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
float dots(vec2 p,float n,float r){ p*=n; vec2 i=floor(p); vec2 o=vec2(h21(i),h21(i+5.7))*.6+.2; return 1.-smoothstep(r*.7,r,length(fract(p)-o)); }`;
export function groundMaterial(o = null) {
  const m = new THREE.MeshLambertMaterial({ flatShading: true });
  m.onBeforeCompile = s => {
    if (o) { s.uniforms.tint = { value: o.tint }; s.uniforms.grid = { value: o.grid }; s.uniforms.t = o.time; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp; varying float vTop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 gw=vec4(transformed,1.); vTop=99.;\n#ifdef USE_INSTANCING\ngw=instanceMatrix*gw; vTop=instanceMatrix[3].y;\n#endif\nvW=(modelMatrix*gw).xyz; vUp=step(.5,normal.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp; varying float vTop;\n' + NOISE + (o ? MIX3 : '')).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c=diffuseColor.rgb; float a=fb(vW.xz*.9), b=fb(vW.xz*2.3+20.), d=fb(vW.xz*7.); ${o ? 'gGlow=vec3(0.); c=landColour(vW.xz);' : ''} float green=smoothstep(.02,.12,c.g-c.r*.86);
        vec3 lush=mix(c*vec3(.86,.93,.8),c*vec3(1.13,1.09,.95),smoothstep(.3,.7,a)); lush=mix(lush,vec3(.60,.47,.23),green*${o ? '.5' : '.62'}*smoothstep(.60,.76,b)); lush*=.93+.14*d;
        ${o ? `vec2 p=vW.xz; float far=smoothstep(.02,.004,fwidth(p.x));
        if(K1.x>.01){ float rip=sin(p.x*9.+p.y*21.+fb(p*1.3)*9.); lush=mix(lush,c*(.96+.05*rip+.1*(a-.5)),K1.x); lush=mix(lush,vec3(1.,.93,.78),K1.x*.8*far*dots(p,4.5,.07)); }
        if(K1.y>.01){ float k=crack(p*1.35+a); lush=mix(lush,c*(.62+.75*b),K1.y); float g=(1.-smoothstep(.02,.1,k))*smoothstep(.45,.62,fb(p*.7+3.)); gGlow+=vec3(1.9,.42,.05)*g*K1.y*(.75+.25*sin(t*1.3+a*9.)); lush*=1.-.7*g*K1.y; lush=mix(lush,vec3(.35,.32,.3),K1.y*.4*smoothstep(.62,.8,d)); }
        if(K1.z>.01){ lush=mix(lush,c*mix(vec3(.55,.5,.72),vec3(1.05,1.12,.86),smoothstep(.35,.65,b)),K1.z); gGlow+=vec3(.32,.12,.6)*K1.z*far*dots(p+a*.2,3.1,.05)*(.6+.4*sin(t*1.7+a*20.)); }
        if(K1.w>.01){ float k=crack(p*2.1); float s4=smoothstep(.42,.6,fb(p*.8+9.)); vec3 st=mix(vec3(.17,.25,.08),vec3(.42,.40,.34)*(.82+.4*d),smoothstep(.05,.13,k)); lush=mix(lush,st,K1.w*s4*.9); }
        if(K2.x>.01){ float st=vn(vec2(p.x*26.+p.y*6.,p.y*5.)); lush=mix(lush,c*(.72+.56*st),K2.x); }
        if(K2.y>.01){ lush=mix(lush,c*(.78+.5*b),K2.y); float g=dots(p,7.,.09)*far; lush=mix(lush,vec3(1.,.72,.12),K2.y*g); gGlow+=vec3(.7,.45,.05)*K2.y*g*smoothstep(.6,1.,sin(t*1.6+h21(floor(p*7.))*40.)); }
        if(K2.z>.01){ lush=mix(lush,c*(.85+.32*a),K2.z); float h=h21(floor(p*8.)+2.); vec3 fl=h<.35?vec3(1.,.42,.66):h<.65?vec3(1.,.95,.9):h<.85?vec3(1.,.82,.2):vec3(.6,.4,1.); lush=mix(lush,fl,K2.z*far*dots(p,8.,.13)*step(.38,b)); }
        if(K2.w>.01){ float k=crack(p*1.1+4.); lush=mix(lush,c*(.72+.42*b)*(.8+.2*smoothstep(.02,.12,k)),K2.w); lush=mix(lush,vec3(.86,.88,.9),K2.w*.55*smoothstep(.55,.75,a)); }
        if(K3.x>.01) lush=mix(lush,c*(.6+.75*b)*(1.-.35*smoothstep(.55,.7,vn(p*4.))),K3.x);
        if(K3.y>.01){ lush=mix(lush,c*(.62+.7*b),K3.y); float q=fb(p*.85+5.), o=smoothstep(.5,.535,q)*K3.y; vec3 oil=vec3(.012,.01,.018); float sw=fb(p*1.7+vec2(t*.02,-t*.015)); oil+=(.5+.5*cos(6.283*(sw*2.6+vec3(0.,.33,.67))))*vec3(.075,.055,.1)*smoothstep(.46,.62,sw); oil+=vec3(.5,.52,.6)*smoothstep(.02,.0,abs(vn(p*2.6+vec2(t*.06,0.))-.62))*.35; lush=mix(lush,vec3(.10,.085,.06),smoothstep(.45,.5,q)*K3.y*.8); lush=mix(lush,oil,o); gGlow+=oil*o*.35; }
        if(K3.z>.01){ lush=mix(lush,c*mix(vec3(.62,.74,.6),vec3(1.12,1.14,1.),smoothstep(.3,.7,b)),K3.z); float mi=smoothstep(.42,.72,fb(p*.5+vec2(t*.045,t*.02))); lush=mix(lush,vec3(.80,.88,.84),mi*.6*K3.z); }
        if(K3.w>.01){ float rip=sin(p.x*8.+p.y*19.+fb(p*1.3)*9.); lush=mix(lush,c*(.95+.05*rip+.1*(a-.5)),K3.w); lush=mix(lush,vec3(1.,.55,.52),K3.w*.75*far*dots(p,5.,.06)); lush=mix(lush,vec3(1.),K3.w*.8*far*dots(p+3.7,4.1,.05)); }
        #ifdef RAMP
        lush=mix(lush,vec3(.396,.262,.112)*(.85+.3*d)*vColor.g,vColor.r); // worn path up a ramp
        #endif` : ''}
        vec3 side=mix(vec3(.36,.24,.13),vec3(.27,.17,.09),step(.5,fract(vW.y*7.+a*.8))); ${o ? 'side*=.62+.45*smoothstep(0.,.3,vW.y)+.25*(b-.5); side=mix(side,vec3(.33,.31,.27),.55*smoothstep(.45,.6,vn(vec2(vW.x+vW.z,vW.y*3.)*3.)));' : ''} side=mix(side,c,.25); ${o ? 'side=mix(side,lush*.9,step(vTop-vW.y,.035+.06*vn(vec2(vW.x-vW.z,vW.x+vW.z)*7.)));' : ''} diffuseColor.rgb=mix(side,lush,vUp); ${o ? 'gGlow*=vUp;' : ''} }`);
    if (o) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
  };
  if (o) m.customProgramCacheKey = () => 'land'; return m;
}
// shore: see shoreTexture in biomes.js
export function waterMaterial(shore, time) {
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 1, shininess: 110, specular: 0x4a5a60 }); m.userData.t = time; m.userData.hole = { value: new THREE.Vector3(0, 0, 0) };
  m.onBeforeCompile = s => {
    s.uniforms.t = m.userData.t; s.uniforms.hole = m.userData.hole; s.uniforms.shore = { value: shore.t }; s.uniforms.box = { value: shore.box }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float t; uniform vec3 hole; uniform sampler2D shore; uniform vec4 box;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      if(hole.z>0.&&distance(vW.xz,hole.xy)<hole.z) discard; // the pit of the ogre king stays dry
      { vec2 p=vW.xz; vec4 S=texture2D(shore,(p-box.xy)/box.zw); float n=fb(p*2.4)-.5, d=S.r+n*.16, g=S.g*8.+(fb(p*.55)-.5)*1.6, w=fb(p*1.1+vec2(t*.08,t*.05));
        vec3 c=mix(vec3(.30,.70,.62),vec3(.055,.36,.46),smoothstep(.15,1.,d)*.55+.45*smoothstep(1.,2.6,g)); c=mix(c,vec3(.012,.105,.25),smoothstep(2.2,5.2,g)); c=mix(c,vec3(.08,.33,.30),S.b*.75);
        c*=.86+.34*w; c+=vec3(.0,.03,.05)*smoothstep(.5,.7,fb(p*vec2(.22,.6)+vec2(t*.03,0.)))*smoothstep(3.,5.,g); // long currents far out
        float web=1.-abs(vn(p*3.1+vec2(t*.25,t*.1))-vn(p*3.4-vec2(t*.2,t*.17)+7.)); c+=vec3(.5,.62,.5)*pow(web,14.)*.30*(1.-smoothstep(1.2,3.2,g)); // light dancing on the sand
        float q=vn(p*3.4+vec2(-t*.35,t*.22)+w*2.); c+=vec3(.5,.6,.6)*smoothstep(.86,.95,q)*.22*smoothstep(1.2,3.,g);
        float al=mix(.34,.66,smoothstep(.1,.9,d)); al=mix(al,.95,smoothstep(1.6,4.6,g)); al=max(al,S.b*.6*smoothstep(.1,.5,d));
        float r=fract(t*.11+n*.9), at=.2+.5*(1.-r), wave=smoothstep(.055,.0,abs(d-at))*sin(r*3.14159)*(1.-S.b*.8), rim=(1.-smoothstep(.0,.05,abs(d-.2-.03*sin(t*.8+p.x*2.))))*(1.-S.b*.55), foam=max(wave*.75,rim*.8)*step(S.r,.96);
        diffuseColor.rgb=mix(c,vec3(1.),foam); diffuseColor.a=max(al*smoothstep(.02,.16,S.r+.02),foam); }`);
  };
  return m;
}
