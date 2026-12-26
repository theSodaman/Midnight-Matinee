// Rendering core: HDR pipeline, post-processing, atmosphere, sky, environment probes, quality presets.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

export const FX_LAYER = 1; // transparent/additive effects: skipped by the ambient-occlusion prepass

export const PRESETS = {
  low:    { label: 'Low',       msaa: 0, shadow: 1024, ao: false, aoSamples: 8,  bloom: true, tex: 512,  scale: 0.75, aniso: 4,  probe: 128, fx: 0.5 },
  medium: { label: 'Medium',    msaa: 2, shadow: 2048, ao: false, aoSamples: 8,  bloom: true, tex: 1024, scale: 1.0,  aniso: 8,  probe: 256, fx: 0.75 },
  high:   { label: 'High',      msaa: 4, shadow: 2048, ao: true,  aoSamples: 8,  bloom: true, tex: 1024, scale: 1.0,  aniso: 16, probe: 256, fx: 1.0 },
  ultra:  { label: 'Cinematic', msaa: 4, shadow: 4096, ao: true,  aoSamples: 16, bloom: true, tex: 2048, scale: 1.0,  aniso: 16, probe: 512, fx: 1.0 },
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uExposure: { value: 1 }, uSaturation: { value: 1 }, uContrast: { value: 1 },
    uLift: { value: new THREE.Vector3(0, 0, 0) }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uVignette: { value: 0.35 }, uGrain: { value: 0.035 }, uCA: { value: 0.0015 }, uDamage: { value: 0 }, uBlur: { value: 0 },
    uFade: { value: 0 }, uFlash: { value: 0 }, uAspect: { value: 1.777 }, uFocus: { value: new THREE.Vector2(0.5, 0.5) }, uDesat: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tDiffuse; uniform float uTime, uExposure, uSaturation, uContrast, uVignette, uGrain, uCA, uDamage, uBlur, uFade, uFlash, uAspect, uDesat;
    uniform vec3 uLift, uGain; uniform vec2 uFocus; varying vec2 vUv;
    vec3 RRTAndODTFit(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
    vec3 aces(vec3 c){
      const mat3 inM = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
      const mat3 outM = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
      c = inM*c; c = RRTAndODTFit(c); c = outM*c; return clamp(c, 0.0, 1.0);
    }
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(max(c, vec3(0.0)), vec3(1.0/2.4))-0.055, step(vec3(0.0031308), c)); }
    void main(){
      vec2 uv = vUv; vec2 c = uv - uFocus; float r2 = dot(c*vec2(uAspect,1.0), c*vec2(uAspect,1.0));
      vec3 col;
      if (uBlur > 0.001) {            // radial speed blur
        vec3 acc = vec3(0.0); float amt = uBlur * smoothstep(0.02, 0.5, r2);
        for (int i = 0; i < 10; i++) { float t = float(i)/9.0; acc += texture2D(tDiffuse, uv - c*amt*t*0.12).rgb; }
        col = acc/10.0;
      } else {
        float ca = uCA*(0.4 + r2*3.0) + uDamage*0.004;
        col.r = texture2D(tDiffuse, uv + c*ca).r; col.g = texture2D(tDiffuse, uv).g; col.b = texture2D(tDiffuse, uv - c*ca).b;
      }
      col *= uExposure;
      col *= 1.0 - uVignette * smoothstep(0.15, 1.1, r2*1.25);
      col = aces(col);
      col = col*uGain + uLift*(1.0 - col);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSaturation*(1.0 - uDesat));
      col = (col - 0.5)*uContrast + 0.5;
      col = mix(col, vec3(0.55, 0.02, 0.01)*(0.4 + l), uDamage * smoothstep(0.08, 0.7, r2));
      col += uFlash;
      col = toSRGB(clamp(col, 0.0, 1.0));
      float g = hash(uv*vec2(1920.0, 1080.0) + fract(uTime)*371.0) - 0.5;
      col += g * uGrain * (1.0 - l*0.6);
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// Guards the HDR chain: one bad pixel (NaN/Inf) would otherwise be smeared across the screen by bloom.
const SanitizeShader = { uniforms: { tDiffuse: { value: null } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `precision highp float; uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c.rgb)) || any(isinf(c.rgb))) c.rgb = vec3(0.0); gl_FragColor = vec4(clamp(c.rgb, 0.0, 48.0), 1.0); }` };

const SkyShader = {
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `
    precision highp float;
    uniform vec3 uTop, uHorizon, uGround, uSunDir, uSunColor, uCloudColor, uCloudShade; uniform float uSunSize, uStars, uClouds, uTime, uHaze;
    varying vec3 vDir;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    float hash3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a*noise(p); p = p*2.03 + 17.0; a *= 0.5; } return s; }
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.5));
      col = mix(col, uGround, smoothstep(0.0, -0.18, h));
      float sd = max(dot(d, uSunDir), 0.0);
      col += uSunColor * (pow(sd, 6.0)*0.06 + pow(sd, 48.0)*0.18) * uHaze;
      if (uStars > 0.0 && h > -0.05) {
        vec3 p = d*220.0; vec3 ip = floor(p); float s = hash3(ip);
        float tw = 0.6 + 0.4*sin(uTime*2.0 + s*90.0);
        float star = step(0.9965, s) * smoothstep(0.75, 0.0, length(fract(p)-0.5)) * tw;
        col += vec3(0.8, 0.9, 1.0) * star * uStars * smoothstep(-0.05, 0.25, h);
      }
      if (uClouds > 0.0 && h > 0.0) {
        vec2 cuv = d.xz/(h + 0.12)*0.55 + vec2(uTime*0.006, uTime*0.002);
        float c = fbm(cuv*1.3); float c2 = fbm(cuv*1.3 + uSunDir.xz*0.12);
        float cover = smoothstep(1.0 - uClouds, 1.0 - uClouds + 0.35, c);
        float lit = clamp((c - c2)*3.0 + 0.5, 0.0, 1.0);
        vec3 cc = mix(uCloudShade, uCloudColor, lit) + uSunColor*pow(sd, 10.0)*0.05*lit;
        col = mix(col, cc, cover * smoothstep(0.0, 0.18, h) * 0.92);
      }
      float disc = smoothstep(cos(uSunSize), cos(uSunSize*0.82), dot(d, uSunDir));
      col += uSunColor * disc;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

let atmoKey = 0;
// Height fog with sun in-scatter, compiled into every fogged material (constants are baked per level).
export function setAtmosphere(a) {
  const v3 = (c) => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
  const sd = a.sunDir.clone().normalize();
  THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif`;
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogWorld = (inverse(viewMatrix) * mvPosition).xyz;\n#endif`;
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif`;
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    vec3 fogV = vFogWorld - cameraPosition; float fogDist = length(fogV); vec3 fogDir = fogV / max(fogDist, 1e-4);
    float fogHf = ${a.falloff.toFixed(5)}; float fogT = fogDir.y * fogHf;
    float fogK = abs(fogT) > 1e-4 ? (1.0 - exp(-fogDist*fogT))/fogT : fogDist;
    #ifdef FOG_EXP2
      float fogDen = fogDensity;
    #else
      float fogDen = 0.01;
    #endif
    float fogAmt = fogDen * exp(clamp(-(cameraPosition.y - (${a.base.toFixed(3)}))*fogHf, -8.0, 8.0)) * fogK;
    float fogFactor = 1.0 - exp(-fogAmt);
    float fogSun = pow(max(dot(fogDir, vec3(${sd.x.toFixed(5)},${sd.y.toFixed(5)},${sd.z.toFixed(5)})), 0.0), ${(a.sunPow || 8).toFixed(1)});
    vec3 fogCol = mix(fogColor, ${v3(a.sunFog)}, fogSun);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogCol, clamp(fogFactor, 0.0, 1.0));
  #endif`;
  atmoKey++;
}
THREE.Material.prototype.customProgramCacheKey = function () { return atmoKey + ':' + (this.onBeforeCompile ? this.onBeforeCompile.toString().length : 0) + (this.userData.pk || ''); };

export function detectGPU(gl) {
  let name = 'Unknown GPU';
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); if (e) name = gl.getParameter(e.UNMASKED_RENDERER_WEBGL) || name; } catch (_) {}
  let tier = 'medium';
  if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(name)) tier = 'low';
  else if (/RTX\s*(50|40)\d\d|RTX\s*30[6789]0|RX\s*(79|78|77|90|69|68)\d\d|Arc.*(B5|A7)/i.test(name)) tier = 'ultra';
  else if (/RTX|GTX\s*1[06][5678]0|RX\s*\d{4}|Apple M[2-9]|Arc/i.test(name)) tier = 'high';
  else if (/Intel|UHD|Iris|Adreno|Mali|Apple/i.test(name)) tier = 'medium';
  return { name, tier };
}

