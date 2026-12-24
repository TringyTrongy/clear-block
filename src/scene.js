import { GLASS, SUN } from './lens.js';

const SPAN = 1.4, THICK = 0.11; // the light map covers this many block-widths; the block's thickness
const head = '#version 300 es\nprecision highp float;precision highp int;\n';
const V_LIGHT = `${head}uniform sampler2D tilt;uniform float h;uniform int n;out vec2 src;out vec2 dst;
void main(){ivec2 c=ivec2(gl_VertexID%n,gl_VertexID/n);vec2 t=texelFetch(tilt,c,0).xy;
 float k=1.-${GLASS * GLASS}*(1.-1./(1.+dot(t,t)));vec2 d=vec2(0.);if(k>0.){vec3 N=vec3(t,-1.)/sqrt(1.+dot(t,t));float q=${GLASS}*(-N.z)-sqrt(k);vec3 o=vec3(0.,0.,${GLASS})+q*N;d=o.xy/o.z;}
 src=vec2(c)/float(n-1)-.5;dst=src+d*h;gl_Position=vec4(dst/${SPAN / 2},0.,1.);}`;
const F_LIGHT = `${head}in vec2 src;in vec2 dst;uniform float px;uniform float unit;out vec4 o;
void main(){vec2 a=dFdx(src),b=dFdy(src);float l=abs(a.x*b.y-a.y*b.x)/(px*px);o=vec4(min(l,40.)*unit);}`;
const V_FULL = `${head}out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const F_SOFT = `${head}in vec2 uv;uniform sampler2D light;uniform float r;uniform float unit;out vec4 o;
void main(){vec2 p=(uv-.5)*${SPAN};float s=0.,c=0.;for(int i=0;i<40;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/40.)*r;vec2 e=q*vec2(cos(a),sin(a));vec2 w=p+e;s+=textureLod(light,w/${SPAN}+.5,0.).r;vec2 b=.5-abs(w);c+=smoothstep(-.0008,.0008,min(b.x,b.y));}
 o=vec4((1.-c/40.)+.92*s/40./unit);}`;
const F_SCENE = `${head}in vec2 uv;uniform sampler2D soft,tilt,tile;uniform vec2 res,shift;uniform float h,zoom,aim;out vec4 o;
const float E=.92;const float G=${GLASS};
float sun(vec2 p){vec2 q=vec2(p.x,-p.y)/${SPAN}+.5;if(any(lessThan(q,vec2(.002)))||any(greaterThan(q,vec2(.998))))return 1.;return textureLod(soft,q,0.).r;}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
vec3 sky(vec3 p,vec3 d){ // open courtyard above, eaves round it
 if(d.z<.02)return vec3(.05,.03,.025);vec3 q=p+d*(6.-p.z)/d.z;float e=q.x*.8+q.y*.45-2.12;return mix(vec3(1.5,1.62,1.75),vec3(.05,.035,.03),smoothstep(-.05,.05,e));}
vec3 ground(vec3 p,vec3 d){
 vec2 q=p.xy;float cloud=noise(q*1.7)*.6+noise(q*5.)*.28+noise(q*19.)*.12;
 vec3 a=vec3(.27,.0185,.0095)*(.88+.24*cloud);
 float y=-q.y-.64;const float T=.24; // the tiled band in front of the light
 if(y>-.03&&y<T+.03){a=vec3(.012);if(y>0.&&y<T){vec2 t=vec2(q.x/T,y/T);a=textureLod(tile,t,clamp(log2(512.*T/zoom/res.y*1.6),0.,6.)).rgb;a*=a;float g=min(min(fract(t.x),1.-fract(t.x)),min(t.y,1.-t.y));a*=mix(.55,1.,smoothstep(0.,.012,g));}}
 float l=sun(q);vec3 c=a*(vec3(.16,.19,.25)+vec3(1.75,1.62,1.42)*l);
 c+=vec3(1.,.62,.27)*pow(max(l-1.05,0.),1.3)*.32; // polish scatters the brightest light back as white
 float f=.035+.7*pow(1.-max(-d.z,0.),5.);vec3 r=normalize(vec3(d.xy+(vec2(noise(q*3.1),noise(q*3.1+9.))-.5)*.035,-d.z));float t=h/max(r.z,.05);vec2 b=abs(p.xy+r.xy*t);float hit=1.-smoothstep(.47,.53,max(b.x,b.y)); // polished: it mirrors the courtyard, softly, and the block
 return c+f*mix(sky(p,r)*.34,vec3(.42,.62,.6),hit*.8);}
