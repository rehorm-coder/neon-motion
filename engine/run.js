// Offline renderer: draws the film frame by frame. Motion blur and depth of field = average of sub-frames.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const job = window.JOB, { w: W, h: H, fps, sub = 8, shutter = 0.55 } = job;
const { spawn } = window.require('node:child_process'), ipc = window.require('electron').ipcRenderer, say = (m) => ipc.send('say', m);
try {
  await Promise.all(['400 20px AB', '800 20px MR', '700 20px JB'].map((f) => document.fonts.load(f)));
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const film = await (await import(job.film)).default({ THREE, W, H, env, words: job.words, spoken: job.spoken || job.words, warp: job.warp, dur: job.dur, title: job.title, headline: job.headline, fps, stills: job.stills || [], renderer });
  const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat };
  const rt = new THREE.WebGLRenderTarget(W, H, { ...opt, samples: job.samples ?? 4 }), acc = new THREE.WebGLRenderTarget(W, H, { ...opt, type: THREE.FloatType, depthBuffer: false });
  const add = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, k: { value: 1 / sub } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(24.))*k,1.);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false }));
  // transitions: scenes A and B are rendered separately and combined by a mask (neon shape, push, tiles)
  let mixer; const getMixer = () => mixer ||= (() => { const mk = () => new THREE.WebGLRenderTarget(W, H, { ...opt, samples: job.samples ?? 4 }), b = mk(), m = new THREE.WebGLRenderTarget(W, H, { ...opt }); for (const x of [rt, b]) { x.texture.wrapS = x.texture.wrapT = THREE.MirroredRepeatWrapping; x.texture.needsUpdate = true; } const V2 = () => ({ value: new THREE.Vector2() }), u = { A: { value: null }, B: { value: null }, mode: { value: 0 }, asp: { value: W / H }, k: { value: 0 }, c: V2(), h: V2(), rad: { value: 0 }, sA: { value: 1 }, pA: V2(), cB: V2(), sB: { value: 1 }, rim: { value: new THREE.Color() }, d: V2(), n: V2(), fade: { value: 1 } }; return { b, m, u, q: new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D A,B;uniform int mode;uniform float asp,k,rad,sA,sB,fade;uniform vec2 c,h,pA,cB,d,n;uniform vec3 rim;
vec2 U(vec2 q){return vec2(q.x/asp,q.y)+.5;}
void main(){vec2 q=vec2((u.x-.5)*asp,u.y-.5);vec3 o;
if(mode==0){vec2 e=abs(q-c)-h+rad;float s=length(max(e,0.))+min(max(e.x,e.y),0.)-rad;float w=smoothstep(.0015,-.0015,s)*fade;o=mix(texture2D(A,U((q-c)/sA+pA)).rgb,texture2D(B,U((q-cB)/sB)).rgb,w);o+=rim*(exp(-abs(s)*160.)*1.4+exp(-abs(s)*22.)*.3);}
else if(mode==1){float z=1.+.22*sin(3.14159*k);vec2 t=(u-.5)*z+.5;vec2 a=t-d*k,b=t-d*(k-1.);float g=dot(d,d*(t-.5))/dot(d,d);float s=dot(sign(d),(t-.5))+.5;s=dot(sign(d),d)>0.?s:s;float pos=dot(t-.5,d)+.5-k;float w=smoothstep(.09,-.09,pos);o=mix(texture2D(A,a).rgb,texture2D(B,b).rgb,w)+rim*exp(-abs(pos)*26.)*.5*sin(3.14159*k);}
else{vec2 g=floor(u*n),f=fract(u*n)-.5;float dl=(g.x/n.x*.7+(1.-g.y/n.y)*.3);float ph=clamp((k*1.75-dl)/.75,0.,1.);ph=ph*ph*(3.-2.*ph);float cs=cos(ph*3.14159),ac=max(abs(cs),.001);vec2 l=vec2(f.x/ac,f.y*(1.+.18*sin(ph*3.14159)));vec2 v=(g+l+.5)/n;float in1=step(abs(l.x),.5)*step(abs(l.y),.5);o=(cs>0.?texture2D(A,v).rgb:texture2D(B,v).rgb)*in1*mix(.25,1.,ac);float ed=smoothstep(.44,.5,max(abs(l.x),abs(l.y)));o+=rim*ed*in1*sin(ph*3.14159)*1.2;}
gl_FragColor=vec4(min(o,vec3(24.)),1.);}` })) }; })();
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, opt)); comp.addPass(new TexturePass(acc.texture)); const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 1.5); comp.addPass(bloom);
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, exposure: { value: 1 }, flash: { value: 0 }, vig: { value: 0.35 }, sat: { value: 1 }, deep: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float time,exposure,flash,vig,sat,deep;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);} float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time*7.13)*43758.5453);}
void main(){vec2 d=u-.5;vec3 c;float a=dot(d,d)*.006;c.r=texture2D(tDiffuse,u+d*a).r;c.g=texture2D(tDiffuse,u).g;c.b=texture2D(tDiffuse,u-d*a).b;c*=exposure*(1.-vig*smoothstep(.1,.75,length(d)));c=mix(c,vec3(1.5),flash);c=aces(c*.82);c=pow(c,vec3(1./2.2));c=clamp(mix(vec3(dot(c,vec3(.3,.59,.11))),c,sat),0.,1.);float l=max(c.r,max(c.g,c.b));c=mix(c,max(c-.012,0.),deep);c+=(h(u)-.5)*.022*mix(1.,smoothstep(.02,.25,l),deep);gl_FragColor=vec4(c,1.);}` }); comp.addPass(grade);
  const gl = renderer.getContext(), buf = new Uint8Array(W * H * 4);
  const draw = (t) => {
    renderer.setRenderTarget(acc); renderer.setClearColor(0, 1); renderer.clear(); let s;
    for (let i = 0; i < sub; i++) { s = film(Math.max(0, t + ((i / sub - 0.5) * shutter) / fps), i, sub, t); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s.scene, s.camera); let src = rt;
      if (s.mix) { const M = getMixer(), z = s.mix, uu = M.u, keep = s; const b = z.next(); renderer.setRenderTarget(M.b); renderer.clear(); renderer.render(b.scene, b.camera); for (const key of ['bloom', 'exposure', 'flash', 'vig']) s[key] = (keep[key] ?? { bloom: 0.35, exposure: 1, flash: 0, vig: 0.35 }[key]) * (1 - z.k) + (b[key] ?? { bloom: 0.35, exposure: 1, flash: 0, vig: 0.35 }[key]) * z.k; const inv = z.swap; uu.A.value = inv ? M.b.texture : rt.texture; uu.B.value = inv ? rt.texture : M.b.texture; uu.mode.value = z.mode; uu.k.value = z.k; for (const key of ['rad', 'sA', 'sB', 'fade']) uu[key].value = z[key] ?? (key === 'rad' ? 0 : 1); for (const key of ['c', 'h', 'pA', 'cB', 'd', 'n']) uu[key].value.set(...(z[key] || [0, 0])); uu.rim.value.copy(z.rim); renderer.setRenderTarget(M.m); renderer.autoClear = false; M.q.render(renderer); renderer.autoClear = true; src = M.m; }
      if (s.over) { renderer.setRenderTarget(src); renderer.autoClear = false; renderer.clearDepth(); renderer.render(s.over.scene, s.over.camera); renderer.autoClear = true; }
      add.material.uniforms.t.value = src.texture; renderer.autoClear = false; renderer.setRenderTarget(acc); add.material.blending = i ? THREE.CustomBlending : THREE.NoBlending; add.render(renderer); renderer.autoClear = true; }
    bloom.strength = s.bloom ?? 0.35; grade.uniforms.time.value = t % 7; grade.uniforms.exposure.value = s.exposure ?? 1; grade.uniforms.flash.value = s.flash ?? 0; grade.uniforms.vig.value = s.vig ?? 0.35; grade.uniforms.sat.value = s.sat ?? 1; grade.uniforms.deep.value = s.deep ?? 0; comp.render(); if (s.overlay) { renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(s.overlay, s.overlayCam); renderer.autoClear = true; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); return buf;
  };
  const list = job.times || Array.from({ length: Math.round((job.to ?? job.dur) * fps) - Math.round((job.from || 0) * fps) }, (_, i) => i / fps + Math.round((job.from || 0) * fps) / fps), raw = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-'];
  const args = job.times ? [...raw, '-vf', `vflip${job.tile ? `,scale=${job.tileW || 360}:-2,tile=${job.tile}` : ''}`, ...(job.tile ? ['-frames:v', '1'] : []), job.out] : [...raw, '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', job.out];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] }); let err = ''; ff.stderr.on('data', (d) => { err += d; }); ff.stdin.on('error', () => {}); const done = new Promise((r) => ff.on('close', r)), t0 = performance.now();
  ipc.send('cues', film.cues || []);
  for (let i = 0; i < list.length; i++) { const px = Buffer.from(draw(list[i])); if (!ff.stdin.write(px)) await Promise.race([new Promise((r) => ff.stdin.once('drain', r)), done]); if (i % 60 === 59) say(`${i + 1}/${list.length} ${((performance.now() - t0) / (i + 1)).toFixed(0)} ms/frame`); }
  ff.stdin.end(); const code = await done; say(`done: ${list.length} frames in ${((performance.now() - t0) / 1000).toFixed(1)} s ${err}`); ipc.send('end', code || 0);
} catch (e) { say('ERROR ' + (e.stack || e)); ipc.send('end', 1); }