export class Gfx {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false, preserveDrawingBuffer: !!opts.preserve });
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace; r.info.autoReset = false;
    this.gpu = detectGPU(r.getContext());
    this.maxAniso = r.capabilities.getMaxAnisotropy();
    this.camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.05, 3000);
    this.camera.layers.enable(FX_LAYER);
    this.scene = new THREE.Scene();
    this.presetName = opts.preset || this.gpu.tier; this.q = { ...PRESETS[this.presetName] };
    this.userScale = opts.scale || 1; this.dynScale = 1; this.dynamicRes = opts.dynamicRes !== false; this.targetFps = 60;
    this.time = 0; this._ft = 16; this._lastDyn = 0;
    this.sky = null; this.sun = null; this.pmrem = new THREE.PMREMGenerator(r); this._envRT = null;
    this.fixedSize = opts.fixedSize || null;
    this._build(); this.resize();
  }
  get grade() { return this.gradePass.uniforms; }
  setPreset(name) { this.presetName = name; this.q = { ...PRESETS[name] }; this._build(); this.resize(); }
  _build() {
    const r = this.renderer;
    if (this.composer) { this.composer.dispose(); this.gtao && this.gtao.dispose && this.gtao.dispose(); this.bloom && this.bloom.dispose(); }
    const old = this.gradePass ? this.gradePass.uniforms : null;
    const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: this.q.msaa, depthBuffer: true });
    const c = this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(this.scene, this.camera); c.addPass(this.renderPass);
    this.gtao = null;
    if (this.q.ao) {
      const g = this.gtao = new GTAOPass(this.scene, this.camera, 8, 8);
      g.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: this.q.aoSamples, distanceFallOff: 1.0, screenSpaceRadius: false });
      g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 2, rings: 2, samples: 12 });
      g.blendIntensity = 0.95;
      const cam = this.camera, orig = g.render.bind(g);
      g.render = (...args) => { cam.layers.disable(FX_LAYER); try { orig(...args); } finally { cam.layers.enable(FX_LAYER); } };
      c.addPass(g);
    }
    c.addPass(new ShaderPass(SanitizeShader));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(8, 8), 0.32, 0.75, 1.0);
    this.bloom.enabled = this.q.bloom; c.addPass(this.bloom);
    this.gradePass = new ShaderPass(GradeShader); c.addPass(this.gradePass);
    if (old) for (const k in old) { const v = old[k].value; if (v && v.copy) this.gradePass.uniforms[k].value.copy(v); else if (k !== 'tDiffuse') this.gradePass.uniforms[k].value = v; }
    r.shadowMap.needsUpdate = true;
  }
  setScene(scene) { this.scene = scene; this.renderPass.scene = scene; if (this.gtao) this.gtao.scene = scene; }
  pixelSize() {
    if (this.fixedSize) return this.fixedSize;
    const dpr = Math.min(window.devicePixelRatio || 1, 3), s = this.q.scale * this.userScale * this.dynScale;
    const w = Math.max(320, Math.round(this.canvas.clientWidth * dpr * s)), h = Math.max(180, Math.round(this.canvas.clientHeight * dpr * s));
    const maxPx = 3840 * 2160 * 1.6; const k = Math.min(1, Math.sqrt(maxPx / (w * h)));
    return [Math.round(w * k), Math.round(h * k)];
  }
  resize() {
    const [w, h] = this.pixelSize(); if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.gradePass.uniforms.uAspect.value = w / h;
  }
  // --- sky / sun / environment ---
  makeSky(p) {
    if (this.sky) { this.sky.geometry.dispose(); this.sky.material.dispose(); }
    const u = {
      uTop: { value: new THREE.Color(p.top) }, uHorizon: { value: new THREE.Color(p.horizon) }, uGround: { value: new THREE.Color(p.ground) },
      uSunDir: { value: p.sunDir.clone().normalize() }, uSunColor: { value: new THREE.Color(p.sunColor).multiplyScalar(p.sunPower || 1) },
      uSunSize: { value: p.sunSize || 0.03 }, uStars: { value: p.stars || 0 }, uClouds: { value: p.clouds || 0 }, uTime: { value: 0 }, uHaze: { value: p.haze ?? 1 },
      uCloudColor: { value: new THREE.Color(p.cloudColor || 0xffffff) }, uCloudShade: { value: new THREE.Color(p.cloudShade || 0x444444) },
    };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SkyShader.vertexShader, fragmentShader: SkyShader.fragmentShader, side: THREE.BackSide, depthWrite: false, fog: false });
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), m);
    sky.frustumCulled = false; sky.renderOrder = -100; sky.layers.set(FX_LAYER);
    return sky;
  }
  makeSun(scene, dir, color, intensity, range = 70) {
    const sun = this.sun = new THREE.DirectionalLight(color, intensity);
    sun.castShadow = true; const s = sun.shadow; s.mapSize.set(this.q.shadow, this.q.shadow);
    s.camera.left = -range; s.camera.right = range; s.camera.top = range; s.camera.bottom = -range; s.camera.near = 1; s.camera.far = 420;
    s.bias = -0.00025; s.normalBias = 0.035; s.radius = 2.2;
    sun.userData.dir = dir.clone().normalize(); sun.userData.range = range;
    scene.add(sun); scene.add(sun.target); return sun;
  }
  followSun(p) {
    const sun = this.sun; if (!sun) return; const d = sun.userData.dir, r = sun.userData.range, texel = (2 * r) / sun.shadow.mapSize.x * 4;
    const x = Math.round(p.x / texel) * texel, y = Math.round(p.y / texel) * texel, z = Math.round(p.z / texel) * texel;
    sun.target.position.set(x, y, z); sun.position.set(x + d.x * 200, y + d.y * 200, z + d.z * 200); sun.target.updateMatrixWorld();
  }
  // Capture the lit level once into a cube map and use it for reflections on every PBR surface.
  captureEnv(scene, pos) {
    const r = this.renderer, size = this.q.probe;
    const skyOnly = new THREE.Scene(); const s2 = this.sky.clone(); s2.layers.set(0); skyOnly.add(s2);
    const base = this.pmrem.fromScene(skyOnly, 0, 1, 5000); scene.environment = base.texture;
    const cubeRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    const cc = new THREE.CubeCamera(0.3, 2500, cubeRT); cc.position.copy(pos); cc.layers.enable(FX_LAYER);
    for (const c of cc.children) c.layers.enable(FX_LAYER);
    const auto = r.shadowMap.autoUpdate; cc.update(r, scene); r.shadowMap.autoUpdate = auto;
    const env = this.pmrem.fromCubemap(cubeRT.texture);
    if (this._envRT) this._envRT.dispose(); this._envRT = env; scene.environment = env.texture;
    base.dispose(); cubeRT.dispose(); r.setRenderTarget(null);
    return env.texture;
  }
  render(dt, realDt) {
    this.time += dt;
    if (this.sky) { this.sky.position.copy(this.camera.position); this.sky.material.uniforms.uTime.value = this.time; }
    this.gradePass.uniforms.uTime.value = this.time;
    this.renderer.info.reset();
    this.composer.render(dt);
    if (this.dynamicRes && realDt && !this.fixedSize) {
      this._ft += (realDt * 1000 - this._ft) * 0.05; this._lastDyn += realDt;
      if (this._lastDyn > 1.2) {
        const budget = 1000 / this.targetFps; let s = this.dynScale;
        if (this._ft > budget * 1.12 && s > 0.5) s = Math.max(0.5, s - 0.1); else if (this._ft < budget * 0.72 && s < 1) s = Math.min(1, s + 0.1);
        if (s !== this.dynScale) { this.dynScale = s; this.resize(); } this._lastDyn = 0;
      }
    }
  }
}
