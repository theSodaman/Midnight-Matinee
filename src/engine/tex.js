// GPU-synthesised PBR texture sets (albedo / normal / AO-roughness-metal) and the shared material library.
// Every surface in the game is generated here at load time: no image files.
import * as THREE from 'three';

const NOISE = `
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vn(vec2 p, vec2 per, float seed){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0); vec2 o = vec2(seed*17.31, seed*5.77);
  float a = h21(mod(i, per)+o), b = h21(mod(i+vec2(1,0), per)+o), c = h21(mod(i+vec2(0,1), per)+o), d = h21(mod(i+vec2(1,1), per)+o);
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
float fbm(vec2 uv, vec2 f, int oct, float seed){ float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 9; i++){ if (i >= oct) break; s += a*vn(uv*f, f, seed + float(i)); n += a; f *= 2.0; a *= 0.5; } return s/n; }
vec3 vor(vec2 uv, vec2 f, float seed){ vec2 p = uv*f; vec2 i = floor(p), fr = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)); vec2 c = mod(i+g, f); vec2 o = h22(c + seed*3.7); vec2 r = g + o - fr; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; id = h21(c + seed + 7.1); } else if (d < d2) d2 = d; }
  return vec3(sqrt(d1), sqrt(d2), id); }
// brick layout: returns local uv (xy), brick id (z), distance to nearest edge in brick units (w)
vec4 bricks(vec2 uv, vec2 n, float seed){ vec2 p = uv*n; float row = floor(p.y); p.x += mod(row, 2.0)*0.5; vec2 c = floor(p); vec2 f = fract(p);
  float id = h21(vec2(mod(c.x, n.x), row) + seed); vec2 e = min(f, 1.0-f) * vec2(n.y/n.x*2.0, 1.0); return vec4(f, id, min(e.x, e.y)); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0); return length(pa - ba*h); }
`;