vec3 face(vec2 p){vec2 t=textureLod(tilt,vec2(p.x,-p.y)+.5,0.).xy;return normalize(vec3(-t.x,t.y,-1.));} // outward normal of the carved underside
vec3 rim(vec3 p,vec3 lo,vec3 hi){vec3 e=min(p-lo,hi-p);float m=min(max(e.x,e.y),min(max(e.x,e.z),max(e.y,e.z)));return vec3(.8,.95,.92)*(1.-smoothstep(.003,.009,m))*.75;}
vec3 follow(vec3 c,vec3 d){
 vec3 lo=vec3(-.5,-.5,h),hi=vec3(.5,.5,h+${THICK}),i=1./d,a=(lo-c)*i,b=(hi-c)*i,m=min(a,b),M=max(a,b);float t0=max(max(m.x,m.y),m.z),t1=min(min(M.x,M.y),M.z);
 if(t0>t1||t1<0.){float t=-c.z/d.z;return d.z<0.?ground(c+d*t,d):sky(c,d);}
 vec3 p=c+d*t0,N=m.x==t0?vec3(-sign(d.x),0.,0.):m.y==t0?vec3(0.,-sign(d.y),0.):vec3(0.,0.,-sign(d.z));
 float F=.04+.96*pow(1.-max(dot(-d,N),0.),5.);vec3 sum=F*sky(p,reflect(d,N))+rim(p,lo,hi),r=refract(d,N,1./G),tint=vec3(1.),q=vec3(0.),w=vec3(0.);bool open=true;float f=0.;
 for(int k=0;k<4;k++)if(open){i=1./r;a=(lo-p)*i;b=(hi-p)*i;M=max(a,b);t1=min(min(M.x,M.y),M.z);p+=r*t1;tint*=exp(-t1*vec3(.34,.10,.14));
  if(M.x==t1)N=vec3(sign(r.x),0.,0.);else if(M.y==t1)N=vec3(0.,sign(r.y),0.);else if(r.z>0.)N=vec3(0.,0.,1.);else N=face(p.xy);
  vec3 e=refract(r,-N,G);if(dot(e,e)>0.){open=false;q=p;w=e;f=.04+.96*pow(1.-max(dot(e,N),0.),5.);}else{r=reflect(r,-N);p+=r*1e-4;}}
 if(open)return sum+tint*mix(vec3(.10,.16,.15),vec3(.55,.72,.68),smoothstep(0.,1.,(p.z-h)/.11));
 vec3 seen=w.z<0.?ground(q+w*(-q.z/w.z),w):sky(q,w);return sum+(1.-F)*tint*((1.-f)*seen+f*vec3(.3,.36,.4));}
void main(){vec2 s=((gl_FragCoord.xy-.5*res)/res.y-shift)*zoom;
 vec3 f=normalize(vec3(0.,cos(E),-sin(E))),x=vec3(1.,0.,0.),u=cross(x,f);vec3 at=vec3(0.,0.,aim);vec3 c=at-f*6.2;vec3 col=vec3(0.);
 vec2 k=vec2(.25)*zoom/res.y,e=s+k;col+=follow(c,normalize(f*6.2+x*e.x+u*e.y));e=s-k;col+=follow(c,normalize(f*6.2+x*e.x+u*e.y));col*=.5;
 col=1.-exp(-col*1.18);col=pow(col,vec3(1./2.2));o=vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,1.);}`;

/** One Athangudi-style cement tile, drawn once: a quarter flower in each corner and a star in the middle. */
function tileArt() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const ink = '#17130f', white = '#f1ede2', must = '#e0a11b', green = '#0f5b3d', red = '#a32417';
  x.fillStyle = white; x.fillRect(0, 0, 512, 512);
  const petal = (len, wide) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(wide, len * 0.3, wide, len * 0.72, 0, len); x.bezierCurveTo(-wide, len * 0.72, -wide, len * 0.3, 0, 0); x.fill(); };
  for (const [a, b] of [[0, 0], [512, 0], [0, 512], [512, 512]]) { x.save(); x.translate(a, b); x.fillStyle = green; x.beginPath(); x.arc(0, 0, 218, 0, 7); x.fill(); x.fillStyle = white; x.beginPath(); x.arc(0, 0, 196, 0, 7); x.fill(); x.fillStyle = ink; for (let i = 0; i < 12; i++) { x.save(); x.rotate((i + 0.5) / 12 * 6.2832); petal(186, 34); x.restore(); } x.fillStyle = must; x.beginPath(); x.arc(0, 0, 58, 0, 7); x.fill(); x.fillStyle = red; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); x.restore(); }
  x.translate(256, 256); x.fillStyle = red; for (let i = 0; i < 4; i++) { x.save(); x.rotate((i + 0.5) / 4 * 6.2832); petal(118, 40); x.restore(); } x.fillStyle = must; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i / 4 * 6.2832); petal(150, 38); x.restore(); } x.fillStyle = ink; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill();
  return c;
}

export function scene(cv, n) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const deep = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), unit = deep ? 1 : 1 / 12;
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
  const A = make(V_LIGHT, F_LIGHT), B = make(V_FULL, F_SOFT), C = make(V_FULL, F_SCENE), M = 1024;
  const tex = (w, h, inf, fmt, type, data, min = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, type, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const tilt = tex(n, n, gl.RG16F, gl.RG, gl.FLOAT, new Float32Array(n * n * 2));
  const map = () => deep ? tex(M, M, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null) : tex(M, M, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null), light = map(), soft = map();
  const into = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }, fl = into(light), fs = into(soft);
  const tile = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tile); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, tileArt()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const ix = new Uint32Array((n - 1) * (n - 1) * 6); let k = 0; for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const i = y * n + x; ix.set([i, i + 1, i + n, i + 1, i + n + 1, i + n], k); k += 6; }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  const use = (P, pairs) => { gl.useProgram(P.p); pairs.forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[name], i); }); };
  return {
    shape(data) { gl.bindTexture(gl.TEXTURE_2D, tilt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RG, gl.FLOAT, data); },
    draw({ h, shift, zoom, aim }) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fl); gl.viewport(0, 0, M, M); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      use(A, [['tilt', tilt]]); gl.uniform1f(A.u.h, h); gl.uniform1i(A.u.n, n); gl.uniform1f(A.u.px, SPAN / M); gl.uniform1f(A.u.unit, unit); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fs); use(B, [['light', light]]); gl.uniform1f(B.u.r, Math.max(0.0008, h * Math.tan(SUN))); gl.uniform1f(B.u.unit, unit); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); use(C, [['soft', soft], ['tilt', tilt], ['tile', tile]]);
      gl.uniform2f(C.u.res, cv.width, cv.height); gl.uniform2f(C.u.shift, ...shift); gl.uniform1f(C.u.h, h); gl.uniform1f(C.u.zoom, zoom); gl.uniform1f(C.u.aim, aim); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
