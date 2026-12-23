// Drawing, lighting, walking and the guided tour. The house itself is in house.js.
{
  const $ = id => document.getElementById(id), T = THREE, PI = Math.PI, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('view'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  const touch = matchMedia('(pointer: coarse)').matches; let ratio = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
  R.setPixelRatio(ratio); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .12, 600); cam.rotation.order = 'YXZ';
  const lin = h => new T.Color(h).convertSRGBToLinear();

  // ---------- surface pictures, drawn here so nothing has to download ----------
  let sd = 5; const rnd = (a = 1, b) => { sd = (sd * 16807) % 2147483647; const r = sd / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
  const mk = (n, f, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; f(c.getContext('2d'), n, m); return c; };
  const speck = (x, n, m, cols, k, r0, r1) => { for (let i = 0; i < k; i++) { x.fillStyle = cols[i % cols.length]; x.globalAlpha = rnd(.15, .7); x.beginPath(); x.ellipse(rnd(n), rnd(m), rnd(r0, r1), rnd(r0, r1) * .7, rnd(3), 0, 7); x.fill(); } x.globalAlpha = 1; };
  const cloud = (x, n, m, cols, k, r) => { for (let i = 0; i < k; i++) { const a = rnd(n), b = rnd(m), q = rnd(r * .4, r), c = cols[i % cols.length]; for (const dx of [-n, 0, n]) for (const dy of [-m, 0, m]) { if (a + dx < -q || a + dx > n + q || b + dy < -q || b + dy > m + q) continue; const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, q); g.addColorStop(0, c); g.addColorStop(1, c.slice(0, 7) + '00'); x.fillStyle = g; x.fillRect(a + dx - q, b + dy - q, 2 * q, 2 * q); } } };
  const wood = (base, dark, light) => mk(1024, (x, n) => { x.fillStyle = base; x.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { x.strokeStyle = i % 3 ? dark : light; x.globalAlpha = rnd(.03, .16); x.lineWidth = rnd(.6, 3.2); const y = rnd(n), a = rnd(2, 9), p = rnd(6); x.beginPath(); for (let u = 0; u <= n; u += 32) x.lineTo(u, y + Math.sin(u / n * PI * 2 + p) * a); x.stroke(); } x.globalAlpha = 1; });
  const tiles = (n, k, col, w) => x => { x.strokeStyle = col; x.lineWidth = w; for (let i = 0; i <= k; i++) { x.beginPath(); x.moveTo(i * n / k, 0); x.lineTo(i * n / k, n); x.moveTo(0, i * n / k); x.lineTo(n, i * n / k); x.stroke(); } };
  const TEX = {
    granite: () => mk(1024, (x, n) => { x.fillStyle = '#d6bd97'; x.fillRect(0, 0, n, n); cloud(x, n, n, ['#c9a97a30', '#e8d6b638', '#bd986828', '#e2cca638'], 70, 120); speck(x, n, n, ['#a37d50', '#f2e6cf', '#8a6a45', '#c9a878', '#efe0c4'], 9000, .7, 2.6); speck(x, n, n, ['#6d5238', '#fff6e4'], 700, 1, 3); tiles(n, 2, '#93754f', 3.5)(x); }),
    terra: () => mk(512, (x, n) => { x.fillStyle = '#ab8269'; x.fillRect(0, 0, n, n); cloud(x, n, n, ['#96705855', '#c09a7f55'], 40, 110); speck(x, n, n, ['#8a6450', '#c9a78f'], 2500, .5, 1.6); tiles(n, 4, '#8c6a55', 3)(x); }),
    marble: () => mk(1024, (x, n) => { x.fillStyle = '#ebe7de'; x.fillRect(0, 0, n, n); cloud(x, n, n, ['#d8d1c440', '#f4f0e855', '#d2cabb38'], 60, 150); x.strokeStyle = '#a89c86'; for (let i = 0; i < 16; i++) { x.globalAlpha = rnd(.1, .28); x.lineWidth = rnd(.7, 2); let a = rnd(n), b = rnd(n); x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 14; j++) { a += rnd(-15, 60); b += rnd(-25, 45); x.lineTo(a, b); } x.stroke(); } x.globalAlpha = 1; tiles(n, 2, '#c2b9a8', 3)(x); }),
    anti: () => mk(512, (x, n) => { x.fillStyle = '#928c82'; x.fillRect(0, 0, n, n); speck(x, n, n, ['#7c766d', '#aaa499', '#6d685f'], 5000, .6, 2); tiles(n, 2, '#77716a', 4)(x); }),
    paver: () => mk(512, (x, n) => { x.fillStyle = '#7d6e60'; x.fillRect(0, 0, n, n); const h = n / 8, w = n / 4; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { x.fillStyle = ['#b3a391', '#a99886', '#bbab98', '#a08d7b', '#b09a86'][(i * 3 + j * 7 + 9) % 5]; x.fillRect(i * w + (j % 2) * w / 2 + 2, j * h + 2, w - 4, h - 4); } speck(x, n, n, ['#8a7b6c', '#cfc1b0'], 3500, .5, 1.5); }),
    grass: () => mk(512, (x, n) => { x.fillStyle = '#56752f'; x.fillRect(0, 0, n, n); cloud(x, n, n, ['#45642755', '#6f8f4055'], 40, 90); for (let i = 0; i < 9000; i++) { x.strokeStyle = ['#7ba046', '#48692a', '#8fb256', '#3d5b24'][i % 4]; x.globalAlpha = .6; const a = rnd(n), b = rnd(n); x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-3, 3), b - rnd(3, 8)); x.stroke(); } x.globalAlpha = 1; }),
    mosaic: () => mk(256, (x, n) => { x.fillStyle = '#8b9296'; x.fillRect(0, 0, n, n); const k = n / 12; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { x.fillStyle = ['#56656c', '#627178', '#4c5b62', '#6b7a80'][(i * 5 + j * 7 + (i * j) % 3) % 4]; x.fillRect(i * k + 1, j * k + 1, k - 2, k - 2); } }),
    noise: () => mk(512, (x, n) => { x.fillStyle = '#5a5b5f'; x.fillRect(0, 0, n, n); speck(x, n, n, ['#47484c', '#77787c', '#3a3b3e', '#8a8b8f'], 14000, .5, 1.6); }),
    soft: () => mk(512, (x, n) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, n, n); speck(x, n, n, ['#ffffff', '#bdbdbd', '#d0d0d0'], 7000, .5, 2.2); }),
    weave: () => mk(128, (x, n) => { x.fillStyle = '#ececec'; x.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 4) for (let j = 0; j < n; j += 4) { x.fillStyle = (i + j) / 4 % 2 ? '#ffffff' : '#d6d6d6'; x.globalAlpha = rnd(.5, 1); x.fillRect(i, j, 3, 3); } x.globalAlpha = 1; }),
    teak: () => wood('#8f5a33', '#4e2a12', '#c08a55'), walnut: () => wood('#5f3f2a', '#2c1a0f', '#8d6546'), oak: () => wood('#c69d6f', '#8c6238', '#ecd0a4'),
    rug: () => mk(512, (x, n, m) => { x.fillStyle = '#9b4a32'; x.fillRect(0, 0, n, m); x.strokeStyle = '#ead7b0'; x.lineWidth = 8; x.strokeRect(22, 22, n - 44, m - 44); x.lineWidth = 3; x.strokeRect(44, 44, n - 88, m - 88); x.fillStyle = '#e2c48d'; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const a = 78 + i * 44.5, b = 78 + j * 44.5; x.beginPath(); x.moveTo(a, b - 13); x.lineTo(a + 13, b); x.lineTo(a, b + 13); x.lineTo(a - 13, b); x.fill(); x.fillStyle = (i + j) % 2 ? '#e2c48d' : '#2f4a50'; } speck(x, n, m, ['#000000', '#ffffff'], 2500, .5, 1.2); }),
    tv: () => mk(512, (x, n, m) => { const g = x.createLinearGradient(0, 0, 0, m); g.addColorStop(0, '#f0a45a'); g.addColorStop(.55, '#f7d9a0'); g.addColorStop(.56, '#44708a'); g.addColorStop(1, '#17303f'); x.fillStyle = g; x.fillRect(0, 0, n, m); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(330, 128, 24, 0, 7); x.fill(); x.fillStyle = '#2b3c46'; x.beginPath(); x.moveTo(0, 162); x.lineTo(90, 80); x.lineTo(160, 130); x.lineTo(230, 96); x.lineTo(320, 162); x.fill(); }, 288),
    om: () => mk(512, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 20, n / 2, n / 2, 360); g.addColorStop(0, '#e9bf62'); g.addColorStop(1, '#8d5a1f'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.strokeStyle = '#6b3c10'; x.lineWidth = 7; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke(); x.fillStyle = '#6b3c10'; for (let i = 0; i < 32; i++) { const a = i * PI / 16; x.beginPath(); x.arc(256 + Math.cos(a) * 234, 256 + Math.sin(a) * 234, 8, 0, 7); x.fill(); } x.font = '700 230px "Hind Madurai", "Noto Sans Tamil", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ஓம்', 256, 270, 350); }),
    art: () => mk(512, (x, n, m) => { x.fillStyle = '#ead9b8'; x.fillRect(0, 0, n, m); x.fillStyle = '#c4633a'; x.beginPath(); x.arc(350, 130, 72, 0, 7); x.fill(); x.fillStyle = '#3f6156'; x.beginPath(); x.moveTo(0, 250); x.quadraticCurveTo(130, 150, 270, 240); x.quadraticCurveTo(400, 300, 512, 210); x.lineTo(512, 332); x.lineTo(0, 332); x.fill(); x.fillStyle = '#24413a'; for (const [a, h] of [[90, 190], [140, 150]]) { x.fillRect(a, 270 - h, 7, h); for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(a + 4 + Math.cos(i * .8) * 30, 270 - h + Math.sin(i * .8) * 18, 34, 6, i * .8, 0, 7); x.fill(); } } }, 332),
    sign: () => mk(256, (x, n, m) => { x.fillStyle = '#5f3f2a'; x.fillRect(0, 0, n, m); x.strokeStyle = '#d9ad5b'; x.lineWidth = 6; x.strokeRect(10, 10, n - 20, m - 20); x.fillStyle = '#f0cd86'; x.font = '700 58px "Hind Madurai", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('My Home', n / 2, m / 2 + 4, 200); }, 162),
    kolam: () => mk(1024, (x, n) => { x.clearRect(0, 0, n, n); x.strokeStyle = '#fffdf6'; x.fillStyle = '#fffdf6'; x.lineWidth = 9; x.lineCap = 'round'; const s = 92, c = n / 2; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.abs(i) + Math.abs(j) <= 4) { const a = c + i * s, b = c + j * s; x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); const q = s * .52; x.beginPath(); if ((i + j) % 2) { x.moveTo(a, b - q); x.bezierCurveTo(a + q, b - q * .4, a + q, b + q * .4, a, b + q); x.bezierCurveTo(a - q, b + q * .4, a - q, b - q * .4, a, b - q); } else { x.moveTo(a - q, b); x.bezierCurveTo(a - q * .4, b - q, a + q * .4, b - q, a + q, b); x.bezierCurveTo(a + q * .4, b + q, a - q * .4, b + q, a - q, b); } x.stroke(); } for (let i = 0; i < 4; i++) { x.save(); x.translate(c, c); x.rotate(i * PI / 2 + PI / 4); for (const d of [300, 344]) { x.beginPath(); x.moveTo(d, -70); x.quadraticCurveTo(d + 60, 0, d, 70); x.stroke(); } x.fillStyle = '#c93a2c'; x.beginPath(); x.arc(414, 0, 15, 0, 7); x.fill(); x.restore(); } })
  };
  const texOf = n => { const t = new T.CanvasTexture(TEX[n]()); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; };

  // ---------- shared shader pieces: baked light, floor reflection, film-like tone ----------
  const U = { uVol: { value: null }, uTone: { value: 1 }, uRefl: { value: null }, uReflM: { value: new T.Matrix4() }, uReflOn: { value: 0 }, uExp: { value: 1.12 }, uRes: { value: new T.Vector2() } };
  const TONE = `uniform float uTone,uExp; vec3 film(vec3 c){ c*=uExp; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.06); c=1.-exp(-1.28*max(c,0.)); return mix(c*12.92,1.055*pow(max(c,.0031),vec3(.41666))-.055,step(.0031,c)); }`;
  const VOL = `uniform highp sampler2D uVol; varying highp vec3 vWP; varying vec3 vWN;
    vec3 vt(float i, vec2 g){ vec2 c=vec2(mod(i,10.),floor(i/10.)); return texture2D(uVol,(c*vec2(152.,168.)+g+.5)/vec2(1520.,1680.)).rgb; }
    vec3 baked(highp vec3 p, vec3 n){ p+=n*.52; vec3 g=clamp((p-vec3(-4.,-.6,-8.))/vec3(.5,1.,.5),vec3(0.),vec3(151.,13.,167.)); float y0=floor(g.y),y1=min(y0+1.,13.),f=g.y-y0; vec3 a=vec3(0.),w=n*n;
      float v=mix(vt(84.+y0,g.xz).r,vt(84.+y1,g.xz).r,f);
      float fx=n.x<0.?14.:0., fy=n.y<0.?42.:28., fz=n.z<0.?70.:56.;
      a+=w.x*mix(vt(fx+y0,g.xz),vt(fx+y1,g.xz),f); a+=w.y*mix(vt(fy+y0,g.xz),vt(fy+y1,g.xz),f); a+=w.z*mix(vt(fz+y0,g.xz),vt(fz+y1,g.xz),f);
      if(v<.05) return vec3(FALLB*FALLB); a/=v; return a*a*6.; }`;
  function patch(m, def) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=mat3(modelMatrix)*objectNormal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TONE + VOL + (def.refl ? 'uniform sampler2D uRefl; uniform mat4 uReflM; uniform float uReflOn;' : ''))
        .replace('#include <lights_fragment_maps>', `vec3 wn=normalize(vWN); #ifdef DOUBLE_SIDED
          if(!gl_FrontFacing) wn=-wn;
          #endif
          vec3 bk=baked(vWP,wn); irradiance+=bk*PI;
          #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
          radiance+=getIBLRadiance(geometry.viewDir,geometry.normal,material.roughness)*clamp(dot(bk,vec3(.333))*1.6,.06,1.6);
          #endif`.replace('#ifdef DOUBLE', '\n#ifdef DOUBLE'))
        .replace('#include <output_fragment>', (def.refl ? `if(uReflOn>.5){ vec4 q=uReflM*vec4(vWP,1.); vec2 ruv=q.xy/q.w+(diffuseColor.rg-.6)*.012; vec3 rc=texture2D(uRefl,ruv,1.6).rgb; float fr=.055+.6*pow(1.-saturate(dot(geometry.normal,geometry.viewDir)),4.); outgoingLight=mix(outgoingLight,rc,fr); }\n` : '') + '#include <output_fragment>')
        .replace('#include <tonemapping_fragment>', 'if(uTone>.5) gl_FragColor.rgb=film(gl_FragColor.rgb);').replaceAll('FALLB', def.plain ? '.5' : '.18');
    }; m.customProgramCacheKey = () => 'h' + (def.refl || 0) + (def.plain ? 'p' : ''); return m;
  }
  const mats = {}; let env = null;
  function mat(n) {
    if (mats[n]) return mats[n]; const d = HOUSE.MAT[n]; let m; d.plain = !/^(tile|sitTile|bathFloor|wetTile|rug|black|paver|soil|iron|tyre)$/.test(n);
    if (d.glow) { m = new T.MeshBasicMaterial({ color: lin(d.c).multiplyScalar(d.glow), map: d.t ? texOf(d.t) : null }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TONE).replace('#include <tonemapping_fragment>', 'if(uTone>.5) gl_FragColor.rgb=film(gl_FragColor.rgb);'); }; }
    else { m = patch(new T.MeshStandardMaterial({ color: lin(d.c), roughness: d.r ?? .8, metalness: d.m || 0, map: d.t ? texOf(d.t) : null, side: d.two ? T.DoubleSide : T.FrontSide }), d); if (d.glass) Object.assign(m, { transparent: true, opacity: .16, depthWrite: false }); if (d.decal) Object.assign(m, { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }); }
    return mats[n] = m;
  }

  // ---------- build ----------
  const roof = new T.Group(), body = new T.Group(), mirrorFloors = []; scene.add(roof, body); let decals = null;
  function build() {
    decals = document.fonts?.ready; for (const [k, o] of Object.entries(HOUSE.parts)) {
      const [n, , r] = k.split('|'), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(o.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(o.n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(o.u), 2));
      const d = HOUSE.MAT[n], m = new T.Mesh(g, mat(n)); m.matrixAutoUpdate = false; m.castShadow = !d.glass && !d.decal && !d.glow; m.receiveShadow = !d.glow; (r === '1' ? roof : body).add(m); if (d.refl) mirrorFloors.push(m); delete HOUSE.parts[k];
    }
  }
  const sunDir = new T.Vector3(...HOUSE.sun).normalize(), sun = new T.DirectionalLight(new T.Color(2.5, 2.32, 2.05), 1);
  sun.position.set(32, 0, 33).addScaledVector(sunDir, 120); sun.target.position.set(32, 0, 33); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 2048 : 4096, touch ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 52, bottom: -52, near: 20, far: 220 }); sun.shadow.normalBias = .09; sun.shadow.bias = -.0004; sun.shadow.radius = 2; scene.add(sun, sun.target);
  const sky = new T.Mesh(new T.SphereGeometry(400, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uTone: U.uTone, uExp: U.uExp, s: { value: sunDir } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: TONE + `varying vec3 d; uniform vec3 s; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec3 v=normalize(d); float t=sqrt(clamp(v.y,0.,1.)); vec3 c=mix(vec3(1.25,1.2,1.12),vec3(.22,.45,.95),t); if(v.y>0.){ vec2 p=v.xz/(v.y+.18)*2.2; float q=n(p)*.55+n(p*2.1)*.28+n(p*4.3)*.17; c=mix(c,vec3(1.5),smoothstep(.52,.85,q)*.75*smoothstep(.0,.25,v.y)); } c+=vec3(1.,.8,.5)*pow(max(dot(v,s),0.),180.)*2.; if(v.y<0.) c=vec3(.75,.68,.55); gl_FragColor=vec4(uTone>.5?film(c):c,1.); }` })); scene.add(sky);

  // ---------- floor reflection ----------
  let reflOn = true, rt = null; const vcam = new T.PerspectiveCamera(), clip = new T.Vector4(), pl = new T.Plane(), q4 = new T.Vector4(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function reflect() {
    cam.updateMatrixWorld(); const p = cam.position, f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), u = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    vcam.position.set(p.x, -p.y, p.z); vcam.up.set(u.x, -u.y, u.z).negate().negate(); vcam.up.set(-u.x, u.y, -u.z).multiplyScalar(1); vcam.up.set(u.x, -u.y, u.z).multiplyScalar(-1);
    vcam.lookAt(p.x + f.x, -(p.y + f.y), p.z + f.z); vcam.near = cam.near; vcam.far = cam.far; vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
    U.uReflM.value.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    pl.setComponents(0, 1, 0, .02).applyMatrix4(vcam.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const m = vcam.projectionMatrix, e = m.elements;
    q4.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q4)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    for (const o of mirrorFloors) o.visible = false; U.uTone.value = 0; U.uReflOn.value = 0; R.setRenderTarget(rt); R.clear(); R.render(scene, vcam); R.setRenderTarget(null); U.uTone.value = 1; for (const o of mirrorFloors) o.visible = true; U.uRefl.value = rt.texture; U.uReflOn.value = 1;
  }
  function size() { const w = innerWidth, h = Math.max(120, innerHeight - $('dock').offsetHeight); cv.style.height = h + 'px'; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 78 : 62; cam.updateProjectionMatrix(); rt?.dispose(); rt = new T.WebGLRenderTarget(Math.round(w * ratio * .5), Math.round(h * ratio * .5), { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); }
  function makeEnv() { const c = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType }), k = new T.CubeCamera(.2, 500, c); k.position.set(23, 5.2, 30); scene.add(k); U.uTone.value = 0; const r = U.uReflOn.value; U.uReflOn.value = 0; k.update(R, scene); U.uTone.value = 1; U.uReflOn.value = r; const p = new T.PMREMGenerator(R); env = p.fromCubemap(c.texture).texture; scene.remove(k); scene.environment = env; }

  // ---------- walking ----------
  const EYE = 5.25, RAD = .75, me = { x: 80, z: 26, y: -1.5, yaw: 0, pitch: 0 }, keys = {}; let mode = 'walk', target = null, stuck = 0;
  const inTri = (x, z, [a, b, c]) => { const s = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), d = s(a, b), e = s(b, c), f = s(c, a); return (d >= 0 && e >= 0 && f >= 0) || (d <= 0 && e <= 0 && f <= 0); };
  const inside = (f, x, z) => x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3] && (!f[6] || inTri(x, z, f[6]));
  const ground = (x, z, y) => { let b = -9; for (const f of HOUSE.floors) if (f[4] <= y + 1.3 && f[4] > b && inside(f, x, z)) b = f[4]; return b; };
  const free = (x, z, y) => { if (x < -30 || x > 92 || z < -45 || z > 115) return false; for (const b of HOUSE.blocks) { if (b[5] <= y + 1.05 || b[4] >= y + 5.7) continue; const dx = x - Math.max(b[0], Math.min(b[2], x)), dz = z - Math.max(b[1], Math.min(b[3], z)); if (dx * dx + dz * dz < RAD * RAD) return false; } for (const f of HOUSE.floors) if (f[5] && f[4] > y + 1.3 && f[4] - .5 < y + 5.7 && inside(f, x, z)) return false; return true; };
  function move(dx, dz) { const n = Math.ceil(Math.hypot(dx, dz) / .25); let ok = false; for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n; if (free(me.x + a, me.z + b, me.y)) { me.x += a; me.z += b; ok = true; } else if (free(me.x + a, me.z, me.y)) { me.x += a; ok = Math.abs(a) > .02; } else if (free(me.x, me.z + b, me.y)) { me.z += b; ok = Math.abs(b) > .02; } const g = ground(me.x, me.z, me.y); if (g > -9) me.y += Math.max(-.5, Math.min(.5, g - me.y)); } return ok; }
  const aim = (x, y, z, X, Y, Z) => [Math.atan2(-(X - x), -(Z - z)), Math.atan2(Y - y, Math.hypot(X - x, Z - z))];

  // ---------- where am I ----------
  let cur = ''; const roomAt = (x, z) => HOUSE.rooms.find(r => r.id !== 'gate' && x >= r.b[0] && x <= r.b[2] && z >= r.b[1] && z <= r.b[3]) || HOUSE.rooms[0];
  function show(id) { if (id === cur) return; cur = id; const r = HOUSE.rooms.find(r => r.id === id); if (r) { $('name').textContent = r.n; $('desc').textContent = r.d; } for (const b of document.querySelectorAll('#rooms button')) { const on = b.dataset.id === id; b.setAttribute('aria-current', on); if (on) { const k = $('rooms'); k.scrollTo({ left: b.offsetLeft - k.clientWidth / 2 + b.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); } } }

  // ---------- small map ----------
  const map = $('map'), base = document.createElement('canvas'), K = 2.2, mx = x => (x + 4) * K, mz = z => (z + 8) * K; map.width = base.width = 73 * K * 2; map.height = base.height = 83 * K * 2;
  function drawBase() { const x = base.getContext('2d'); x.scale(2, 2); x.fillStyle = '#efe4cf'; x.fillRect(0, 0, 200, 200); x.fillStyle = '#d9c29b'; x.fillRect(mx(0), mz(0), 41.75 * K, 70.5 * K); x.fillRect(mx(0), mz(-5.7), 48 * K, 40 * K); x.fillRect(mx(46.8), mz(39.25), 12.4 * K, 31.2 * K); x.fillStyle = '#4a2f1d'; for (const b of HOUSE.blocks) if (b[5] - b[4] > 5.5 && b[4] < 2) x.fillRect(mx(b[0]), mz(b[1]), Math.max(1.2, (b[2] - b[0]) * K), Math.max(1.2, (b[3] - b[1]) * K)); }
  function drawMap() { const x = map.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(base, 0, 0); x.scale(2, 2); const a = Math.max(4, Math.min(156, mx(cam.position.x))), b = Math.max(4, Math.min(178, mz(cam.position.z))); if (mode === 'top') return; x.translate(a, b); x.rotate(-me.yaw); x.fillStyle = '#b3261e55'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 26, -PI / 2 - .55, -PI / 2 + .55); x.fill(); x.fillStyle = '#b3261e'; x.beginPath(); x.arc(0, 0, 4.6, 0, 7); x.fill(); }
  map.onclick = e => { const r = map.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 73 - 4, z = (e.clientY - r.top) / r.height * 83 - 8, m = roomAt(x, z); go(m.id); };

  // ---------- modes ----------
  let fade = 0, fadeTo = null; const veil = $('veil');
  const jump = f => { if (reduced) { f(); return; } veil.style.opacity = 1; clearTimeout(fadeTo); fadeTo = setTimeout(() => { f(); veil.style.opacity = 0; }, 260); };
  function setMode(m) { if ((m === 'top') !== (mode === 'top')) { roof.visible = m !== 'top'; R.shadowMap.needsUpdate = true; } mode = m; target = null; $('tour').textContent = m === 'tour' ? 'Pause tour' : (tourT > 0 ? 'Resume tour' : 'Start tour'); $('top').setAttribute('aria-pressed', m === 'top'); $('top').textContent = m === 'top' ? 'Back inside' : 'View from top'; document.body.dataset.mode = m; $('hint').textContent = m === 'top' ? 'Drag to turn, scroll to zoom. Tap a room to go inside.' : 'Drag to look around. Tap the floor to walk there.'; if (m === 'top') { show(''); $('name').textContent = 'Whole ground floor'; $('desc').textContent = 'Roof off. Tap a room to go inside.'; } else show(roomAt(me.x, me.z).id); dirty = 2; }
  function place(v) { me.x = v[0]; me.z = v[1]; me.y = ground(me.x, me.z, .2); [me.yaw, me.pitch] = aim(v[0], me.y + EYE, v[1], v[2], v[3], v[4]); }
  function go(id) { const r = HOUSE.rooms.find(r => r.id === id); jump(() => { setMode('walk'); place(r.v); show(id); }); }

  // ---------- guided tour: each leg is a list of timed stops ----------
  const legs = HOUSE.tour.map(L => { const S = L.map(([x, z, a, b, c, hold, id]) => ({ x, z, hold, id, y: 0, look: [a, b, c] })); let t = 0; for (let i = 0; i < S.length; i++) { const s = S[i]; s.y = ground(s.x, s.z, .2); [s.yaw, s.pitch] = aim(s.x, s.y + EYE, s.z, ...s.look); if (i) { const p = S[i - 1]; let d = s.yaw - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); s.yaw = p.yaw + d; t += Math.max(1, Math.hypot(s.x - p.x, s.z - p.z) / 4, Math.abs(d) / .75); } s.t0 = t; t += s.hold; s.t1 = t; } return { S, len: t }; }), total = legs.reduce((a, l) => a + l.len, 0);
  let tourT = 0, legNo = -1; const pos = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  function tourAt(t, out) { let i = 0; while (i < legs.length - 1 && t >= legs[i].len) { t -= legs[i].len; i++; } const S = legs[i].S; let k = 0; while (k < S.length - 1 && t >= S[k + 1].t0) k++; const a = S[k], b = S[k + 1]; let u = 0; if (b && t > a.t1) u = (t - a.t1) / (b.t0 - a.t1); if (a.hold && b?.hold) u = u * u * (3 - 2 * u); else if (a.hold) u = u * u * (2 - u) ; else if (b?.hold) u = 1 - (1 - u) * (1 - u) * (1 + u);
    const h = b && u > 0 ? b : a, L = (p, q) => p + (q - p) * u; Object.assign(out, { x: L(a.x, h.x), z: L(a.z, h.z), y: L(a.y, h.y), yaw: L(a.yaw, h.yaw), pitch: L(a.pitch, h.pitch) }); if (a.hold > 1.5 && t < a.t1) out.yaw += Math.sin((t - a.t0) / a.hold * PI * 2) * .1; return { leg: i, id: u > .55 ? h.id : a.id }; }
  function tourStep(dt) { tourT += dt; if (tourT >= total) { tourT = 0; legNo = -1; jump(() => { setMode('top'); }); return; } const w = tourAt(tourT, pos), snap = w.leg !== legNo; if (snap && legNo >= 0 && !reduced) { veil.style.transition = 'none'; veil.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { veil.style.transition = ''; veil.style.opacity = 0; })); } legNo = w.leg; const k = snap ? 1 : 1 - Math.exp(-dt * 3.2); for (const c of ['x', 'z', 'y', 'pitch']) me[c] += (pos[c] - me[c]) * k; let d = pos.yaw - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * k; show(w.id); $('bar').style.width = tourT / total * 100 + '%'; }

  // ---------- controls ----------
  const orb = { a: .75, e: .98, d: innerWidth < innerHeight ? 140 : 84, x: 32, z: 32 }; let dirty = 2;
  $('tour').onclick = () => { if (mode === 'tour') return setMode('walk'); if (tourT > 0) { legNo = -1; jump(() => setMode('tour')); } else { legNo = -1; jump(() => setMode('tour')); } };
  $('top').onclick = () => jump(() => { if (mode === 'top') { setMode('walk'); } else setMode('top'); });
  $('rooms').innerHTML = HOUSE.rooms.map(r => `<button data-id="${r.id}">${r.n}</button>`).join(''); $('rooms').onclick = e => { const id = e.target.dataset?.id; if (id) go(id); };
  const pts = new Map(); let moved = 0, pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY; if (moved < 6) return; dirty = 2; if (mode === 'tour') setMode('walk');
    if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && mode === 'top') orb.d = Math.max(25, Math.min(170, orb.d * pinch / d)); pinch = d; return; }
    if (mode === 'top') { orb.a -= dx * .006; orb.e = Math.max(.25, Math.min(1.5, orb.e + dy * .005)); } else { const k = cam.fov / cv.clientHeight * PI / 180 * 1.15; me.yaw += dx * k; me.pitch = Math.max(-1.35, Math.min(1.45, me.pitch + dy * k)); } });
  const up = e => { const had = pts.delete(e.pointerId); if (!had || moved > 6 || e.type === 'pointercancel') return; if (mode === 'top') { const h = hit(e, 0); if (h) { const r = roomAt(h.x, h.z); go(r.id); } return; } if (mode === 'tour') return setMode('walk'); const h = hit(e, me.y); if (h) { target = h; stuck = 0; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const ray = new T.Raycaster(); function hit(e, y) { ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / cv.clientHeight * 2 }, cam); const d = ray.ray.direction, o = ray.ray.origin; if (d.y > -.02) return null; const t = (y - o.y) / d.y; return t > 0 && (t < 45 || mode === 'top') ? { x: o.x + d.x * t, z: o.z + d.z * t } : null; }
  cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'top') { orb.d = Math.max(25, Math.min(170, orb.d * (1 + e.deltaY * .001))); dirty = 2; } }, { passive: false });
  const KEY = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', ArrowRight: 'r', KeyA: 'sl', KeyD: 'sr' };
  addEventListener('keydown', e => { const k = KEY[e.code]; if (!k || e.target.closest?.('#rooms')) return; e.preventDefault(); keys[k] = 1; if (mode === 'tour') setMode('walk'); target = null; }); addEventListener('keyup', e => { delete keys[KEY[e.code]]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k, off = () => delete keys[k]; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); keys[k] = 1; target = null; if (mode === 'tour') setMode('walk'); }); for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(v, off); b.addEventListener('contextmenu', e => e.preventDefault()); }

  // ---------- frame ----------
  function pose() { if (mode === 'top') { const c = Math.cos(orb.e), a = orb.a; cam.position.set(orb.x + Math.cos(a) * c * orb.d, Math.sin(orb.e) * orb.d, orb.z + Math.sin(a) * c * orb.d); cam.lookAt(orb.x, 0, orb.z); } else { cam.position.set(me.x, me.y + EYE, me.z); cam.rotation.set(me.pitch, me.yaw, 0); } }
  let moving = false; function draw() { pose(); sky.position.copy(cam.position); const lit = mode === 'top' ? .8 : me.x > 46.8 && me.x < 59.3 && me.z > 39.2 ? 1.35 : (me.x > 46 || me.z < 16.4 && me.x > 12.5) ? .82 : 1.12; U.uExp.value += (lit - U.uExp.value) * (moving ? .04 : 1); const inh = mode !== 'top' && reflOn && me.x < 40 && me.y > -.6 && me.y < 7; if (inh) reflect(); else U.uReflOn.value = 0; R.render(scene, cam); drawMap(); }
  let last = 0, slow = 0, n = 0, acc = 0;
  function tick(t) { requestAnimationFrame(tick); const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; let live = false;
    if (mode === 'tour') { tourStep(dt); live = true; } else if (mode === 'walk') { const sp = 6.2 * dt; if (keys.l) me.yaw += 1.5 * dt; if (keys.r) me.yaw -= 1.5 * dt; const f = (keys.f || 0) - (keys.b || 0), s = (keys.sr || 0) - (keys.sl || 0); if (f || s) { const a = me.yaw, l = Math.hypot(f, s); move((-Math.sin(a) * f + Math.cos(a) * s) / l * sp, (-Math.cos(a) * f - Math.sin(a) * s) / l * sp); }
      if (target) { const dx = target.x - me.x, dz = target.z - me.z, d = Math.hypot(dx, dz); if (d < .3) target = null; else { const x = me.x, z = me.z, q = Math.min(d, sp); move(dx / d * q, dz / d * q); if (Math.hypot(me.x - x, me.z - z) < q * .25 && ++stuck > 12) target = null; } } live = Object.keys(keys).length || target; if (live) show(roomAt(me.x, me.z).id); }
    moving = live; if (live || dirty > 0) { draw(); dirty--; if (live && raw < .5) { acc += raw; if (++n === 40) { const ms = acc / n * 1000; n = 0; acc = 0; if (ms > 34) { if (ratio > 1.01) { ratio = Math.max(1, ratio * .75); size(); } else if (reflOn) reflOn = false; else if (ratio > .7) { ratio = .7; size(); } } } } } }
  addEventListener('resize', () => { size(); dirty = 3; });

  // ---------- start ----------
  const say = (t, p) => { $('step').textContent = t; $('load').style.width = p + '%'; }, wait = () => new Promise(r => setTimeout(r, 30));
  async function start() {
    say('Loading the light', 25); const res = await fetch('light.png?v=r4'); if (!res.ok) throw new Error('light.png ' + res.status); const im = new Image(); im.src = URL.createObjectURL(await res.blob()); await Promise.all([im.decode(), document.fonts?.load('700 60px "Hind Madurai"', 'ஓம்').catch(() => 0)]);
    const v = new T.Texture(im); v.flipY = false; v.generateMipmaps = false; v.minFilter = v.magFilter = T.LinearFilter; v.encoding = T.LinearEncoding; v.needsUpdate = true; U.uVol.value = v;
    say('Building the rooms', 50); await wait(); drawBase(); build(); size(); say('Laying tiles and furniture', 75); await wait(); R.shadowMap.needsUpdate = true; makeEnv(); say('Opening the gate', 95); await wait(); place(HOUSE.rooms[0].v); show('gate'); setMode('walk'); draw(); document.body.classList.add('ready'); requestAnimationFrame(tick);
  }
  start().catch(e => { console.error(e); $('step').textContent = 'This device could not open the 3D view. Please try Chrome on a phone or computer with a newer browser.'; });
  window.__walk = { me, go, place, draw, setMode, legs, total, tourAt, free, ground, orb, R, U, set refl(v) { reflOn = v; }, show, size };
}