// Each recipe fills Surf s for a tiling uv in [0,1). uA / uB are per-variant parameters.
const R = {
  concrete: `
    float n1 = fbm(uv, vec2(4.), 6, 1.), n2 = fbm(uv, vec2(40.), 4, 2.), pores = smoothstep(0.74, 0.82, vn(uv*260., vec2(260.), 3.));
    vec2 f = abs(fract(uv*2.) - 0.5); float seam = smoothstep(0.490, 0.498, max(f.x, f.y));
    float hole = smoothstep(0.030, 0.020, length(fract(uv*4. + 0.5) - 0.5));
    float streak = smoothstep(0.45, 0.9, fbm(uv, vec2(24., 2.), 4, 5.)) * (0.5 + 0.5*fbm(uv, vec2(3.), 3, 8.));
    s.h = 0.55 + 0.22*(n2-0.5) + 0.25*(n1-0.5) - seam*0.5 - hole*0.55 - pores*0.2;
    s.col = vec3(0.47, 0.465, 0.45)*(0.72 + 0.5*n1) * (1.0 - 0.32*streak*uA) * (1.0 - 0.35*seam);
    s.col = mix(s.col, s.col*vec3(1.08, 1.0, 0.9), fbm(uv, vec2(2.), 3, 11.));
    s.rough = 0.86 - 0.14*n1 + 0.1*pores; s.metal = 0.0;`,
  dockfloor: `
    vec3 ag = vor(uv, vec2(110.), 1.); float n = fbm(uv, vec2(3.), 6, 2.);
    float pud = smoothstep(0.50, 0.60, fbm(uv, vec2(2.), 5, 9.)) * uA;
    vec3 cv = vor(uv, vec2(6.), 3.); float crack = smoothstep(0.014, 0.0, cv.y - cv.x) * smoothstep(0.55, 0.72, fbm(uv, vec2(5.), 3, 4.));
    vec2 f = abs(fract(uv*1.) - 0.5); float joint = smoothstep(0.494, 0.499, max(f.x, f.y));
    float base = 0.5 + 0.10*(ag.x - 0.35) + 0.25*(n - 0.5) - crack*0.45 - joint*0.5;
    s.h = mix(base, 0.36, pud);
    s.col = mix(vec3(0.20, 0.205, 0.21)*(0.6 + 0.8*n)*(0.92 + 0.16*ag.z), vec3(0.035, 0.04, 0.045), pud*0.85);
    s.col *= 1.0 - 0.5*crack; s.rough = mix(0.38 + 0.25*ag.x + 0.2*n, 0.03, pud); s.metal = 0.0;`,
  metalplate: `
    vec2 f = abs(fract(uv*2.) - 0.5); float edge = max(f.x, f.y); float seam = smoothstep(0.488, 0.497, edge);
    vec2 rp = fract(uv*16.) - 0.5; vec2 cell = floor(uv*16.); float onEdge = step(6.5, max(abs(mod(cell.x, 8.) - 3.5), abs(mod(cell.y, 8.) - 3.5))*2.0 - 0.5);
    float rivet = smoothstep(0.2, 0.12, length(rp)) * onEdge;
    float scr = fbm(uv, vec2(2., 90.), 4, 1.); float scr2 = smoothstep(0.72, 0.78, fbm(uv, vec2(60., 3.), 3, 6.));
    float rmask = fbm(uv, vec2(5.), 6, 3.); float rust = smoothstep(1.0 - uA*0.75, 1.05 - uA*0.6, rmask + smoothstep(0.3, 0.5, edge)*0.22);
    s.h = 0.5 + 0.06*(scr - 0.5) - seam*0.5 + rivet*0.4 + rust*0.12*fbm(uv, vec2(50.), 3, 4.) - scr2*0.05;
    s.col = mix(vec3(0.60, 0.61, 0.63)*(0.8 + 0.3*scr), vec3(0.36, 0.17, 0.07)*(0.5 + fbm(uv, vec2(30.), 4, 7.)), rust);
    s.rough = mix(0.32 + 0.22*scr - 0.1*scr2, 0.9, rust); s.metal = 1.0 - rust*0.85;`,
  corrugated: `
    float x = uv.x*14.0; float w = abs(fract(x) - 0.5)*2.0; float ridge = smoothstep(0.25, 0.75, w);
    float n = fbm(uv, vec2(6.), 6, 2.); float chip = smoothstep(1.0 - uA*0.7, 1.04 - uA*0.6, n + (1.0 - abs(ridge - 0.5)*2.0)*0.1 + smoothstep(0.92, 1.0, uv.y)*0.25 + smoothstep(0.08, 0.0, uv.y)*0.3);
    float drip = smoothstep(0.5, 0.9, fbm(uv, vec2(28., 2.), 4, 5.));
    s.h = 0.2 + 0.7*ridge - chip*0.05 + 0.03*vn(uv*200., vec2(200.), 1.);
    s.col = mix(vec3(0.82)*(0.85 + 0.2*n)*(1.0 - 0.25*drip), vec3(0.30, 0.15, 0.07)*(0.5 + fbm(uv, vec2(40.), 3, 9.)), chip);
    s.rough = mix(0.42 + 0.2*n, 0.92, chip); s.metal = mix(0.1, 0.5, chip);`,
  tile: `
    vec2 p = uv*4.0; vec2 f = fract(p); vec2 e2 = min(f, 1.0 - f); float e = min(e2.x, e2.y); float grout = smoothstep(0.012, 0.004, e);
    vec2 id = floor(p); float tv = h21(id + 3.0);
    vec2 w = uv + 0.08*vec2(fbm(uv, vec2(3.), 4, 1.), fbm(uv, vec2(3.), 4, 2.));
    float vein = pow(1.0 - abs(fbm(w, vec2(5.), 6, 4.)*2.0 - 1.0), 9.0);
    float n = fbm(uv, vec2(8.), 5, 6.);
    s.h = 0.6 - grout*0.5 + 0.01*n + 0.015*smoothstep(0.03, 0.012, e);
    s.col = mix(vec3(0.085, 0.09, 0.10)*(0.8 + 0.4*tv)*(0.8 + 0.4*n), vec3(0.55, 0.56, 0.58), vein*0.5);
    s.col = mix(s.col, vec3(0.03), grout); s.rough = mix(0.15 + 0.04*n + 0.05*tv*uA, 0.85, grout); s.metal = 0.0;`,
  panel: `
    vec2 p = uv*vec2(2.0, 4.0); vec2 f = fract(p); vec2 e2 = min(f, 1.0 - f)/vec2(2.0, 4.0); float e = min(e2.x, e2.y); float groove = smoothstep(0.004, 0.0015, e);
    float n = fbm(uv, vec2(6.), 5, 2.); float peel = vn(uv*300., vec2(300.), 5.);
    float scuff = smoothstep(0.62, 0.8, fbm(uv, vec2(10., 40.), 4, 7.)) * smoothstep(0.5, 0.0, fract(uv.y*4.0));
    s.h = 0.6 - groove*0.5 + 0.02*(peel - 0.5);
    s.col = vec3(0.86)*(0.92 + 0.12*n) * (1.0 - 0.25*scuff*uA) * (1.0 - 0.6*groove);
    s.rough = 0.48 + 0.2*n + 0.2*scuff; s.metal = 0.0;`,
  rock: `
    float warp = fbm(uv, vec2(3.), 5, 1.);
    float y = uv.y*10.0 + warp*2.2 + 0.4*fbm(uv, vec2(12., 2.), 3, 2.);
    float band = fract(y); float bid = h21(vec2(floor(y), 3.0));
    float ledge = smoothstep(0.0, 0.07, band)*smoothstep(1.0, 0.85, band);
    vec3 cv = vor(uv + warp*0.03, vec2(7., 3.), 4.); float crack = smoothstep(0.016, 0.0, cv.y - cv.x) * smoothstep(0.45, 0.7, fbm(uv, vec2(4.), 3, 12.));
    float er = fbm(uv, vec2(24.), 6, 5.); float pit = smoothstep(0.7, 0.85, fbm(uv, vec2(60.), 3, 6.));
    s.h = 0.45 + 0.22*(bid - 0.5) + 0.12*ledge + 0.25*(er - 0.5) - crack*0.4 - pit*0.15;
    vec3 c1 = vec3(0.62, 0.36, 0.20), c2 = vec3(0.78, 0.55, 0.33), c3 = vec3(0.50, 0.26, 0.16), c4 = vec3(0.86, 0.72, 0.52);
    vec3 col = mix(c1, c2, smoothstep(0.2, 0.8, bid)); col = mix(col, c3, smoothstep(0.75, 0.95, h21(vec2(floor(y), 9.0)))); col = mix(col, c4, smoothstep(0.86, 1.0, h21(vec2(floor(y), 5.0))));
    s.col = col*(0.7 + 0.55*er)*(1.0 - 0.3*crack)*(0.9 + 0.2*ledge); s.rough = 0.93 - 0.1*er; s.metal = 0.0;`,
  sand: `
    float n = fbm(uv, vec2(3.), 6, 1.); float w = fbm(uv, vec2(5.), 4, 2.);
    float rip = sin((uv.y*48.0 + w*5.0 + uv.x*4.0)*6.28318)*0.5 + 0.5; rip = pow(rip, 1.6) * smoothstep(0.25, 0.65, fbm(uv, vec2(4.), 3, 7.));
    float grain = vn(uv*400., vec2(400.), 3.); vec3 pb = vor(uv, vec2(28.), 6.); float peb = smoothstep(0.16, 0.08, pb.x)*step(0.86, pb.z);
    s.h = 0.4 + 0.25*(n - 0.5) + 0.16*rip + 0.05*grain + peb*0.3;
    s.col = mix(vec3(0.80, 0.62, 0.42), vec3(0.66, 0.47, 0.30), n)*(0.86 + 0.2*rip + 0.1*grain);
    s.col = mix(s.col, vec3(0.42, 0.36, 0.31)*(0.7 + 0.6*pb.z), peb); s.rough = 0.96 - 0.1*peb; s.metal = 0.0;`,
  wash: `
    float n = fbm(uv, vec2(4.), 6, 1.); vec3 g1 = vor(uv, vec2(40.), 2.); vec3 g2 = vor(uv, vec2(14.), 3.);
    float st = smoothstep(0.22, 0.10, g2.x)*step(0.6, g2.z); float gr = smoothstep(0.3, 0.1, g1.x);
    float tr = smoothstep(0.035, 0.0, abs(fract(uv.x*2.0 + 0.02*sin(uv.y*18.85)) - 0.5) - 0.07) * (0.6 + 0.4*sin(uv.y*6.28318*40.));
    float dry = smoothstep(0.04, 0.0, vor(uv, vec2(9.), 8.).y - vor(uv, vec2(9.), 8.).x) * smoothstep(0.5, 0.7, n);
    s.h = 0.4 + 0.2*(n - 0.5) + 0.12*gr + 0.3*st - tr*0.1*uA - dry*0.2;
    s.col = mix(vec3(0.70, 0.55, 0.39), vec3(0.56, 0.42, 0.30), n)*(0.85 + 0.2*g1.z);
    s.col = mix(s.col, vec3(0.5, 0.44, 0.38)*(0.6 + 0.7*g2.z), st); s.col *= 1.0 - 0.22*tr*uA - 0.35*dry; s.rough = 0.95; s.metal = 0.0;`,
  masonry: `
    vec4 b = bricks(uv, vec2(2., 4.), 1.); float n = fbm(uv, vec2(8.), 6, 2.); float fine = fbm(uv, vec2(48.), 4, 3.);
    float chipN = fbm(uv, vec2(18.), 4, 5.); float bev = smoothstep(0.0, 0.07 + 0.08*chipN, b.w);
    float mortar = smoothstep(0.02, 0.008, b.w);
    float stain = smoothstep(0.4, 0.9, fbm(uv, vec2(10., 2.), 4, 6.))*uA;
    s.h = 0.25 + 0.5*bev + 0.12*(b.z - 0.5) + 0.12*(n - 0.5) + 0.06*(fine - 0.5);
    vec3 base = mix(vec3(0.66, 0.53, 0.38), vec3(0.74, 0.63, 0.47), b.z); base = mix(base, vec3(0.55, 0.42, 0.30), smoothstep(0.6, 0.9, h21(vec2(b.z*91.0, 2.0))));
    s.col = base*(0.75 + 0.4*n)*(0.9 + 0.2*fine)*(1.0 - 0.3*stain); s.col = mix(s.col, vec3(0.20, 0.16, 0.12), mortar);
    s.rough = 0.92 - 0.08*fine; s.metal = 0.0;`,
  glyph: `
    float n = fbm(uv, vec2(8.), 6, 2.); float fine = fbm(uv, vec2(60.), 3, 3.);
    vec2 gp = uv*vec2(8., 2.); vec2 id = floor(gp); vec2 q = fract(gp) - 0.5; float k = floor(h21(id + 11.0)*6.0); float d = 1.0;
    if (k < 1.0) d = min(abs(length(q) - 0.26) - 0.03, length(q) - 0.07);
    else if (k < 2.0) d = min(min(abs(q.y - 0.18 - 0.07*sin(q.x*20.)) , abs(q.y - 0.07*sin(q.x*20. + 1.0))), abs(q.y + 0.18 - 0.07*sin(q.x*20. + 2.0))) - 0.03;
    else if (k < 3.0) d = min(sdSeg(q, vec2(-0.28, -0.22), vec2(0.0, 0.26)), min(sdSeg(q, vec2(0.0, 0.26), vec2(0.28, -0.22)), sdSeg(q, vec2(-0.28, -0.22), vec2(0.28, -0.22)))) - 0.03;
    else if (k < 4.0) d = min(min(abs(q.x + 0.2), abs(q.x)), abs(q.x - 0.2)) - 0.035 + step(0.3, abs(q.y));
    else if (k < 5.0) d = min(abs(length(q) - 0.3) - 0.025, min(abs(length(q) - 0.17) - 0.025, sdSeg(q, vec2(0.0, -0.36), vec2(0.0, 0.36)) - 0.025));
    else d = min(sdSeg(q, vec2(-0.3, 0.0), vec2(0.3, 0.0)), min(sdSeg(q, vec2(-0.16, 0.2), vec2(0.16, 0.2)), sdSeg(q, vec2(-0.24, -0.2), vec2(0.24, -0.2)))) - 0.035;
    float carve = smoothstep(0.02, -0.01, d); vec2 fb = abs(fract(uv*vec2(1., 2.)) - 0.5); float border = smoothstep(0.47, 0.485, fb.y);
    s.h = 0.6 + 0.08*(n - 0.5) + 0.04*(fine - 0.5) - carve*0.35 - border*0.3;
    vec3 base = vec3(0.70, 0.58, 0.42)*(0.78 + 0.35*n); vec3 pig = mix(vec3(0.08, 0.36, 0.38), vec3(0.62, 0.22, 0.10), step(0.5, h21(id + 4.0)));
    s.col = mix(base, mix(base*0.45, pig, 0.55*smoothstep(0.35, 0.7, fbm(uv, vec2(20.), 3, 9.))), carve); s.col *= 1.0 - 0.4*border;
    s.rough = 0.88; s.metal = 0.0;`,
  wood: `
    vec2 p = uv*vec2(4.0, 1.0); float pid = floor(p.x); float px = fract(p.x); float off = h21(vec2(pid, 7.0));
    float seam = smoothstep(0.03, 0.01, min(px, 1.0 - px)); float endj = smoothstep(0.006, 0.002, abs(fract(uv.y + off) - 0.5));
    vec2 g = vec2(uv.x*4.0, uv.y + off); float warp = fbm(g, vec2(4., 2.), 4, 1.);
    float grain = fbm(vec2(g.x + warp*0.3, g.y), vec2(64., 2.), 5, 2.); float ring = sin((g.x*18.0 + warp*9.0)*6.28318)*0.5 + 0.5;
    s.h = 0.55 + 0.12*(grain - 0.5) + 0.05*ring - seam*0.45 - endj*0.3;
    vec3 base = mix(vec3(0.34, 0.20, 0.10), vec3(0.50, 0.33, 0.18), h21(vec2(pid, 2.0)));
    s.col = base*(0.7 + 0.5*grain)*(0.88 + 0.2*ring)*(1.0 - 0.6*seam)*(1.0 - 0.3*uA*fbm(uv, vec2(6.), 4, 8.));
    s.rough = 0.72 - 0.15*ring; s.metal = 0.0;`,
  leather: `
    vec3 v = vor(uv, vec2(64.), 1.); float n = fbm(uv, vec2(6.), 5, 2.); float crease = smoothstep(0.06, 0.0, v.y - v.x);
    s.h = 0.5 + 0.25*v.x - crease*0.3 + 0.1*(n - 0.5);
    s.col = vec3(0.9)*(0.75 + 0.35*n)*(1.0 - 0.3*crease); s.rough = 0.5 + 0.25*n; s.metal = 0.0;`,
  gunmetal: `
    float n = fbm(uv, vec2(10.), 6, 1.); float fine = vn(uv*500., vec2(500.), 2.); float scr = smoothstep(0.78, 0.84, fbm(uv, vec2(3., 80.), 3, 3.)) + smoothstep(0.8, 0.86, fbm(uv, vec2(70., 4.), 3, 4.));
    float wear = smoothstep(0.62, 0.8, n)*uA;
    s.h = 0.5 + 0.04*(fine - 0.5) - 0.06*scr;
    s.col = mix(vec3(0.82)*(0.85 + 0.2*n), vec3(1.0), wear*0.5 + scr*0.35); s.rough = 0.42 + 0.14*fine - 0.14*wear - 0.1*scr; s.metal = 1.0;`,
  paint: `
    float n = fbm(uv, vec2(5.), 6, 1.); float peel = vn(uv*240., vec2(240.), 2.); float chipN = fbm(uv, vec2(14.), 5, 3.);
    float chip = smoothstep(1.0 - uA*0.6, 1.03 - uA*0.5, chipN); float dust = smoothstep(0.3, 0.9, fbm(uv, vec2(4., 12.), 4, 6.))*uB;
    s.h = 0.55 + 0.03*(peel - 0.5) - chip*0.1;
    s.col = mix(vec3(0.9)*(0.9 + 0.15*n), vec3(0.28, 0.15, 0.08)*(0.6 + fbm(uv, vec2(40.), 3, 4.)), chip); s.col = mix(s.col, vec3(0.75, 0.62, 0.46), dust*0.55);
    s.rough = mix(0.38 + 0.15*n, 0.9, max(chip, dust*0.8)); s.metal = mix(0.0, 0.6, chip);`,
  tire: `
    vec2 p = uv*vec2(1.0, 12.0); float ch = abs(fract(p.y + abs(uv.x - 0.5)*2.2) - 0.5)*2.0; float tread = smoothstep(0.35, 0.5, ch) * smoothstep(0.02, 0.06, abs(uv.x - 0.5)) * smoothstep(0.5, 0.44, abs(uv.x - 0.5));
    float n = fbm(uv, vec2(12.), 5, 1.);
    s.h = 0.3 + 0.6*tread + 0.05*(n - 0.5); s.col = vec3(0.035, 0.035, 0.038)*(0.7 + 0.8*n) + vec3(0.10, 0.08, 0.06)*smoothstep(0.5, 0.9, n)*uA; s.rough = 0.88; s.metal = 0.0;`,
  gold: `
    vec3 v = vor(uv, vec2(26.), 1.); float n = fbm(uv, vec2(8.), 5, 2.); float fine = vn(uv*300., vec2(300.), 3.);
    float tarn = smoothstep(0.55, 0.85, fbm(uv, vec2(6.), 5, 5.))*uA;
    s.h = 0.5 + 0.3*smoothstep(0.0, 0.5, v.x) + 0.03*fine;
    s.col = mix(vec3(1.0, 0.76, 0.33), vec3(0.42, 0.30, 0.14), tarn)*(0.85 + 0.25*n); s.rough = 0.22 + 0.2*v.x + 0.35*tarn; s.metal = 1.0;`,
  fabric: `
    float wx = sin(uv.x*6.28318*220.0), wy = sin(uv.y*6.28318*220.0); float weave = wx*wy*0.5 + 0.5; float n = fbm(uv, vec2(5.), 6, 1.);
    float fold = fbm(uv, vec2(2., 6.), 4, 4.);
    s.h = 0.5 + 0.12*(weave - 0.5) + 0.3*(fold - 0.5);
    s.col = vec3(0.88)*(0.75 + 0.3*n)*(0.9 + 0.15*weave)*(1.0 - uA*0.4*smoothstep(0.5, 0.9, fbm(uv, vec2(7.), 4, 9.))); s.rough = 0.95; s.metal = 0.0;`,
  waves: `
    float n = fbm(uv, vec2(6.), 6, 1.), n2 = fbm(uv, vec2(14., 9.), 4, 3.);
    s.h = 0.5 + 0.35*(n - 0.5) + 0.2*(n2 - 0.5); s.col = vec3(0.010, 0.026, 0.034); s.rough = 0.06; s.metal = 0.0;`,
  grip: `
    vec2 p = uv*48.0; vec2 q = fract(vec2(p.x + p.y, p.x - p.y)*0.5) - 0.5; float dm = max(abs(q.x), abs(q.y));
    float n = fbm(uv, vec2(8.), 4, 1.);
    s.h = 0.3 + 0.6*smoothstep(0.5, 0.15, dm); s.col = vec3(0.85)*(0.85 + 0.2*n); s.rough = 0.7 + 0.15*n; s.metal = 0.0;`,
};

const VERT = `in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const frag = (body) => `precision highp float; precision highp int;
in vec2 vUv; layout(location = 0) out vec4 oAlbedo; layout(location = 1) out vec4 oNormal; layout(location = 2) out vec4 oORM;
uniform float uRes, uBump, uA, uB;
${NOISE}
struct Surf { float h; vec3 col; float rough; float metal; };
Surf surf(vec2 uv){ Surf s; ${body} return s; }
void main(){
  float e = 1.0/uRes; Surf s = surf(vUv);
  float hx = surf(fract(vUv + vec2(e, 0.0))).h - surf(fract(vUv - vec2(e, 0.0))).h;
  float hy = surf(fract(vUv + vec2(0.0, e))).h - surf(fract(vUv - vec2(0.0, e))).h;
  vec3 n = normalize(vec3(-hx*uRes*0.5*uBump, -hy*uRes*0.5*uBump, 1.0));
  float ao = 0.55 + 0.45*smoothstep(0.05, 0.6, s.h);
  oAlbedo = vec4(clamp(s.col, 0.0, 1.0), 1.0); oNormal = vec4(n*0.5 + 0.5, 1.0); oORM = vec4(ao, clamp(s.rough, 0.03, 1.0), clamp(s.metal, 0.0, 1.0), 1.0);
}`;

// name: [recipe, bump, meters-per-tile, uA, uB, hero]
const SETS = {
  concrete:   ['concrete', 0.012, 4, 1, 0, 1], concrete_clean: ['concrete', 0.008, 4, 0.2, 0, 0],
  dockfloor:  ['dockfloor', 0.008, 9, 1, 0, 1], asphalt_dry: ['dockfloor', 0.010, 7, 0, 0, 0],
  metalplate: ['metalplate', 0.006, 2, 0.25, 0, 0], rustplate: ['metalplate', 0.010, 2, 0.95, 0, 0],
  corrugated: ['corrugated', 0.030, 2.6, 0.5, 0, 1],
  tile:       ['tile', 0.004, 3.2, 0.5, 0, 1], panel: ['panel', 0.005, 2.4, 0.6, 0, 0],
  rock:       ['rock', 0.050, 22, 0, 0, 1], sand: ['sand', 0.014, 6, 0, 0, 1], wash: ['wash', 0.020, 8, 1, 0, 1],
  masonry:    ['masonry', 0.030, 3, 0.8, 0, 1], glyph: ['glyph', 0.020, 4, 0, 0, 1],
  wood:       ['wood', 0.010, 1.6, 0.6, 0, 0], leather: ['leather', 0.004, 0.25, 0, 0, 0], gunmetal: ['gunmetal', 0.002, 0.3, 0.6, 0, 0],
  paint:      ['paint', 0.004, 1.5, 0.35, 0.0, 0], paint_dusty: ['paint', 0.006, 1.5, 0.22, 0.7, 0],
  water:      ['waves', 0.030, 16, 0, 0, 0],
  tire:       ['tire', 0.020, 1, 1, 0, 0], gold: ['gold', 0.010, 0.25, 0.25, 0, 0], fabric: ['fabric', 0.006, 0.8, 0.5, 0, 0], grip: ['grip', 0.006, 0.12, 0, 0, 0],
};

export class TexLab {
  constructor(renderer, res, aniso) {
    this.r = renderer; this.res = res; this.aniso = aniso; this.sets = {}; this.mats = new Map();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
  }
  names() { return Object.keys(SETS); }
  build(name) {
    if (this.sets[name]) return this.sets[name];
    const [rec, bump, tile, uA, uB, hero] = SETS[name]; const res = hero ? this.res : Math.max(256, this.res >> 1);
    const rt = new THREE.WebGLRenderTarget(res, res, { count: 3, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false,
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.aniso });
    rt.textures[0].colorSpace = THREE.SRGBColorSpace;
    for (const t of rt.textures) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: frag(R[rec]), depthTest: false, depthWrite: false,
      uniforms: { uRes: { value: res }, uBump: { value: bump / tile * 7 }, uA: { value: uA }, uB: { value: uB } } });
    this.quad.material = m; const prev = this.r.getRenderTarget();
    this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(prev); m.dispose();
    return (this.sets[name] = { map: rt.textures[0], normalMap: rt.textures[1], orm: rt.textures[2], tile, rt });
  }
  // PBR material from a texture set. Variants are cached by option key.
  mat(name, o = {}) {
    const key = name + JSON.stringify(o); if (this.mats.has(key)) return this.mats.get(key);
    const s = this.build(name); const P = o.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new P({ map: s.map, normalMap: s.normalMap, roughnessMap: s.orm, metalnessMap: s.orm, aoMap: s.orm, color: o.color ?? 0xffffff,
      roughness: o.rough ?? 1, metalness: o.metal ?? 1, envMapIntensity: o.env ?? 1, aoMapIntensity: o.ao ?? 1 });
    const ns = o.normal ?? 1; m.normalScale.set(ns, ns);
    if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 1; }
    if (o.clearcoat) { m.clearcoat = o.clearcoat; m.clearcoatRoughness = o.clearcoatRoughness ?? 0.2; }
    if (o.side) m.side = o.side;
    m.userData.tile = o.tile ?? s.tile; m.userData.surf = o.surf ?? 0; m.name = key;
    this.mats.set(key, m); return m;
  }
  // plain (untextured) material helpers
  flat(o) { const m = new THREE.MeshStandardMaterial(o); m.userData.tile = 1; return m; }
  emissive(color, intensity = 4) { const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 0.4 }); m.userData.tile = 1; return m; }
  refreshAll() { for (const m of this.mats.values()) m.needsUpdate = true; }
}

// 2D-canvas helpers for signage, screens and sprites
export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opts.aniso || 8; if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
let _glow = null, _smoke = null;
export function glowTex() { return _glow || (_glow = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); })); }
export function smokeTex() { return _smoke || (_smoke = canvasTex(128, 128, (g, w) => { for (let i = 0; i < 26; i++) { const x = w / 2 + (Math.random() - 0.5) * w * 0.45, y = w / 2 + (Math.random() - 0.5) * w * 0.45, r = w * (0.14 + Math.random() * 0.18);
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); } })); }
