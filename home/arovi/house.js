// The house itself: every wall, opening and piece of furniture, in feet.
// x = feet east of the west outer wall, z = feet south of the north outer wall, y = up (0 = indoor floor).
// Sizes are measured from FINAL.pdf (Model No 04, ground floor).
const HOUSE = (() => {
  const V3 = THREE.Vector3, PI = Math.PI;
  const parts = {};                      // "material|zone|roof" -> {p,n,u}
  const swings = [];                     // every hinged leaf: hinge x, z, length, closed direction, open direction, height (for the clash check)
  const blocks = [], floors = [];        // for walking: solid boxes and surfaces you can stand on
  const lights = [];                     // ceiling lights, used by the light bake
  let M = new THREE.Matrix4(), roof = 0, lvl = 0, seed = 7; // roof: 1 = hidden when looking from the top. lvl: 0 ground floor, 2 first floor
  const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

  // ---------- materials: colour, roughness, texture name, texture size in feet ----------
  const MAT = {
    wall: { c: '#f8f3ea', r: .9 }, wallSage: { c: '#c3c5b6', r: .92 }, wallClay: { c: '#e0cabb', r: .92 }, wallMist: { c: '#bdc6c8', r: .92 }, wallCelery: { c: '#dcd9c6', r: .92 }, wallOat: { c: '#e6d9c5', r: .92 }, olive: { c: '#7e8271', r: 1, t: 'weave', s: 1 }, terra: { c: '#a8705a', r: 1, t: 'weave', s: 1 }, mist: { c: '#7a8f97', r: 1, t: 'weave', s: 1 }, rugH: { c: '#d3c3a6', avg: '#a4957a', r: 1, t: 'rugb', s: 6 }, oat: { c: '#d9c8ab', r: 1, t: 'weave', s: 1 }, kSage: { c: '#999d8b', r: .4 }, kIvory: { c: '#f1eadd', r: .35 }, mural: { c: '#ffffff', avg: '#b98a5c', r: .8, t: 'mural', own: 1 }, mural2: { c: '#ffffff', avg: '#c9a36f', r: .8, t: 'mural2', own: 1 }, wallOut: { c: '#f3f0ea', r: .92 }, accent: { c: '#6b6c6e', r: .7 }, charc: { c: '#74777b', r: .9 }, cedar: { c: '#ffffff', avg: '#8c4f27', r: .42, t: 'cedar', s: 4, grain: 1 }, ledge: { c: '#ffffff', avg: '#77767a', r: .9, t: 'ledge', s: 4, flat: 1 }, gpave: { c: '#ffffff', avg: '#626a55', r: .85, t: 'gpave', s: 8 }, terr: { c: '#bdb5a8', r: .75, t: 'soft', s: 4 }, carve: { c: '#ffffff', r: .5, t: 'carve', own: 1, decal: 1, two: 1 }, sage: { c: '#cfc0ae', r: .9 }, clay: { c: '#e4d9ca', r: .9 }, blue: { c: '#e6e0d6', r: .9 }, blueP: { c: '#2f6db0', r: .45, two: 1 }, washStone: { c: '#8e8a86', r: .7, t: 'soft', s: 2 }, redOxide: { c: '#3a3a3c', r: .2 },
    ceil: { c: '#fcfaf6', r: .95 }, skirt: { c: '#cdbfae', r: .3 },
    tile: { c: '#ffffff', avg: '#b9ac9b', r: .18, t: 'stone', s: 8, refl: 1 }, sitTile: { c: '#ffffff', avg: '#6c6b6b', r: .22, t: 'terra', s: 4 },
    bathTile: { c: '#ffffff', avg: '#d8d3c8', r: .3, t: 'marble', s: 4 }, bathFloor: { c: '#ffffff', avg: '#8d877d', r: .5, t: 'anti', s: 2 },
    paver: { c: '#ffffff', avg: '#7f8082', r: .8, t: 'paver', s: 4 }, grass: { c: '#ffffff', avg: '#5b7a34', r: 1, t: 'grass', s: 8 }, road: { c: '#ffffff', avg: '#55565a', r: 1, t: 'noise', s: 8 }, earth: { c: '#d8d2a8', avg: '#6f7f45', r: 1, t: 'grass', s: 12 },
    teak: { c: '#ffffff', avg: '#8a5530', r: .42, t: 'teak', s: 4, grain: 1 }, walnut: { c: '#ffffff', avg: '#5a3a26', r: .45, t: 'walnut', s: 4, grain: 1 }, oak: { c: '#ffffff', avg: '#c39a6c', r: .5, t: 'oak', s: 4, grain: 1 },
    cream: { c: '#efe6d6', r: .35 }, white: { c: '#f6f4ef', r: .3 }, ceramic: { c: '#fbfbf9', r: .08 }, black: { c: '#1c1b1b', r: .35 }, granite: { c: '#2a2827', r: .15, t: 'soft', s: 2 },
    brass: { c: '#c9973f', r: .25, m: 1 }, beero: { c: '#b3a494', r: .32, m: .2 }, steel: { c: '#c4c6c8', r: .28, m: 1 }, iron: { c: '#2b2a2c', r: .5, m: .6 }, mirror: { c: '#e4eaec', r: .32, m: 1 },
    sofa: { c: '#d8cbb5', r: 1, t: 'weave', s: 1 }, sofa2: { c: '#7d6b57', r: 1, t: 'weave', s: 1 }, linen: { c: '#f4efe6', r: 1, t: 'weave', s: 1 }, rust: { c: '#b4532f', r: 1, t: 'weave', s: 1 }, mustard: { c: '#cf9a35', r: 1, t: 'weave', s: 1 }, green: { c: '#54704f', r: 1, t: 'weave', s: 1 }, indigo: { c: '#3d5570', r: 1, t: 'weave', s: 1 },
    curtain: { c: '#f4eee2', r: 1, t: 'weave', s: 1, two: 1 }, rug: { c: '#ffffff', avg: '#a5674a', r: 1, t: 'rug', own: 1 },
    leaf: { c: '#4f7f3a', r: .6, two: 1 }, leaf2: { c: '#7fa34a', r: .6, two: 1 }, leaf3: { c: '#2f5f38', r: .5, two: 1 }, bark: { c: '#8b7358', r: 1 }, pot: { c: '#b5673f', r: .8 }, potW: { c: '#e8e2d6', r: .6 }, soil: { c: '#4a3626', r: 1 }, wetTile: { c: '#ffffff', avg: '#5d6a70', r: .45, t: 'mosaic', s: 2 }, pebble: { c: '#ddd6c9', r: .8 }, flower: { c: '#e79a1c', r: .8, two: 1 }, flowerR: { c: '#c2263a', r: .8, two: 1 },
    gloss: { c: '#86776d', r: .14 }, quartz: { c: '#f3f0ec', r: .16 }, wallTile: { c: '#e6ddd2', r: .16 }, nero: { c: '#ffffff', avg: '#1d1a19', r: .1, t: 'nero', s: 4 }, travertine: { c: '#ffffff', avg: '#b7a78f', r: .35, t: 'travertine', s: 5 }, rose: { c: '#b87650', r: .22, m: 1 }, led: { c: '#ffd8c4', glow: 1.7 }, wave: { c: '#ffffff', avg: '#ddd2c2', r: .7, t: 'wave', own: 1 }, kalasam: { c: '#ffffff', avg: '#d8c8b8', r: .2, t: 'kalasam', own: 1 },
    honey: { c: '#ffffff', avg: '#a8703c', r: .3, t: 'honey', s: 4, grain: 1 }, slab: { c: '#ffffff', avg: '#a8703c', r: .16, t: 'slab', own: 1 }, tan: { c: '#b98256', r: .5 }, ash: { c: '#ffffff', avg: '#b39a83', r: .5, t: 'ash', s: 4, grain: 1 }, ivory: { c: '#e3d8c8', r: .4 }, greige: { c: '#8b817a', r: .45 }, slat: { c: '#7d6f65', r: .6 }, slatB: { c: '#4a413b', r: .8 }, bronze: { c: '#8f6c4a', r: .35, m: .8 },
    rugB: { c: '#ffffff', avg: '#bcae9f', r: 1, t: 'rugb', s: 6 }, quilt: { c: '#d8cbbb', r: 1, t: 'weave', s: 1 }, taupe: { c: '#8b7767', r: 1, t: 'weave', s: 1, two: 1 }, stoneP: { c: '#d8c9b3', r: .3, t: 'soft', s: 2 }, sunburst: { c: '#ffffff', avg: '#cfb999', r: .55, t: 'sunburst', own: 1 }, balaji: { c: '#ffffff', avg: '#8d7a66', r: .4, t: 'balaji', own: 1 }, warm: { c: '#ffdda8', glow: 1.9 },
    glass: { c: '#cfe3e6', r: .05, glass: 1 }, glassDark: { c: '#1d2529', r: .06 }, glow: { c: '#fff3dc', glow: 2.2 }, flame: { c: '#ffb43c', glow: 3 },
    carA: { c: '#f1f1ee', r: .2 }, carB: { c: '#22252a', r: .2 }, carC: { c: '#8f979c', r: .22 }, tyre: { c: '#1a1a1b', r: .9 }, upvc: { c: '#f4f5f4', r: .25 }, glassF: { c: '#dfe9ea', r: .15 }, tail: { c: '#a51c1c', r: .3 },
    tv: { c: '#ffffff', avg: '#223344', glow: .55, t: 'tv', own: 1 }, om: { c: '#ffffff', avg: '#a87a3a', r: .4, t: 'om', own: 1 }, kolam: { c: '#ffffff', r: 1, t: 'kolam', own: 1, decal: 1 }, art: { c: '#ffffff', avg: '#c98f5e', r: .8, t: 'art', own: 1 }, sign: { c: '#ffffff', avg: '#c9b28f', r: .8, t: 'sign', own: 1 }
  };

  // ---------- drawing helpers ----------
  const tmp = new V3(), nm = new THREE.Matrix3();
  function add(mat, geo, long) {
    if (MAT[mat].flat) long = 0;
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, m = MAT[mat];
    tmp.set(P.getX(0), P.getY(0), P.getZ(0)).applyMatrix4(M);
    const key = mat + '|' + Math.floor(tmp.x / 24) + ',' + Math.floor(tmp.z / 24) + '|' + (roof + lvl), o = parts[key] ||= { p: [], n: [], u: [] };
    nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i));
      if (m.own) o.u.push(U.getX(i), U.getY(i));
      else {
        let u, v; if (a >= b && a >= c) { u = z; v = y; if (long === 'y') [u, v] = [v, u]; } else if (b >= c) { u = x; v = z; if (long === 'z') [u, v] = [v, u]; } else { u = x; v = y; if (long === 'y') [u, v] = [v, u]; }
        const s = m.s || 1; o.u.push(u / s, v / s);
      }
      tmp.set(x, y, z).applyMatrix4(M); o.p.push(tmp.x, tmp.y, tmp.z);
      tmp.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(); o.n.push(tmp.x, tmp.y, tmp.z);
    }
  }
  const at = (x, z, rot, fn, y = 0) => { const old = M; M = old.clone().multiply(new THREE.Matrix4().makeRotationY(rot)).setPosition(new V3(x, y, z).applyMatrix4(old)); fn(); M = old; };
  const tilt = (x, y, z, rx, ry, rz, fn) => { const old = M; M = old.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); fn(); M = old; };
  function box(mat, x0, y0, z0, x1, y1, z1, open) { // open: 'x' or 'z' leaves out the two hidden end faces, so no dark line shows at a joint
    const w = x1 - x0, h = y1 - y0, d = z1 - z0; if (w <= .001 || h <= .001 || d <= .001) return;
    const g = new THREE.BoxGeometry(w, h, d); if (open) { const q = [...g.index.array]; q.splice(open === 'x' ? 0 : 24, 12); g.setIndex(q); } g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    add(mat, g, w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z');
  }
  function rbox(mat, x0, y0, z0, x1, y1, z1, r = .15) {
    const H = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; r = Math.min(r, ...H);
    const g = new THREE.BoxGeometry(2, 2, 2, 5, 5, 5).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, PA = P.array, NA = N.array, q = [0, 0, 0], e = [0, 0, 0];
    for (let i = 0; i < P.count; i++) {
      for (let k = 0; k < 3; k++) { const j = Math.round((PA[i * 3 + k] + 1) * 2.5), s = j < 3 ? -1 : 1, t = j < 3 ? j : 5 - j; q[k] = s * (H[k] - [0, .42, 1][t] * r); const c = Math.max(-(H[k] - r), Math.min(H[k] - r, q[k])); e[k] = q[k] - c; q[k] = c; }
      const l = Math.hypot(...e) || 1; for (let k = 0; k < 3; k++) { PA[i * 3 + k] = q[k] + e[k] / l * r; NA[i * 3 + k] = e[k] / l; }
    }
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(mat, g);
  }
  const cyl = (mat, x, y0, z, y1, r0, r1 = r0, n = 14) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n); g.translate(x, (y0 + y1) / 2, z); add(mat, g); };
  const rod = (mat, a, b, r, n = 6) => { const A = new V3(...a), B = new V3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); add(mat, g); };
  const ball = (mat, x, y, z, r, sy = 1, n = 12) => { const g = new THREE.SphereGeometry(r, n, Math.ceil(n * .7)); g.scale(1, sy, 1); g.translate(x, y, z); add(mat, g); };
  const lathe = (mat, x, y, z, pts, n = 20) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); g.computeVertexNormals(); g.translate(x, y, z); add(mat, g); };
  const flat = (mat, x0, z0, x1, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); add(mat, g); };
  const ceilP = (mat, x0, z0, x1, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); add(mat, g); };
  const pic = (mat, x, y, z, w, h) => { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y, z); add(mat, g); };       // faces local +z
  function poly(mat, pts, y0, y1) { // flat polygon in x,z pulled up from y0 to y1
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(0, y0, 0); add(mat, g);
  }
  const blk = (x0, z0, x1, z1, y0 = 0, y1 = 3) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { tmp.set(x, 0, z).applyMatrix4(M); a = Math.min(a, tmp.x); b = Math.min(b, tmp.z); c = Math.max(c, tmp.x); d = Math.max(d, tmp.z); } blocks.push([a, b, c, d, y0, y1]); };
  const swing = (n, hx, hz, len, cx, cz, ox, oz, F = lvl ? 11.5 : 0) => { const v = (x, z, w) => { const p = new THREE.Vector4(x, 0, z, w).applyMatrix4(M); return [p.x, p.z]; }; swings.push({ n, h: v(hx, hz, 1), len, c: v(cx, cz, 0), o: v(ox, oz, 0), F }); };
  const pairDoors = (n, x0, x1, z) => { const L = (x1 - x0) / 2; swing(n, x0, z, L - .03, 1, 0, 0, 1); swing(n, x1, z, L - .03, -1, 0, 0, 1); }; // two leaves opening toward local +z
  const light = (x, z, power, y = 10.6, show = 1) => { lights.push([x, y, z, power]); if (show) { const old = roof; roof = 1; cyl('white', x, 10.93, z, 11, .36, .36, 20); const g = new THREE.CircleGeometry(.29, 20); g.rotateX(PI / 2); g.translate(x, 10.92, z); add('glow', g); roof = old; } };

  // draws a storey F feet higher: shapes, walking blocks, floors and lamps all move up together
  const storey = (F, fn) => { const n = [blocks.length, lights.length, floors.length]; lvl = 2; at(0, 0, 0, fn, F); lvl = 0; for (const b of blocks.slice(n[0])) { b[4] += F; b[5] += F; } for (const l of lights.slice(n[1])) l[1] += F; for (const f of floors.slice(n[2])) f[4] += F; };
  const cove = (x0, z0, x1, z1, w = 1) => { const old = roof; roof = 1; for (const [a, b, c, d] of [[x0, z0, x1, z0 + w], [x0, z1 - w, x1, z1], [x0, z0 + w, x0 + w, z1 - w], [x1 - w, z0 + w, x1, z1 - w]]) box('ceil', a, 10.55, b, c, 10.75, d); const e = w - .1; for (const [a, b, c, d] of [[x0 + e, z0 + e, x1 - e, z0 + w + .05], [x0 + e, z1 - w - .05, x1 - e, z1 - e], [x0 + e, z0 + w, x0 + w + .05, z1 - w], [x1 - w - .05, z0 + w, x1 - e, z1 - w]]) box('glow', a, 10.78, b, c, 10.84, d); roof = old; };
  const sconce = (x, y, z, rot, p = 5) => { at(x, z, rot, () => { rbox('black', -.17, y - .42, 0, .17, y + .42, .34, .03); box('warm', -.13, y + .42, .04, .13, y + .45, .3); box('warm', -.13, y - .45, .04, .13, y - .42, .3); }); lights.push([x + Math.sin(rot) * .5, y + .9, z + Math.cos(rot) * .5, p]); };
  const flutes = (w, h, n = Math.round(w / .3)) => { box('walnut', -w / 2, 0, 0, w / 2, h, .04); for (let i = 0; i < n; i++) box('walnut', -w / 2 + (i + .17) * w / n, 0, .04, -w / 2 + (i + .83) * w / n, h, .1); for (const x of [-w / 2 - .07, w / 2]) box('warm', x, 0, 0, x + .07, h, .05); };

  // ---------- walls, doors, windows ----------
  const H = 11, box2 = (mat, ax, a, b, w0, w1, y0, y1) => ax === 'x' ? box(mat, a, y0, w0, b, y1, w1) : box(mat, w0, y0, a, w1, y1, b);
  function wall(ax, a, b, w0, w1, holes = [], base = 0, mat = 'wall', top = H) {
    let at0 = a;
    const solid = (p, q, y0, y1, over) => { ax === 'x' ? box(mat, p, y0, w0, q, y1, w1, over && 'x') : box(mat, w0, y0, p, w1, y1, q, over && 'z'); if (y0 < base + 5) ax === 'x' ? blocks.push([p, w0, q, w1, y0, y1]) : blocks.push([w0, p, w1, q, y0, y1]); };
    for (const [p, q, y0, y1] of holes) { solid(at0, p, base, top); solid(p, q, base, y0, 1); solid(p, q, y1, top, 1); if (y0 > base) ax === 'x' ? blocks.push([p, w0, q, w1, y0, y1]) : blocks.push([w0, p, w1, q, y0, y1]); at0 = q; }
    solid(at0, b, base, top);
  }
  const face = (mat, x0, x1, a, b, holes = []) => { let p = a; for (const [c, d, y0, y1] of holes) { box(mat, x0, 0, p, x1, H, c); box(mat, x0, 0, c, x1, y0, d, 'z'); box(mat, x0, y1, c, x1, H, d, 'z'); p = d; } box(mat, x0, 0, p, x1, H, b); }; // thin colour coat on a west wall, leaving the windows clear
  function win(ax, a, b, w0, w1, y0, y1, n = 2, fr = 'cedar') {
    const f = .16, m = (w0 + w1) / 2, B = (p, q, r, s, t = .2) => box2(fr, ax, p, q, m - t / 2, m + t / 2, r, s);
    B(a, b, y0, y0 + f, .3); B(a, b, y1 - f, y1, .3); B(a, a + f, y0, y1, .3); B(b - f, b, y0, y1, .3);
    for (let i = 1; i < n; i++) { const c = a + (b - a) * i / n; B(c - .07, c + .07, y0, y1); }
    if (y0 < 1.6 && y1 - y0 > 5) { B(a, b, y0 + 1.95, y0 + 2.09, .24); for (let i = 1, k = Math.round((b - a) / .42); i < k; i++) { const p = a + (b - a) * i / k; ax === 'x' ? rod('bronze', [p, y0, m + .12], [p, y1, m + .12], .02, 5) : rod('bronze', [m + .12, y0, p], [m + .12, y1, p], .02, 5); } } // slim upright bars, as in old Kerala windows
    else if (y1 - y0 > 2.5) for (let y = y0 + .55; y < y1 - .2; y += .5) ax === 'x' ? rod('iron', [a, y, m + .12], [b, y, m + .12], .025, 5) : rod('iron', [m + .12, y, a], [m + .12, y, b], .025, 5);
    box2('glass', ax, a + f, b - f, m - .02, m + .02, y0 + f, y1 - f);
    box2('granite', ax, a - .1, b + .1, w0 - .12, w1 + .12, y0 - .09, y0);
  }
  // hinge: 0 = at a, 1 = at b. side: -1 opens toward smaller coordinate, +1 toward larger. Leaf is drawn standing open.
  function door(ax, a, b, w0, w1, hinge, side, mat = 'walnut', h = 7, fr = mat) {
    const f = .2; box2(fr, ax, a, a + f, w0 - .06, w1 + .06, 0, h); box2(fr, ax, b - f, b, w0 - .06, w1 + .06, 0, h); box2(fr, ax, a, b, w0 - .06, w1 + .06, h - f, h);
    const L = b - a - .5, x = hinge ? b - f - .14 : a + f, hu = hinge ? b - f - .07 : a + f + .07, hv = side > 0 ? w1 + .05 : w0 - .05, cu = hinge ? -1 : 1; ax === 'x' ? swing('room door', hu, hv, L, cu, 0, 0, side) : swing('room door', hv, hu, L, 0, cu, side, 0); const s = side > 0 ? w1 + .05 : w0 - .05 - L, leaf = (u0, v0, y0, u1, v1, y1, m) => ax === 'x' ? box(m, u0, y0, v0, u1, y1, v1) : box(m, v0, y0, u0, v1, y1, u1);
    leaf(x, s, .04, x + .14, s + L, h - f - .04, mat);
    for (const [p, q] of [[.35, 2.7], [3.2, h - .7]]) leaf(x - .035, s + .35, p, x + .175, s + L - .35, q, mat);
    const e = side > 0 ? s + L - .3 : s + .2; leaf(x - .13, e, 3.1, x + .27, e + .1, 3.6, 'brass');
  }
  function curtain(ax, a, b, face, dir, y0, y1, mat = 'curtain') { // two gathered panels and a rod
    const w = Math.min(1.5, (b - a) * .24);
    for (const [p, q] of [[a - .5, a - .5 + w], [b + .5 - w, b + .5]]) {
      const n = 40, g = new THREE.PlaneGeometry(q - p, y1 - y0, n, 1), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin((P.getX(i)) / (q - p) * PI * 10) * .11);
      g.computeVertexNormals(); if (ax === 'z') g.rotateY(PI / 2);
      ax === 'x' ? g.translate((p + q) / 2, (y0 + y1) / 2, face + dir * .28) : g.translate(face + dir * .28, (y0 + y1) / 2, (p + q) / 2); add(mat, g);
    }
    ax === 'x' ? rod('brass', [a - .7, y1 + .05, face + dir * .28], [b + .7, y1 + .05, face + dir * .28], .05, 8) : rod('brass', [face + dir * .28, y1 + .05, a - .7], [face + dir * .28, y1 + .05, b + .7], .05, 8);
  }

  // flowing relief for the hall's west wall: u 0..1 left to right, v 0..1 bottom to top, returns 0..1
  const wave = (u, v) => {
    const X = 1.5, st = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
    const fam = (dx, dy, n, k, ph) => { const q = Math.hypot(dx, dy), t = Math.atan2(dy, dx) + k * Math.sin(q * 3.1 + ph) + k * .35 * Math.sin(q * 6.7 + ph * 2 + dy * 2); const f = t * n - Math.floor(t * n); return f < .78 ? Math.pow(f / .78, 1.7) : .5 + .5 * Math.cos((f - .78) / .22 * PI); };
    const x = u * X, m1 = st(.18, .62, v + .28 * Math.abs(u - .62) + .12 * u), m2 = 1 - st(.16, .5, Math.hypot(x, (v - .25) * .8));
    const h1 = fam(X * 1.06 - x, v - .66, 7.5, .3, .5) * (.3 + .7 * st(0, .35, X * 1.06 - x)), h2 = fam(x + .28, v - .02, 8, .22, 2.2);
    return h1 * m1 * (1 - m2) + h2 * m2 * .9;
  };
  const rrect = (mat, x0, y0, x1, y1, q, z) => { const p = new THREE.Shape(); p.moveTo(x0 + q, y0); p.lineTo(x1 - q, y0); p.absarc(x1 - q, y0 + q, q, -PI / 2, 0); p.lineTo(x1, y1 - q); p.absarc(x1 - q, y1 - q, q, 0, PI / 2); p.lineTo(x0 + q, y1); p.absarc(x0 + q, y1 - q, q, PI / 2, PI); p.lineTo(x0, y0 + q); p.absarc(x0 + q, y0 + q, q, PI, PI * 1.5); const g = new THREE.ShapeGeometry(p, 14); g.translate(0, 0, z); add(mat, g); };
  function washUnit() { // dining wash: fluted wood, black marble, black ribbed bowl, rose-gold tap, rounded mirror
    box('travertine', -2.95, 0, 0, 3.2, H, .05); box('nero', -2, 3.05, .05, 2, 8.1, .13); for (const x of [-2.09, 2.03]) box('led', x, 3.05, .05, x + .06, 8.1, .12);
    rrect('rose', -1.72, 3.75, 1.72, 7.85, .75, .15); rrect('mirror', -1.68, 3.79, 1.68, 7.81, .72, .165);
    box('walnut', -2, .95, .05, 2, 2.76, 1.6); for (const [y0, y1] of [[.97, 1.83], [1.87, 2.72]]) for (let i = 0; i < 40; i++) box('walnut', -1.98 + i * .0995, y0, 1.6, -1.98 + i * .0995 + .072, y1, 1.66);
    box('nero', -2.08, 2.76, .05, 2.08, 3.05, 1.76); box('led', -1.9, .9, .15, 1.9, .94, .22);
    const bx = .45, bz = .98; lathe('black', bx, 3.05, bz, [[.72, 0], [.74, .56], [.68, .56], [.6, .06], [0, .05]], 40); for (let i = 0; i < 44; i++) { const t = i / 44 * PI * 2; rod('black', [bx + Math.cos(t) * .725, 3.05, bz + Math.sin(t) * .725], [bx + Math.cos(t) * .745, 3.6, bz + Math.sin(t) * .745], .036, 5); } cyl('rose', bx, 3.1, bz, 3.13, .09);
    cyl('rose', -.55, 3.05, .55, 4.25, .085, .085, 18); rod('rose', [-.55, 4.12, .55], [.3, 4.12, .86], .06, 12); cyl('rose', .27, 3.98, .85, 4.12, .05); cyl('rose', -.55, 4.25, .55, 4.42, .05);
    box('black', -1.85, 3.05, .55, -1.05, 3.1, 1.15); lathe('walnut', -1.6, 3.1, .82, [[0, 0], [.13, 0], [.13, .35], [.05, .5], [.05, .68], [0, .68]], 14); rbox('linen', -1.38, 3.1, .65, -1.1, 3.24, 1.05, .05); box('black', 2.5, 4.3, .05, 2.82, 4.85, .09);
    blk(-2, 0, 2, 1.7);
  }

  const sprig = (x, y, z, q, n = 16) => { for (let i = 0; i < n; i++) { const d = i * 2.4, u = rnd(.75, 1.3), L = q * rnd(1.1, 1.9), ex = x + Math.cos(d) * Math.cos(u) * L, ey = y + Math.sin(u) * L, ez = z + Math.sin(d) * Math.cos(u) * L; rod('bark', [x, y, z], [ex, ey, ez], .013, 3); for (let k = 3; k < 11; k++) { const t = k / 10; for (const e of [-1, 1]) leafy(k % 3 ? 'leaf' : 'leaf2', x + (ex - x) * t, y + (ey - y) * t, z + (ez - z) * t, .2 * q, .08 * q, d + e * 1.1, .5, .3); } } };
  const vase = (mat, x, y, z, q) => lathe(mat, x, y, z, [[0, 0], [.22 * q, 0], [.42 * q, .35 * q], [.38 * q, .7 * q], [.16 * q, .95 * q], [.2 * q, 1.08 * q], [.14 * q, 1.08 * q], [.1 * q, .9 * q]], 22);
  const books = (x, y, z, n, up) => { for (let i = 0; i < n; i++) up ? box(['linen', 'indigo', 'rust', 'cream', 'black'][(i * 3 + n) % 5], x + i * .13, y, z, x + i * .13 + .115, y + .72 + (i % 3) * .09, z + .55) : box(['cream', 'taupe', 'black'][i % 3], x, y + i * .12, z, x + .85 - i * .05, y + i * .12 + .11, z + .6); };
  function wardrobe4(w, h = H, blind = 1.65) { // three tall sliding doors: ivory above, fluted band, light wood below. blind: the corner beside the dressing unit, reached from inside
    const d = 2, s = blind > 0 ? 1 : -1, a0 = s > 0 ? -w / 2 + blind : -w / 2, p = (w - Math.abs(blind)) / 3; box('ash', -w / 2, .2, 0, w / 2, h, d - .3); box('slatB', -w / 2, 0, 0, w / 2, .2, d - .3); box('ash', s > 0 ? -w / 2 : w / 2 + blind, 0, d - .3, s > 0 ? -w / 2 + blind : w / 2, h, d - .02);
    for (let i = 0; i < 3; i++) { const x0 = a0 + i * p + .01 - (i ? .04 : 0), x1 = a0 + (i + 1) * p - .01 + (i < 2 ? .04 : 0), z = d - (i % 2 ? .22 : .1); box('ash', x0, .06, z, x1, 2.95, z + .09); box('ivory', x0, 3.42, z, x1, h - .06, z + .09); box('ash', x0, 2.97, z, x1, 3.4, z + .05); const n = 15; for (let k = 0; k < n; k++) box('ash', x0 + (k + .18) * (x1 - x0) / n, 2.97, z + .05, x0 + (k + .8) * (x1 - x0) / n, 3.4, z + .095); for (const x of [x0, x1 - .06]) box('bronze', x, 3.42, z + .01, x + .06, h - .06, z + .1); }
    blk(-w / 2, 0, w / 2, d);
  }
  function dressUnit() { // fills the 4 ft wall between the wardrobes: slats, half-moon lit mirror, ledge with drawers, lit glass tower
    box('slatB', -2.02, 0, 0, .84, H, .05); for (let i = 0; i < 14; i++) { const x = -2 + i * .203, k = Math.min(Math.abs(.48 - x), Math.abs(.48 - x - .135)) / 2.14, q = x < .48 && k < 1 ? 2.5 * Math.sqrt(1 - k * k) - .3 : 0; if (q > .1) { box('slat', x, 0, .05, x + .135, 4.85 - q, .17); box('slat', x, 4.85 + q, .05, x + .135, H, .17); } else box('slat', x, 0, .05, x + .135, H, .17); }
    const moon = (mat, gx, gy, x1, z) => { const g = new THREE.CircleGeometry(1, 56, PI / 2, PI); g.scale(gx, gy, 1); g.translate(x1, 4.85, z); add(mat, g); };
    moon('warm', 2.25, 2.62, .5, .19); moon('mirror', 2.14, 2.5, .48, .24);
    box('warm', .66, 0, .05, .78, H, .2); box('warm', -.9, .02, .17, .66, .07, .24);
    box('greige', .84, 0, 0, .96, H, 1.5); box('greige', 1.94, 0, 0, 2.02, H, 1.5); box('greige', .96, 0, 0, 1.94, .35, 1.45); box('ivory', .96, .35, 0, 1.94, H, .06);
    for (let i = 1; i <= 7; i++) box('black', .96, .35 + i * 1.5, .06, 1.94, .39 + i * 1.5, 1.36); box('warm', 1.72, .4, .07, 1.78, H - .1, .12);
    for (const [x0, x1] of [[.96, 1.05], [1.85, 1.94]]) box('black', x0, .35, 1.38, x1, H, 1.48); for (const y of [.35, 10.87]) box('black', .96, y, 1.38, 1.94, y + .13, 1.48); box('glass', 1.05, .48, 1.42, 1.85, 10.87, 1.44); box('black', 1, 4.2, 1.48, 1.05, 6, 1.58);
    vase('ceramic', 1.35, .37, .7, .6); books(1.08, 1.9, .5, 3, 0); vase('rose', 1.35, 3.4, .7, .7); books(1.08, 4.9, .4, 5, 1); vase('black', 1.35, 6.4, .7, .65); lathe('brass', 1.4, 7.9, .7, [[0, 0], [.2, 0], [.3, .25], [.27, .25], [0, .05]]);
    box('greige', -2.02, 2.42, .17, .84, 3.08, 1.55); for (const [x0, x1] of [[-1.98, -.61], [-.57, .82]]) { box('greige', x0, 2.46, 1.55, x1, 3, 1.6); box('black', (x0 + x1) / 2 - .35, 2.93, 1.6, (x0 + x1) / 2 + .35, 3, 1.66); }
    box('greige', -2.02, 0, .17, -.9, 2.38, 1.5); for (let i = 0; i < 3; i++) { box('greige', -1.99, .22 + i * .72, 1.5, -.93, .9 + i * .72, 1.55); box('black', -1.75, .83 + i * .72, 1.55, -1.15, .9 + i * .72, 1.61); }
    vase('stoneP', -1.7, 3.08, .8, .42); sprig(-1.7, 3.48, .8, .42, 9); for (const [x, m, h] of [[.3, 'rose', .36], [.55, 'glassF', .5], [.08, 'ivory', .28]]) cyl(m, x, 3.08, .85, 3.08 + h, .085, .085, 14);
    blk(-2.02, 0, 2.02, 1.6);
  }
  function bedSoft(w, l) { // upholstered cream bed with quilt and taupe throw
    const h = w / 2; for (let i = 0; i < 9; i++) rbox('quilt', -h - .15 + i * (w + .3) / 9 + .01, .3, 0, -h - .15 + (i + 1) * (w + .3) / 9 - .01, 4.1, .42, .12); rbox('quilt', -h - .15, .25, .35, h + .15, 1.15, l + .2, .14); box('black', -h, 0, .5, h, .25, l);
    rbox('linen', -h + .04, 1, .4, h - .04, 1.8, l + .02, .2); rbox('quilt', -h - .05, 1.05, 2.5, h + .05, 1.93, l + .1, .2); for (let i = 0; i < 5; i++) rbox('taupe', -h - .1, 1.12 + (i % 2) * .02, 4.35 + i * .27, h + .1, 1.98 + (i % 2) * .03, 4.66 + i * .27, .1);
    for (const e of [-1, 1]) { tilt(e * h * .5, 1.8, .6, -.5, 0, 0, () => rbox('linen', -1.2, -.05, 0, 1.2, 1.35, .45, .22)); tilt(e * h * .48, 1.8, 1.15, -.55, 0, 0, () => rbox('taupe', -.85, 0, 0, .85, 1.05, .38, .18));
      wallTable(e * (h + .78), 'ash', 'ivory'); }
    tilt(0, 1.8, 1.55, -.55, 0, 0, () => rbox('quilt', -.75, 0, 0, .75, .7, .32, .15)); blk(-h - 1.32, 0, h + 1.32, 1.5); blk(-h - .1, 0, h + .1, l + .2);
  }
  function ganesha(q) { const b = (x, y, z, R, sy = 1) => ball('brass', x * q, y * q, z * q, R * q, sy, 14), c = (p, e, R) => rod('brass', p.map(v => v * q), e.map(v => v * q), R * q, 8); // seated, on a two-step base
    box('brass', -.62 * q, 0, -.4 * q, .62 * q, .12 * q, .45 * q); box('brass', -.54 * q, .12 * q, -.34 * q, .54 * q, .22 * q, .38 * q); for (let i = 0; i < 9; i++) b(-.48 + i * .12, .24, .3, .07, .7);
    b(0, .58, 0, .31, .95); b(0, .8, -.02, .22); for (const e of [-1, 1]) { c([e * .12, .34, .05], [e * .46, .32, .2], .1); c([e * .46, .32, .2], [e * .08, .28, .32], .085); c([e * .24, .82, 0], [e * .42, .62, .12], .065); c([e * .42, .62, .12], [e * .36, .74, .3], .055); c([e * .24, .86, -.05], [e * .46, .98, -.05], .055); c([e * .46, .98, -.05], [e * .44, 1.18, 0], .045); b(e * .44, 1.22, 0, .07); at(e * .24 * q, .02 * q, e * .5, () => { const g = new THREE.SphereGeometry(.17 * q, 14, 10); g.scale(1, 1.15, .25); g.translate(0, 1.08 * q, 0); add('brass', g); }); }
    b(0, 1.08, .04, .2, 1.05); let p = [0, 1.04, .2]; for (const e of [[.01, .92, .29], [.02, .78, .33], [.06, .66, .33], [.14, .6, .32], [.2, .64, .32]]) { c(p, e, .07 - (1.04 - e[1]) * .05); p = e; } for (const e of [-1, 1]) c([e * .09, .95, .2], [e * .14, .88, .32], .022);
    lathe('brass', 0, 1.22 * q, .02 * q, [[.2 * q, 0], [.22 * q, .06 * q], [.17 * q, .1 * q], [.16 * q, .2 * q], [.1 * q, .3 * q], [.09 * q, .36 * q], [.03 * q, .46 * q], [0, .52 * q]], 18); const hl = new THREE.TorusGeometry(.42 * q, .028 * q, 6, 32); hl.translate(0, 1.05 * q, -.2 * q); add('brass', hl);
  }

  // ---------- furniture (each faces local +z, back at z = 0, centred on x) ----------
  function sofa(n, mat = 'sofa') {
    const w = n * 2.2, h = w / 2; rbox(mat, -h - .5, .25, 0, h + .5, 1.1, 2.9, .12); rbox(mat, -h - .5, .9, 0, h + .5, 2.75, .65, .2);
    for (const s of [-1, 1]) { rbox(mat, s > 0 ? h : -h - .55, .3, .02, s > 0 ? h + .55 : -h, 2.05, 2.9, .2); box('walnut', s * h - .1, 0, .3, s * h + .1, .3, .5); box('walnut', s * h - .1, 0, 2.4, s * h + .1, .3, 2.6); }
    for (let i = 0; i < n; i++) { const x = -h + i * 2.2; rbox(mat, x + .02, 1.05, .6, x + 2.18, 1.6, 2.95, .18); tilt(0, 1.55, .62, -.16, 0, 0, () => rbox(mat, x + .05, 0, 0, x + 2.15, 1.45, .5, .2)); }
    tilt(-h + .75, 1.62, 1.25, -.35, .25, 0, () => rbox('olive', -.65, 0, 0, .65, 1.25, .4, .19)); tilt(h - .75, 1.62, 1.25, -.35, -.25, 0, () => rbox('terra', -.65, 0, 0, .65, 1.25, .4, .19));
    blk(-h - .5, 0, h + .5, 2.9);
  }
  function bed(w, l, cover, head = 'walnut') { // low simple bed, one padded headboard, wall-hung tables
    const h = w / 2; box(head, -h - .15, 0, 0, h + .15, 3.5, .22); for (let i = 0; i < 2; i++) rbox('oat', -h - .08 + i * (w + .16) / 2 + .02, 1.5, .16, -h - .08 + (i + 1) * (w + .16) / 2 - .02, 3.42, .46, .12);
    box(head, -h - .06, .35, .22, h + .06, 1, l + .08); box('black', -h + .3, 0, .5, h - .3, .35, l - .4); rbox('linen', -h, .95, .3, h, 1.75, l, .18); rbox('linen', -h - .05, 1.05, 2.3, h + .05, 1.84, l + .05, .14); rbox(cover, -h - .08, 1.02, l - 2.3, h + .08, 1.9, l + .09, .14);
    for (const s of [-1, 1]) { tilt(s * h * .5, 1.8, .55, -.5, 0, 0, () => rbox('linen', -1.15, -.05, 0, 1.15, 1.25, .45, .22)); wallTable(s * (h + .78), head, head); }
    tilt(0, 1.8, 1.2, -.55, 0, 0, () => rbox(cover, -.95, 0, 0, .95, .85, .35, .17)); blk(-h - 1.32, 0, h + 1.32, 1.5); blk(-h - .1, 0, h + .1, l + .1);
  }
  const slider = (w, h, d, n, fr, front, mirrorAt = -1) => { // sliding wardrobe: panels pass each other on two tracks, nothing swings into the room
    box(fr, -w / 2, 0, 0, w / 2, h, d - .28); for (const e of [-1, 1]) box(fr, e > 0 ? w / 2 - .1 : -w / 2, 0, 0, e > 0 ? w / 2 : -w / 2 + .1, h, d); box(fr, -w / 2, h - .16, 0, w / 2, h, d); box(fr, -w / 2, 0, 0, w / 2, .16, d);
    const p = (w - .2) / n; for (let i = 0; i < n; i++) { const a = -w / 2 + .1 + i * p - (i ? .04 : 0), b = -w / 2 + .1 + (i + 1) * p + (i < n - 1 ? .04 : 0), z = i % 2 ? d - .24 : d - .12; box(i === mirrorAt ? 'mirror' : front, a, .18, z, b, h - .18, z + .09); for (const x of [a, b - .07]) box(fr, x, .18, z + .005, x + .07, h - .18, z + .11); }
    blk(-w / 2, 0, w / 2, d);
  };
  const wallTable = (x, m, f, w = .53) => at(x, .28, 0, () => { box(m, -w, 1.05, 0, w, 1.85, 1.15); box(f, -w + .04, 1.1, 1.15, w - .04, 1.8, 1.19); box('warm', -w + .1, 1.02, .1, w - .1, 1.05, .16); rod('brass', [0, 6.4, .4], [0, 3.75, .4], .015, 5); lathe('linen', 0, 3.2, .4, [[.3, 0], [.12, .55]]); ball('warm', 0, 3.3, .4, .1, 1, 8); }); // wall-hung, floor stays free
  const chair = () => { // curved wooden back, tan leather seat
    rbox('tan', -.8, 1.4, .28, .8, 1.62, 1.85, .1); rbox('teak', -.76, 1.28, .32, .76, 1.42, 1.8, .06); for (const e of [-1, 1]) { rod('teak', [e * .66, 1.4, 1.62], [e * .8, 0, 1.78], .062, 7); rod('teak', [e * .74, 2.45, .5], [e * .82, 0, .22], .066, 7); }
    const n = 18, R = .84, Z = .98, w = .045, p = [], q = [], A = i => (i / n - .5) * PI * 1.12, lo = i => 2.4 - .1 * Math.sin(PI * i / n), hi = i => 2.56 + .44 * Math.pow(Math.sin(PI * i / n), .8), P3 = (i, r, y) => [Math.sin(A(i)) * r, y, Z - Math.cos(A(i)) * r], N3 = (i, k) => [Math.sin(A(i)) * k, 0, -Math.cos(A(i)) * k];
    const quad = (a, b, c, d, na, nb, nc, nd) => { p.push(...a, ...b, ...c, ...a, ...c, ...d); q.push(...na, ...nb, ...nc, ...na, ...nc, ...nd); }, U3 = [0, 1, 0], D3 = [0, -1, 0];
    for (let i = 0; i < n; i++) { const k = i + 1, o = R + w, m = R - w, a = N3(i, 1), b = N3(k, 1), c = N3(i, -1), d = N3(k, -1); quad(P3(i, o, lo(i)), P3(i, o, hi(i)), P3(k, o, hi(k)), P3(k, o, lo(k)), a, a, b, b); quad(P3(k, m, lo(k)), P3(k, m, hi(k)), P3(i, m, hi(i)), P3(i, m, lo(i)), d, d, c, c); quad(P3(i, m, hi(i)), P3(k, m, hi(k)), P3(k, o, hi(k)), P3(i, o, hi(i)), U3, U3, U3, U3); quad(P3(i, o, lo(i)), P3(k, o, lo(k)), P3(k, m, lo(k)), P3(i, m, lo(i)), D3, D3, D3, D3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q), 3)); add('teak', g); };
  function wc() { lathe('ceramic', 0, 0, 1.2, [[0, 0], [.42, 0], [.38, .5], [.62, 1.1], [.68, 1.3], [.55, 1.34], [.4, 1.2], [0, .8]]); const g = new THREE.CylinderGeometry(.7, .7, .09, 24); g.scale(1, 1, 1.15); g.translate(0, 1.4, 1.2); add('ceramic', g); rbox('ceramic', -.6, .3, 0, .6, 1.4, .7, .1); rbox('ceramic', -.62, 1.4, .02, .62, 2.7, .55, .08); cyl('steel', 0, 2.68, .28, 2.74, .1); rod('steel', [.9, 1.9, .05], [.9, 1.3, .15], .04); blk(-.7, 0, .7, 1.95); }
  function vanity(w) { const h = w / 2; box('walnut', -h, 1.1, 0, h, 2.6, 1.6); box('granite', -h - .05, 2.6, 0, h + .05, 2.72, 1.7); lathe('ceramic', 0, 2.72, .85, [[0, 0], [.5, 0], [.68, .42], [.62, .42], [.35, .1], [0, .1]], 24); rod('steel', [0, 2.72, .12], [0, 3.5, .12], .05); rod('steel', [0, 3.48, .12], [0, 3.42, .6], .04); box('brass', -h + .08, 3.9, 0, h - .08, 6.6, .06); box('mirror', -h + .14, 3.96, .05, h - .14, 6.54, .08); box('glow', -h + .2, 6.75, .02, h - .2, 6.85, .16); blk(-h, 0, h, 1.7); }
  function shower() { rod('steel', [0, 3.2, .1], [0, 7, .1], .04); rod('steel', [0, 7, .1], [0, 7, 1.2], .04); cyl('steel', 0, 6.86, 1.2, 6.94, .42, .42, 20); box('steel', -.3, 3.4, 0, .3, 3.6, .18); }
  function leafy(mat, x, y, z, len, wid, dir, up, droop = 1) { // one bent leaf
    const n = 6, p = [], pos = [], d = [Math.cos(dir), Math.sin(dir)], s = [-d[1], d[0]];
    for (let i = 0; i <= n; i++) { const t = i / n, r = len * t * Math.cos(up * (1 - t * .6)), h = len * (Math.sin(up) * t - droop * .55 * t * t), w = wid * Math.sin(PI * Math.min(1, t * .92 + .08)) * .5; p.push([x + d[0] * r, y + h, z + d[1] * r, w]); }
    for (let i = 0; i < n; i++) { const [a, b, c, w] = p[i], [e, f, g, v] = p[i + 1], A = [a - s[0] * w, b, c - s[1] * w], B = [a + s[0] * w, b, c + s[1] * w], C = [e + s[0] * v, f, g + s[1] * v], D = [e - s[0] * v, f, g - s[1] * v]; pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(mat, g);
  }
  function plant(kind, x, y, z, s = 1) {
    if (kind === 'broad') for (let i = 0; i < 15; i++) { const d = i * 2.4, u = rnd(.7, 1.35), l = s * rnd(1.5, 2.6); rod('leaf3', [x, y, z], [x + Math.cos(d) * .25 * s, y + s * .8, z + Math.sin(d) * .25 * s], .025 * s, 4); leafy(i % 3 ? 'leaf3' : 'leaf', x + Math.cos(d) * .15 * s, y + s * rnd(.3, .9), z + Math.sin(d) * .15 * s, l, l * .42, d, u); }
    if (kind === 'palm') for (let i = 0; i < 13; i++) { const d = i * 2.4 + rnd(.4), L = s * rnd(2.6, 4), u = rnd(1.05, 1.4), q = t => [x + Math.cos(d) * L * t * Math.cos(u * (1 - t * .5)), y + L * (Math.sin(u) * t - .42 * t * t), z + Math.sin(d) * L * t * Math.cos(u * (1 - t * .5))]; for (let k = 0; k < 7; k++) rod('leaf2', q(k / 7), q((k + 1) / 7), .02 * s, 3); for (let k = 2; k < 11; k++) for (const e of [-1, 1]) leafy(i % 2 ? 'leaf' : 'leaf2', ...q(k / 10), s * (1.05 - Math.abs(k - 5) * .09), .1 * s, d + e * .85, .35); }
    if (kind === 'snake') for (let i = 0; i < 11; i++) { const d = i * 2.4; leafy(i % 2 ? 'leaf3' : 'leaf2', x + Math.cos(d) * .15 * s, y, z + Math.sin(d) * .15 * s, s * rnd(1.8, 2.9), .3 * s, d, 1.42, .05); }
    if (kind === 'bush') for (let i = 0; i < 46; i++) { const d = i * 2.4, h = rnd(0, 1); leafy(i % 3 ? 'leaf' : 'leaf2', x + Math.cos(d) * .3 * s * (1 - h), y + h * s, z + Math.sin(d) * .3 * s * (1 - h), s * rnd(.6, 1), .3 * s, d, .35 + h * .8, .6); }
    if (kind === 'flower') { plant('bush', x, y, z, s); for (let i = 0; i < 9; i++) ball(i % 2 ? 'flower' : 'flowerR', x + rnd(-.6, .6) * s, y + rnd(.7, 1.25) * s, z + rnd(-.6, .6) * s, .11 * s, .8, 6); }
  }
  const pot = (x, y, z, r, h, mat = 'pot') => { lathe(mat, x, y, z, [[0, 0], [r * .7, 0], [r, h * .92], [r * 1.08, h * .92], [r * 1.08, h], [r * .92, h], [r * .9, h * .88], [0, h * .88]]); cyl('soil', x, y + h * .84, z, y + h * .9, r * .88); };
  function coconut(x, z, h, lean) { const y = -1.5; let px = x, pz = z; for (let i = 0; i < 12; i++) { const t = (i + 1) / 12, nx = x + lean * t * t, ny = y + h * t; rod('bark', [px, y + h * i / 12, pz], [nx, ny + .08, pz], .5 - .2 * t, 9); px = nx; } for (let i = 0; i < 17; i++) { const d = i * 2.4, L = rnd(8.5, 11), u = rnd(.2, 1.15), q = t => [px + Math.cos(d) * L * t * Math.cos(u * (1 - t * .5)), y + h + L * (Math.sin(u) * t - .62 * t * t), pz + Math.sin(d) * L * t * Math.cos(u * (1 - t * .5))]; for (let k = 0; k < 6; k++) rod('leaf2', q(k / 6), q((k + 1) / 6), .07, 3); for (let k = 2; k < 17; k++) for (const e of [-1, 1]) leafy(k % 2 ? 'leaf' : 'leaf3', ...q(k / 16), 2.7 - Math.abs(k - 7) * .16, .3, d + e * .95, .1, 1); } for (let i = 0; i < 7; i++) ball('leaf2', px + Math.cos(i) * .7, y + h - .7, pz + Math.sin(i) * .7, .45, 1.15, 8); }
  function lampBrass(x, y, z, s = 1) { lathe('brass', x, y, z, [[0, 0], [.42, 0], [.42, .06], [.3, .14], [.1, .22], [.07, .5], [.14, .56], [.07, .62], [.06, 1.3], [.13, 1.36], [.06, 1.42], [.06, 1.7], [.2, 1.78], [.36, 1.92], [.38, 1.96], [.1, 1.9], [.05, 2.05], [.07, 2.2], [0, 2.4]].map(p => [p[0] * s, p[1] * s]), 18); for (let i = 0; i < 5; i++) { const d = i * PI * .4; const g = new THREE.ConeGeometry(.035 * s, .15 * s, 6); g.translate(x + Math.cos(d) * .32 * s, y + 2.04 * s, z + Math.sin(d) * .32 * s); add('flame', g); } }
  function car(paint) { // nose toward local +z, centred
    const ex = (mat, pts, w, y) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: w - .5, bevelEnabled: true, bevelSize: .22, bevelThickness: .25, bevelSegments: 4, curveSegments: 24 }); g.translate(0, 0, -(w - .5) / 2); g.rotateY(-PI / 2); add(mat, g); };
    ex(paint, [[-6.6, .9], [-6.75, 1.6], [-6.6, 2.7], [-5.6, 3.05], [-2, 3.05], [2.4, 3.0], [5.2, 2.65], [6.6, 2.1], [6.8, 1.3], [6.4, .75], [0, .7], [-6.2, .75]], 5.7);
    ex('glassDark', [[-5.6, 2.95], [-4.4, 4.25], [-2.6, 4.72], [-.4, 4.72], [1.2, 4.2], [3, 3.0], [0, 2.9], [-5, 2.9]], 4.9);
    rbox(paint, -2.15, 4.55, -3.9, 2.15, 4.92, .35, .16); for (const s of [-1, 1]) { tilt(s * 2.3, 3, 2.75, -.93, 0, 0, () => box(paint, -.09, -.1, -.1, .09, 2.35, .12)); box(paint, s * 2.42 - .06, 2.9, -1.35, s * 2.42 + .06, 4.6, -1.05); rbox(paint, s * 2.95 - .28, 3.0, 1.55, s * 2.95 + .28, 3.4, 1.95, .12); rbox('glow', s * 2 - .55, 1.95, 6.3, s * 2 + .55, 2.3, 6.98, .1); rbox('tail', s * 2 - .65, 2.05, -7.03, s * 2 + .65, 2.42, -6.4, .1); }
    rbox('black', -1.5, 1.15, 6.5, 1.5, 1.75, 7.1, .08); rbox('white', -.8, 1.28, 6.9, .8, 1.6, 7.14, .02); rbox('black', -2.5, .8, -7.06, 2.5, 1.3, -6.4, .1); rbox('white', -.8, 1.5, -7.06, .8, 1.85, -6.8, .02); box('steel', -1, 1.98, -7.03, 1, 2.06, -6.8);
    for (const [x, z] of [[-1, 4.2], [1, 4.2], [-1, -4.2], [1, -4.2]]) { const g = new THREE.CylinderGeometry(1.08, 1.08, .75, 26); g.rotateZ(PI / 2); g.translate(x * 2.62, 1.08, z); add('tyre', g); const k = new THREE.CylinderGeometry(.72, .72, .8, 5); k.rotateZ(PI / 2); k.translate(x * 2.62, 1.08, z); add('steel', k); }
    blk(-3, -7, 3, 7, -1.5, 3);
  }
  const frame = (w, h, y, mat = 'art') => { box('walnut', -w / 2 - .1, y - .1, 0, w / 2 + .1, y + h + .1, .1); pic(mat, 0, y + h / 2, .11, w, h); };

  // ================= PLOT =================
  const eastX = z => 67.3 - (z + 5.7) * 3.5 / 78.95, northZ = x => -6.77 + (x + 2.75) * 1.07 / 70.05, E = Math.atan2(-3.5, 78.95);
  floors.push([-200, -200, 200, 200, -1.5]);
  flat('earth', -160, -150, 66, 160, -1.62);
  at(eastX(33), 33, E, () => { flat('earth', 0, -160, 6, 160, -1.6); flat('road', 6, -160, 30, 160, -1.55); flat('earth', 30, -160, 160, 160, -1.6); for (let z = -150; z < 150; z += 14) flat('white', 17.7, z, 18.2, z + 7, -1.53); flat('paver', 0, -37, 6, -21, -1.52); flat('paver', 0, -17, 6, -10.5, -1.52); });
  flat('paver', -2.75, -6.7, 66.9, 73.2, -1.5);
  for (const [a, b, c, d] of [[60.2, 38.5, 63.6, 72.5]]) { flat('grass', a, b, c, d, -1.42); box('cream', a - .3, -1.5, b - .3, a, -1.3, d); box('cream', a - .3, -1.5, b - .3, c, -1.3, b); box('cream', a, -1.5, d, c, -1.3, d + .3); }
  const cw = (a, b, zt = 3.6) => { box('wallOut', -.3, -1.5, a, .3, zt, b); box('white', -.5, zt, a - .1, .5, zt + .22, b + .1); box('charc', -.36, -1.5, a, .36, -.75, b); // white wall with grey stone panels and a lamp on each
    const n = Math.max(1, Math.floor((b - a) / 9)), p = (b - a) / n; for (let i = 0; i < n; i++) { const z = a + (i + .5) * p, w = Math.min(1.9, p * .3); box('ledge', -.38, -.75, z - w, .38, zt, z + w); for (const [r, x] of [[PI / 2, .38], [-PI / 2, -.38]]) at(x, z, r, () => { rbox('black', -.15, 1.5, 0, .15, 2.25, .3, .03); box('warm', -.11, 2.25, .04, .11, 2.28, .26); box('warm', -.11, 1.47, .04, .11, 1.5, .26); }); } };
  at(eastX(33), 33, E, () => { // compound wall on the road side, with the two gates
    const G = [-36.5, -21.5], S = [-15.9, -11.7]; cw(-39.6, G[0]); cw(G[1], S[0]); cw(S[1], 40.2);
    for (const z of [...G, ...S]) { box('ledge', -.65, -1.5, z - .65, .65, 5, z + .65); box('white', -.85, 5, z - .85, .85, 5.25, z + .85); rbox('glow', -.3, 5.25, z - .3, .3, 5.85, z + .3, .1); }
    const leaf = (z0, z1) => { box('iron', -.1, -1.25, z0, .1, -1.05, z1); box('iron', -.1, 3.9, z0, .1, 4.1, z1); for (const z of [z0, z1 - .2]) box('iron', -.1, -1.25, z, .1, 4.1, z + .2); for (let y = -.85; y < 3.7; y += .62) box('cedar', -.06, y, z0 + .2, .06, y + .5, z1 - .2); };
    leaf(G[0] + .75, (G[0] + G[1]) / 2 - .05); leaf((G[0] + G[1]) / 2 + .05, G[1] - .75);
    at(-.3, S[1] - .7, -PI / 2, () => leaf(0, 2.75)); // small gate stands open
    for (const [a, b] of [[-40, S[0] + .65], [S[1] - .65, 40.3]]) for (let z = a; z < b - .01; z += Math.min(4, b - z)) blk(-.4, z, .4, Math.min(z + 4, b), -1.5, 4);
    at(-.68, S[0], -PI / 2, () => pic('sign', 0, 3, 0, 1.1, .7)); at(.68, S[0], PI / 2, () => pic('sign', 0, 3, 0, 1.1, .7));
  });
  at(32.3, -6.35, Math.atan2(1.07, 70.05) * -1, () => { box('wallOut', -35, -1.5, -.3, 34.6, 3.6, 0); box('white', -35, 3.6, -.4, 34.6, 3.8, .1); box('charc', -35, -1.5, 0, 34.6, -.75, .03); }); blocks.push([-3, -7.2, 67, -6.0, -1.5, 4]);
  box('wallOut', -3.2, -1.5, -6.9, -2.75, 3.6, 73.6); blocks.push([-3.2, -7, -2.75, 74, -1.5, 4]); box('wallOut', -3.2, -1.5, 73.25, 64, 3.6, 73.7); blocks.push([-3.2, 73.25, 64, 73.7, -1.5, 4]);
  for (let z = 40.4; z < 71; z += 3.1) plant(z % 2 > 1 ? 'flower' : 'bush', eastX(z) - 1.5, -1.42, z, 1.25);
  roof = 1; coconut(62.5, 69, 26, 3); roof = 0; coconut(118, 96, 30, 3); coconut(-9, 20, 32, -3); coconut(-12, 60, 27, 2); coconut(-16, 4, 29, 3); coconut(-10, 42, 24, -2); coconut(-18, 74, 30, 3); coconut(20, 84, 27, 3);
  // front yard: grey stone with grass joints, two lawns with white curbs, shrubs and post lamps. The way for cars and for walking stays open
  flat('gpave', 48.2, 12, 65, 38.4, -1.49);
  for (const [a, b, c, d] of [[50.4, 24, 63.6, 36.4], [51.4, 12.9, 64, 16.1]]) { flat('grass', a, b, c, d, -1.4); for (const [p, q, r, t] of [[a - .3, b - .3, c + .3, b], [a - .3, d, c + .3, d + .3], [a - .3, b, a, d], [c, b, c + .3, d]]) box('white', p, -1.5, q, r, -1.28, t); }
  const post = (x, z) => { box('charc', x - .2, -1.45, z - .2, x + .2, .9, z + .2); box('warm', x - .19, .9, z - .19, x + .19, 1.3, z + .19); box('charc', x - .22, 1.3, z - .22, x + .22, 1.45, z + .22); lights.push([x, 1.9, z, 3]); blk(x - .2, z - .2, x + .2, z + .2, -1.5, 2); };
  for (const [x, z] of [[51.4, 25], [62.6, 25], [51.4, 35.4], [62.8, 15.2], [52.6, 15.2]]) post(x, z);
  plant('palm', 61, -1.4, 33.6, 1.5); plant('palm', 53.4, -1.4, 33.2, 1); plant('broad', 57.4, -1.4, 34.2, 1.1); plant('snake', 55.2, -1.4, 34.6, .9); plant('flower', 59, -1.4, 35, .9); for (let i = 0; i < 6; i++) plant(i % 3 === 1 ? 'flower' : 'bush', 52.6 + i * 1.9, -1.4, 35.6, .8); for (let i = 0; i < 6; i++) plant(i % 2 ? 'bush' : 'flower', 53.8 + i * 1.75, -1.4, 13.7, .7); plant('snake', 58, -1.4, 15.2, .7);
  for (const [z, k] of [[25.6, 'bush'], [27.6, 'flower'], [29.6, 'bush'], [31.6, 'flower']]) plant(k, 62.7, -1.4, z, .75);
  { // kolam in front of the steps
    const g = new THREE.PlaneGeometry(6, 6); g.rotateX(-PI / 2); g.translate(52.2, -1.485, 19.2); add('kolam', g);
  }

  // ================= SHELL =================
  const roomFloor = (m, a, b, c, d) => { flat(m, a, b, c, d, 0); };
  floors.push([0, 7, 12.5, 70.5, 0], [12.5, 16.6, 41.75, 70.5, 0], [41.75, 48, 42.8, 52, -.75], [35, 16.5, 43.25, 35, 0], [43.25, 16.5, 44.25, 35, -.5], [44.25, 16.5, 48, 35, -1], [0, -6, 48, 16.5, -1], [.75, -6, 4.87, 6.75, -1]);
  box('granite', 41.75, -1.5, 48, 42.8, -.75, 52); floors.push([4.87, 0, 12.5, 7.1, 0]);
  roomFloor('tile', .75, 13.85, 11.75, 39.25); roomFloor('tile', 11.75, 17.25, 34.5, 34.2); roomFloor('tile', 7.16, 35, 38.1, 52); roomFloor('tile', 30, 34.2, 34.5, 35); roomFloor('tile', 8.3, 39.25, 11.3, 40); roomFloor('tile', .75, 52.75, 11.75, 69.75);
  roomFloor('tile', 11.75, 52, 23.5, 58); roomFloor('tile', 12.5, 58, 24.25, 69.75); roomFloor('tile', 31, 52, 41, 69.75); roomFloor('tile', 34.5, 17.6, 35.25, 20.7); roomFloor('tile', 38.1, 48.5, 38.85, 51.8);
  roomFloor('bathFloor', .75, 7.1, 11.75, 13.85); roomFloor('bathFloor', .75, 40, 6.77, 52.75); roomFloor('bathFloor', 24.25, 58.75, 30.25, 69.75); roomFloor('bathFloor', 4.87, .75, 11.75, 6.75);
  roomFloor('sitTile', 35.25, 16.5, 43.25, 34.2); roomFloor('sitTile', 38.85, 34.2, 43.25, 35); roomFloor('sitTile', 38.85, 35, 41.75, 52);
  // sit-out is 8 ft deep; one step down to a covered strip at car parking level, up to the pillar line
  box('granite', 43.25, -1.5, 16.5, 44.25, -.5, 35); box('granite', 43.19, -.06, 16.45, 43.31, .015, 35); flat('paver', 44.25, 16.5, 48, 35, -1); box('accent', 44.25, -1.5, 34.98, 48, -1.01, 35.02);
  // plinth
  box('accent', 0, -1.5, 7.1, .02, 0, 70.5); box('accent', 4.87, -1.5, 0, 12.5, -.01, .02); box('accent', 12.48, -1.5, 0, 12.52, 0, 16.5); box('accent', 12.5, -1.5, 16.48, 43.25, -.01, 16.5); box('accent', 41.75, -1.5, 35, 41.77, -.01, 70.5); box('accent', 41.75, -1.5, 34.98, 43.25, -.01, 35); box('accent', 0, -1.5, 70.48, 41.75, 0, 70.52); box('accent', 4.85, -1.5, 0, 4.87, 0, 6.75); box('accent', .75, -1.5, 6.73, 4.87, 0, 6.75);
  flat('paver', 0, -5.77, 48, 16.5, -1); box('cream', 47.9, -1.5, -5.77, 48.15, -.98, 35); poly('paver', [[48.1, -4], [51, -4], [51, 13], [48.1, 13]], -1.5, -1.47); tilt(48.1, -1, 4.5, 0, 0, -.17, () => box('paver', 0, -.05, -8, 3, 0, 8)); floors.push([48, -3.5, 49, 12.5, -1.17], [49, -3.5, 50, 12.5, -1.34]);

  wall('z', 0, 70.5, 0, .75, [[8.55, 11.55, 5, 8], [22.6, 26.6, 1, 8], [27.4, 35.2, 8.8, 10.3], [46.2, 50.2, 5, 8], [53.1, 57, 1, 8]], -1);
  wall('x', 4.87, 12.5, 0, .75, [[6.65, 9.7, 5, 8]], -1); wall('z', .75, 6.75, 4.87, 5.25, [[1.05, 3.55, 0, 7]]); wall('x', .75, 11.75, 6.75, 7.1, [], -1);
  wall('z', .75, 39.25, 11.75, 12.5, [], -1); wall('x', .75, 11.75, 13.1, 13.85, [[9.15, 11.65, 0, 7]]); wall('x', .75, 11.75, 21.9, 22.27, [[8.95, 11.73, 0, 7.5]]);
  wall('x', .75, 18.1, 39.25, 40, [[8.3, 11.3, 0, 7], [12.75, 17.5, .75, 8.75]]); wall('z', 40, 52, 6.77, 7.16); wall('x', .75, 12.5, 52, 52.75, [[4.1, 6.65, 0, 7]]); blocks.push([12.5, 52, 19.15, 52.3, 0, 11]);
  wall('z', 52.75, 69.75, 11.75, 12.5, [[53.2, 56.2, 0, 7]]);
  wall('x', 12.5, 35.25, 16.5, 17.25, [[13.4, 17.45, 1, 8], [23.5, 29.5, 1, 8]], -1);
  wall('z', 17.25, 34.2, 34.5, 35.25, [[17.6, 20.9, 0, 7.6], [25.7, 33.7, 1, 8]]);
  wall('x', 12.5, 30, 34.2, 35); wall('x', 34.5, 41.75, 34.2, 35); wall('z', 35, 39.25, 17.75, 18.1, [[35.5, 38.75, 0, 7.3]]);
  wall('z', 35, 52, 38.1, 38.85, [[35.6, 41.6, 1.5, 8], [48.5, 51.8, 0, 7]]);
  wall('x', 23.5, 31, 52, 52.75, [[25.8, 28.8, 0, 7]]); wall('x', 35, 41.75, 52, 52.75);
  wall('z', 52.75, 69.75, 23.5, 24.25, [[62, 64.5, 0, 7]]); wall('x', 12.5, 31, 58, 58.75, [[20, 23, 0, 7]]);
  wall('z', 52.75, 69.75, 30.25, 31); wall('z', 52.75, 69.75, 41, 41.75, [[54.4, 58.3, 3.6, 7]], -1);
  wall('x', .75, 41.75, 69.75, 70.5, [[1.5, 11, 8.8, 10.3], [15.2, 21.2, 1, 8], [25.2, 28.8, 5, 8], [32, 34.2, 3.6, 7], [37.2, 39.4, 3.6, 7]], -1);
  box('wall', 30, 9.2, 34.2, 34.5, H, 35); box('wall', 31, 8, 52, 35, H, 52.75); box('wall', 12.48, 9, 52, 23.5, H, 52.75);
  blocks.push([25.8, 52, 28.8, 52.75, 0, 7]);
  // feature walls (thin panels on the wall face)
  face('wallOat', .75, .78, 22.3, 39.25, [[22.6, 26.6, 1, 8], [27.4, 35.2, 8.8, 10.3]]);
  // (sage panel leaves the window clear)
  // bathroom wall tiles, 7 ft high
  const tileBath = (x0, z0, x1, z1, gaps) => { const t = .03, seg = (ax, a, b, w0, w1, holes) => { let p = a; for (const [c, d, y0, y1] of holes) { box2('bathTile', ax, p, c, w0, w1, 0, 7.2); box2('bathTile', ax, c, d, w0, w1, 0, y0); box2('bathTile', ax, c, d, w0, w1, y1, 7.2); p = d; } box2('bathTile', ax, p, b, w0, w1, 0, 7.2); }; seg('x', x0, x1, z0, z0 + t, gaps.n || []); seg('x', x0, x1, z1 - t, z1, gaps.s || []); seg('z', z0, z1, x0, x0 + t, gaps.w || []); seg('z', z0, z1, x1 - t, x1, gaps.e || []); };
  tileBath(.75, 7.1, 11.75, 13.1, { s: [[9.15, 11.65, 0, 7]], w: [[8.55, 11.55, 5, 8]] }); tileBath(.75, 40, 6.77, 52, { s: [[4.1, 6.65, 0, 7]], w: [[46.2, 50.2, 5, 8]] }); tileBath(24.25, 58.75, 30.25, 69.75, { w: [[62, 64.5, 0, 7]], s: [[25.2, 28.8, 5, 8]] }); tileBath(5.25, .75, 11.75, 6.75, { n: [[6.65, 9.7, 5, 8]], w: [[1.05, 3.55, 0, 7]] });

  // sit-out: grey stone on the left wall, grey plaster round the window, teak ceiling
  box('ledge', 35.28, 0, 34.13, 41.75, 9.7, 34.2); for (const [a, b, y0, y1] of [[24.7, 25.6, 0, H], [33.8, 34.2, 0, H], [25.6, 33.8, 0, .9], [25.6, 33.8, 8.1, H]]) box('charc', 35.25, y0, a, 35.29, y1, b);
  roof = 1; for (let z = 17.3; z < 34; z += .56) box('cedar', 35.3, 10.945, z, 47.15, 10.995, z + .53); roof = 0;
  // columns
  for (const [a, b, c, d] of [[0, -5.77, .75, -4.6], [11.75, -5.77, 13, -5], [28.8, -5.77, 30, -5], [46.8, -5.77, 48, -5]]) { box('ledge', a - .05, -1.5, b - .05, c + .05, 3.4, d + .05); box('white', a - .12, 3.4, b - .12, c + .12, 3.62, d + .12); box('wallOut', a, 3.62, b, c, H, d); blocks.push([a, b, c, d, -1.5, H]); }
  for (const [a, b, c, d] of [[46.8, 16.5, 48, 17.25], [46.8, 34.2, 48, 35]]) { // same pillars at the sit-out, covered in teak with a stone foot
    box('wallOut', a, -1.5, b, c, H, d); box('ledge', a - .1, -1.5, b - .1, c + .1, -.3, d + .1); box('cedar', a - .06, -.3, b - .06, c + .06, 9.7, d + .06); for (const t of [1 / 3, 2 / 3]) { for (const x of [a - .065, c + .055]) box('slatB', x, -.3, b + (d - b) * t - .015, x + .01, 9.7, b + (d - b) * t + .015); for (const z of [b - .065, d + .055]) box('slatB', a + (c - a) * t - .015, -.3, z, a + (c - a) * t + .015, 9.7, z + .01); } blocks.push([a, b, c, d, -1.5, H]); }
  // beams round the car porch and sit-out
  box('wallOut', 0, 9.7, -5.77, 48, H, -5); box('wallOut', 47.2, 9.7, -5, 48, H, 35); box('wallOut', 0, 9.7, -5, .75, H, 0); box('wallOut', 41.75, 9.7, 34.2, 47.2, H, 35); box('wallOut', 35.25, 9.7, 16.5, 47.2, H, 17.25);

  // skirting
  const sk = (ax, a, b, f, d) => box2('skirt', ax, a, b, d > 0 ? f : f - .05, d > 0 ? f + .05 : f, 0, .33);
  sk('x', 12.5, 34.5, 17.25, 1); sk('z', 20.9, 34.2, 34.5, -1); sk('x', 12.5, 30, 34.2, -1); sk('z', 17.25, 34.2, 12.5, 1); sk('x', 18.1, 30, 35, 1); sk('z', 35, 48.5, 38.1, -1); sk('z', 22.27, 39.25, .78, 1); sk('z', 22.27, 39.25, 11.75, -1); sk('x', .75, 8.3, 39.25, -1); sk('z', 56.2, 67, 11.75, -1); sk('z', 58.75, 69.75, 12.53, 1); sk('x', 12.5, 20, 58.75, 1); sk('z', 58.75, 62, 23.5, -1); sk('z', 64.5, 69.75, 23.5, -1); sk('x', 12.5, 24, 69.75, -1); sk('x', 12.5, 20, 58, -1); sk('z', 52.75, 58, 23.5, -1); sk('x', 23.5, 25.8, 52, -1); sk('x', 28.8, 31, 52, -1); sk('z', 53, 69, 31, 1);

  // sun shades over the ground floor windows on the west and south sides
  for (const [a, b, c, d, y] of [[-1.5, 22.2, 0, 27, 8.35], [-1.3, 27, 0, 35.6, 10.4], [-1.5, 45.8, 0, 50.6, 8.35], [-1.5, 52.7, 0, 57.4, 8.35], [14.8, 70.5, 21.6, 72, 8.35], [24.8, 70.5, 29.2, 72, 8.35], [1.1, 70.5, 11.4, 71.8, 10.4]]) { box('wallOut', a, y, b, c, y + .22, d); box('accent', a - .03, y + .22, b - .03, c + .03, y + .3, d + .03); }
  // windows
  win('z', 8.55, 11.55, 0, .75, 5, 8); win('z', 22.6, 26.6, 0, .75, 1, 8); win('z', 27.4, 35.2, 0, .75, 8.8, 10.3, 4); win('z', 46.2, 50.2, 0, .75, 5, 8); win('z', 53.1, 57, 0, .75, 1, 8); win('x', 1.5, 11, 69.75, 70.5, 8.8, 10.3, 5);
  win('x', 6.65, 9.7, 0, .75, 5, 8); win('x', 13.4, 17.45, 16.5, 17.25, 1, 8); win('x', 23.5, 29.5, 16.5, 17.25, 1, 8, 3); win('z', 25.7, 33.7, 34.5, 35.25, 1, 8, 4, 'cedar');
  win('z', 35.6, 41.6, 38.1, 38.85, 1.5, 8, 3); win('z', 54.4, 58.3, 41, 41.75, 3.6, 7, 2, 'white'); win('x', 15.2, 21.2, 69.75, 70.5, 1, 8, 3); win('x', 25.2, 28.8, 69.75, 70.5, 5, 8); win('x', 32, 34.2, 69.75, 70.5, 3.6, 7, 1, 'white'); win('x', 37.2, 39.4, 69.75, 70.5, 3.6, 7, 1, 'white');
  // doors
  door('z', 17.6, 20.9, 34.5, 35.25, 0, -1, 'cedar', 7.6); // main door
  for (let i = 0; i < 6; i++) { box('steel', 32.9, 1.5 + i * .85, 17.93, 33.2, 1.8 + i * .85, 17.99); box('steel', 32.3, 1.63 + i * .85, 17.93, 33.8, 1.67 + i * .85, 17.985); } rod('steel', [31.95, 2.4, 18.1], [31.95, 5, 18.1], .045, 10);
  box('cedar', 34.35, 7.6, 17.3, 35.42, 8.05, 21.2); box('brass', 35.42, 7.7, 17.6, 35.45, 7.95, 20.9);
  door('x', 8.3, 11.3, 39.25, 40, 1, -1, 'walnut'); door('x', 9.15, 11.65, 13.1, 13.85, 1, -1, 'walnut'); door('x', 4.1, 6.65, 52, 52.75, 1, -1, 'walnut'); door('z', 53.2, 56.2, 11.75, 12.5, 0, -1, 'walnut'); door('x', 20, 23, 58, 58.75, 1, 1, 'walnut'); door('z', 62, 64.5, 23.5, 24.25, 1, -1, 'walnut'); door('z', 1.05, 3.55, 4.87, 5.25, 0, 1, 'cedar');
  // pooja double door, back double door
  for (const [a, b, w0, w1, m, h] of [[35.5, 38.75, 17.75, 18.1, 'walnut', 7.3], [48.5, 51.8, 38.1, 38.85, 'cedar', 7]]) { const f = .18; box(m, w0 - .06, 0, a, w1 + .06, h, a + f); box(m, w0 - .06, 0, b - f, w1 + .06, h, b); box(m, w0 - .06, h - f, a, w1 + .06, h, b); const L = (b - a) / 2 - f, s = w0 < 20 ? [w1 + .06, w1 + .06 + L] : [w0 - .06 - L, w0 - .06]; for (const z of [a + f, b - f - .12]) { if (w0 < 20) { box('glassF', s[0], .04, z + .03, s[1], h - .2, z + .09); for (const [p, q, y0, y1] of [[s[0], s[0] + .14, .04, h - .2], [s[1] - .14, s[1], .04, h - .2], [s[0], s[1], .04, .5], [s[0], s[1], 3, 3.5], [s[0], s[1], h - .4, h - .2]]) box(m, p, y0, z, q, y1, z + .12); } else box(m, s[0], .04, z, s[1], h - .2, z + .12); if (w0 > 20) for (let y = 1; y < h - 1; y += 1.1) ball('brass', (s[0] + s[1]) / 2, y, z + (z < (a + b) / 2 ? .14 : 0), .07); } }
  // mango-leaf thoranam over the main door
  for (let i = 0; i < 13; i++) { const z = 17.7 + i * .26; leafy('leaf', 35.5, 7.62, z, .75, .26, 0, -1.45, .1); ball('flower', 35.52, 7.62, z + .13, .08, 1, 6); }

  // roof slab with the open-to-sky opening above the stair garden
  roof = 1;
  const slab = (a, b, c, d) => ceilP('ceil', a, b, c, d, H);
  const wells = [[12.75, 22.6, 14, 33.6], [4.4, 17.1, 8.2, 18.7], [3.4, 24, 9.2, 25.3]];
  const around = (a, b, c, d, hs, fn) => { const h = hs[0]; if (!h) return fn(a, b, c, d); const rest = hs.slice(1), [p, q, u, v] = h; if (p >= c || u <= a || q >= d || v <= b) return around(a, b, c, d, rest, fn); for (const [e, f, g, i] of [[a, b, c, q], [a, v, c, d], [a, q, p, v], [u, q, c, v]]) if (g > e && i > f) around(e, f, g, i, rest, fn); };
  around(0, -5.77, 48, 35, wells, slab);
  for (const [a, b, c, d] of wells) { const w = .3; for (const [e, f, g, i] of [[a - w, b - w, a, d + w], [c, b - w, c + w, d + w], [a, b - w, c, b], [a, d, c, d + w]]) { box('wall', e, H + .001, f, g, 12.3, i); } box('glass', a - .1, 12.3, b - .1, c + .1, 12.36, d + .1); blocks.push([a - w, b - w, c + w, d + w, 11.5, 13]); const ax = d - b > c - a ? 'z' : 'x', p = ax === 'z' ? b : a, L = ax === 'z' ? d - b : c - a, n = Math.round(L / 1.9); for (let i = 0; i <= n; i++) ax === 'z' ? box('cedar', a - .15, 12.3, p + L * i / n - .06, c + .15, 12.42, p + L * i / n + .06) : box('cedar', p + L * i / n - .06, 12.3, b - .15, p + L * i / n + .06, 12.42, d + .15); }
  slab(0, 35, 7.16, 70.5); slab(7.16, 35, 41.75, 40); slab(19.15, 40, 41.75, 52); slab(7.16, 52, 41.75, 70.5); slab(16.15, 40, 19.15, 43.5);
  around(0, -5.77, 48, 34.25, wells, (a, b, c, d) => flat('terr', a, b, c, d, 11.5)); flat('terr', 31, 34.25, 41.75, 70.5, 11.5); flat('sitTile', 0, 34.25, 31, 39.25, 11.5);
  const edge = (x0, z0, x1, z1, h = 14.3) => { box('wallOut', x0, 11, z0, x1, h, z1); box('white', x0 - .12, h, z0 - .12, x1 + .12, h + .2, z1 + .12); };
  for (const [a, b, c, d] of [[0, -5.77, 48, -5.37], [47.6, -5.77, 48, 35], [41.75, 34.6, 48, 35], [41.35, 35, 41.75, 70.5], [31, 70.1, 41.75, 70.5], [0, -5.77, .4, 39.25]]) blocks.push([a, b, c, d, 11.5, 14.6]);
  edge(0, -5.77, 32, -5.37); edge(41.35, 35, 41.75, 70.5, 11.9); edge(31, 70.1, 41.35, 70.5); edge(0, -5.37, .4, 39.25); edge(32, -5.77, 48, -5.37, 11.9); edge(47.6, -5.37, 48, 35, 11.9); edge(41.75, 34.6, 47.6, 35, 11.9);
  // thin white roof edge standing out a foot, teak rail over the cars, glass rail with a teak top over the sit-out
  box('white', 48, 10.95, -6.2, 49, 11.45, 35.6); box('white', 0, 10.95, -6.2, 48, 11.45, -5.77); box('white', 41.75, 10.95, 35, 48, 11.45, 35.6); box('charc', 48, 10.72, -5.77, 48.6, 10.95, 35);
  const rails = (ax, a, b, w) => { const n = Math.round((b - a) / 5.5), y = 12.1; for (let i = 0; i <= n; i++) { const p = a + (b - a) * i / n; box2('cedar', ax, p - .11, p + .11, w - .11, w + .11, y, 14.5); } for (let k = 0; k < 5; k++) box2('cedar', ax, a, b, w - .05, w + .05, y + .2 + k * .42, y + .48 + k * .42); box2('cedar', ax, a - .11, b + .11, w - .15, w + .15, 14.4, 14.55); };
  const glassRail = (ax, a, b, w) => { const n = Math.round((b - a) / 4.4), y = 12.1, p = (b - a) / n; for (let i = 0; i < n; i++) { const q = a + i * p; box2('glass', ax, q + .04, q + p - .04, w - .03, w + .03, y + .05, 14.4); for (const e of [q + .5, q + p - .5]) box2('steel', ax, e - .05, e + .05, w - .07, w + .07, y, y + .45); } box2('cedar', ax, a, b, w - .13, w + .13, 14.4, 14.56); };
  rails('x', 32.2, 47.8, -5.57); rails('z', -5.5, 16.6, 47.8); glassRail('z', 16.9, 34.8, 47.8); glassRail('x', 41.9, 47.6, 34.8); glassRail('z', 35, 70.2, 41.55); edge(47.55, 16.55, 48.05, 16.95, 14.7);
  // slab edges seen from the stair and from outside
  box('wallOut', 0, 11, 39.25, .75, 11.5, 70.5); box('wallOut', .75, 11, 69.75, 31, 11.5, 70.5); box('accent', -.08, 11.05, 39.25, 0, 11.45, 70.58); box('accent', 0, 11.05, 70.5, 41.8, 11.45, 70.58);
  box('wall', 7.06, H, 39.9, 16.15, 11.5, 40); box('wall', 7.06, H, 52, 19.15, 11.5, 52.1); box('wall', 7.06, H, 40, 7.16, 11.5, 52); box('wall', 19.15, H, 43.5, 19.25, 11.5, 52); box('wall', 16.15, H, 43.4, 19.15, 11.5, 43.5); box('wall', 16.15, H, 40, 16.25, 11.5, 43.4);
  roof = 0; floors.push([16.15, 40, 19.15, 43.5, 11.5]);

  // ================= STAIR + GARDEN =================
  const T = .55, step = (n, pts) => { const y = n * .5; poly('wall', pts, y - T, y - .1); poly('walnut', pts, y - .1, y); const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); if (pts.length === 4) floors.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), y, 1]); else floors.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), y, 1, pts]); };
  const nose = (x0, z0, x1, z1, y) => box('warm', x0, y - .17, z0, x1, y - .11, z1); // light line under each step
  const R = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  for (let i = 1; i <= 8; i++) { step(i, R(19.15 - i, 48.5, 20.15 - i, 52)); nose(20.15 - i, 48.8, 20.17 - i, 51.7, i * .5); }
  step(9, [[11.15, 48.5], [11.15, 52], [7.16, 52]]); step(10, [[11.15, 48.5], [7.16, 52], [7.16, 48.5]]);
  for (let i = 11; i <= 15; i++) { step(i, R(7.16, 48.5 - (i - 10), 11.15, 49.5 - (i - 10))); nose(7.5, 59.5 - i, 10.8, 59.52 - i, i * .5); }
  step(16, [[11.15, 43.5], [7.16, 43.5], [7.16, 40]]); step(17, [[11.15, 43.5], [7.16, 40], [11.15, 40]]);
  for (let i = 18; i <= 22; i++) { step(i, R(11.15 + i - 18, 40, 12.15 + i - 18, 43.5)); nose(i - 6.87, 40.3, i - 6.85, 43.2, i * .5); }
  // railing on the garden side: brass handrail, slim posts, glass
  const rail = (a, b) => { rod('walnut', [a[0], a[1] + 2.9, a[2]], [b[0], b[1] + 2.9, b[2]], .09, 10); const n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 1)); for (let i = 0; i <= n; i++) { const t = i / n, p = a.map((v, k) => v + (b[k] - v) * t); rod('iron', [p[0], p[1], p[2]], [p[0], p[1] + 2.9, p[2]], .035); } };
  rail([19, .5, 52.08], [12.6, 3.7, 52.08]); rail([19, .5, 48.6], [11.2, 4.2, 48.6]); rail([11.05, 5.2, 48.4], [11.05, 7.7, 43.6]); rail([11.2, 9, 43.4], [16.1, 11.5, 43.4]); lvl = 2; rail([16.15, 11.5, 43.55], [19.1, 11.5, 43.55]); rail([19.1, 11.5, 43.55], [19.1, 11.5, 52.08]); rail([19.1, 11.5, 52.08], [12.6, 11.5, 52.08]); lvl = 0; blocks.push([16.1, 43.45, 19.2, 43.65, 11.5, 15], [19, 43.5, 19.2, 52.2, 11.5, 15], [12.5, 52, 19.2, 52.2, 11.5, 15]);
  // garden bed: fills the open space, goes under the lower steps and the turn, and a strip runs along the pooja glass
  const curb = (a, b, c, d) => box('white', a, 0, b, c, .55, d); curb(7.2, 44.6, 17.6, 44.85); curb(17.35, 44.85, 17.6, 48.35); curb(15.1, 48.1, 17.35, 48.35); curb(14.9, 48.1, 15.1, 51.95); flat('pebble', 7.2, 44.8, 17.4, 48.15, .4); flat('pebble', 7.2, 48.15, 14.95, 51.98, .4); blk(7.2, 44.6, 17.6, 48.35, 0, 2); blk(7.2, 48.35, 15.1, 52, 0, 2);
  curb(12.6, 41.05, 17.8, 41.25); curb(12.6, 40, 12.8, 41.05); curb(17.6, 40, 17.8, 41.05); flat('soil', 12.8, 40, 17.6, 41.05, .42); blk(12.6, 40, 17.8, 41.25, 0, 2);
  for (let i = 0; i < 150; i++) ball(i % 4 ? 'pebble' : 'potW', rnd(7.5, 17.2), .42, rnd(45, 48), rnd(.08, .17), .6, 6);
  plant('palm', 12.6, .4, 46.9, 1.6); plant('palm', 15.4, .4, 47.2, 1.15); plant('broad', 14, .4, 45.8, .95); plant('broad', 16.7, .4, 46.9, .8); plant('snake', 16.9, .4, 45.4, .75); plant('flower', 13, .4, 45.4, .6); plant('flower', 15.2, .4, 45.4, .5);
  plant('broad', 9.7, .4, 49.8, .95); plant('palm', 10.6, .4, 47.6, .85); plant('snake', 8.5, .4, 46.3, .9); plant('bush', 10.6, .4, 45.6, .7); plant('broad', 10.6, .4, 50.6, .9); plant('bush', 8.6, .4, 45.4, .6); plant('snake', 11.3, .4, 48.6, .85); plant('bush', 12.4, .4, 49.3, .75); plant('bush', 13.6, .4, 50.4, .55); plant('flower', 14.2, .4, 48.9, .45); plant('snake', 12.6, .4, 51.2, .6);
  for (let i = 0; i < 6; i++) plant(['snake', 'broad', 'flower', 'snake', 'bush', 'broad'][i], 13.15 + i * .82, .42, 40.5, [1, .72, .62, .95, .7, .68][i]); // seen through the pooja glass
  lathe('brass', 11.4, .42, 46.4, [[0, 0], [.4, 0], [.95, .42], [1.02, .42], [.98, .5], [.88, .46], [0, .3]], 32); { const g = new THREE.CircleGeometry(.86, 28); g.rotateX(-PI / 2); g.translate(11.4, .82, 46.4); add('glassDark', g); } for (let i = 0; i < 13; i++) ball(i % 3 ? 'flower' : 'flowerR', 11.4 + Math.cos(i * 2.4) * .2 * Math.sqrt(i), .86, 46.4 + Math.sin(i * 2.4) * .2 * Math.sqrt(i), .11, .7, 7); // urli bowl
  const deepam = (x, z) => { lathe('stoneP', x, .4, z, [[0, 0], [.42, 0], [.42, .22], [.24, .34], [.16, .5], [.16, 1.5], [.26, 1.62], [.34, 1.8], [.3, 1.8], [0, 1.72]], 18); ball('flame', x, 2.28, z, .09, 1.7, 8); lights.push([x, 2.9, z, 2]); }; deepam(10.1, 44.98 + .55); deepam(16.2, 48.6 - .75);
  for (const [x, z] of [[12, 48.2], [16.2, 46.2], [8.2, 48.2], [14.2, 47.9]]) { cyl('black', x, .4, z, .75, .13, .16, 10); cyl('warm', x, .75, z, .77, .13, .13, 10); lights.push([x, 1.6, z, 3.5]); } for (const x of [13.8, 16.4]) { cyl('black', x, .42, 40.88, .62, .09, .11, 10); cyl('warm', x, .62, 40.88, .64, .09, .09, 10); lights.push([x, 1.5, 40.8, 2.2]); }
  const trail = (x, y, z, L, dir) => { const q = Math.ceil(L / .2); for (let k = 0; k < q; k++) { const x2 = x + rnd(-.05, .05), y2 = y - .2, z2 = z + rnd(-.05, .05); rod('leaf3', [x, y, z], [x2, y2, z2], .014, 3); leafy(k % 3 ? 'leaf' : 'leaf2', x2, y2, z2, rnd(.24, .4), .2, dir + (k % 2 ? 1 : -1) * rnd(.4, 1.3), -.1, 1); x = x2; y = y2; z = z2; } };
  roof = 1; for (let i = 0; i < 13; i++) { const z = 44 + i * .62; trail(19.08, 11.55, z, rnd(1, 2.9), PI); leafy('leaf', 19.05, 11.5, z, .45, .22, PI, .7, .9); } for (let i = 0; i < 5; i++) trail(16.4 + i * .55, 11.45, 43.58, rnd(.8, 1.9), PI / 2);
  for (const [x, z, y] of [[13.4, 46.2, 15.2], [12.2, 47.2, 17], [14.8, 47, 16.2], [13.9, 45, 18]]) { rod('black', [x, y, z], [x, 22, z], .02, 5); cyl('brass', x, y - .02, z, y + .22, .1, .06, 12); ball('warm', x, y - .3, z, .32, 1, 14); lights.push([x, y - .8, z, 7]); } roof = 0;
  // carved sandwich glass between the pooja room and the plants: two clear sheets with the carving in the middle
  for (const [a, b, c, d] of [[12.75, 12.93, .75, 8.75], [17.32, 17.5, .75, 8.75], [12.93, 17.32, .75, .93], [12.93, 17.32, 8.57, 8.75]]) box('walnut', a, c, 39.19, b, d, 40.05); for (const z of [39.5, 39.74]) box('glass', 12.93, .93, z, 17.32, 8.57, z + .03); at(15.125, 39.64, 0, () => pic('carve', 0, 4.75, 0, 4.39, 7.64)); box('warm', 12.95, 8.53, 39.55, 17.3, 8.57, 39.72);

  // ================= CAR PORCH, WASH, OUTER TOILET =================
  at(31, 0, PI / -2, () => { car('carA'); }, -1); at(31, 10.6, PI / -2, () => { car('carB'); }, -1);
  at(2.8, 6.6, PI, () => { rbox('white', -1.1, -1, .1, 1.1, 1.9, 2.1, .06); const g = new THREE.CylinderGeometry(.68, .68, .08, 28); g.rotateX(PI / 2); g.translate(0, .45, 2.12); add('steel', g); const k = new THREE.CylinderGeometry(.54, .54, .1, 28); k.rotateX(PI / 2); k.translate(0, .45, 2.13); add('glassDark', k); blk(-1.1, 0, 1.1, 2.1, -1, 2); });
  at(8.33, .78, 0, wc); at(7.6, 6.72, PI, () => vanity(1.8)); at(11.72, 2.6, -PI / 2, shower); flat('wetTile', 9.23, .78, 11.72, 6.72, .015); box('granite', 9.07, 0, .75, 9.33, .16, 6.75); box('glass', 9.17, .16, .78, 9.23, 6.8, 4); for (const [a, b, y0, y1] of [[.78, 4, 6.8, 6.92], [.78, 4, .16, .26], [.78, .88, .16, 6.9], [3.9, 4, .16, 6.9]]) box('iron', 9.15, y0, a, 9.25, y1, b); blocks.push([9.1, .78, 9.3, 4, 0, 7]);
  light(20, 1, 34); light(20, 11, 34); light(38, 1, 34); light(38, 11, 34); light(6, -3, 14); light(8.5, 4, 14);

  // washing stone, inside the building line so the gap to the compound walls stays free
  box('cream', 1.1, -1, -4.5, 1.5, 1.35, -2.4); box('cream', 3.7, -1, -4.5, 4.1, 1.35, -2.4); tilt(2.6, 1.35, -3.45, .1, 0, 0, () => { rbox('washStone', -1.65, 0, -1.15, 1.65, .35, 1.15, .06); for (let i = -4; i < 5; i++) box('granite', -1.3, .345, i * .19 - .02, 1.3, .362, i * .19 + .02); });
  blk(.95, -4.6, 4.25, -2.3, -1, 2); box('cream', .7, -1, -4.62, 4.9, -.72, -4.5); box('cream', 4.8, -1, -4.5, 4.92, -.72, -.3); flat('bathFloor', .3, -4.5, 4.8, -.2, -.97);
  box('bathTile', 0, -1, -4.6, .3, 2.6, -1.9); box('accent', -.03, 2.6, -4.6, .33, 2.72, -1.87); blocks.push([0, -4.6, .3, -1.9, -1, 3]);
  rod('steel', [.42, -1, -2.6], [.42, 2.1, -2.6], .05); rod('steel', [.42, 2.05, -2.6], [.85, 2.05, -2.6], .05); rod('steel', [.85, 2.07, -2.6], [.85, 1.8, -2.6], .045); lathe('blueP', 4.3, -.97, -1.2, [[0, 0], [.42, 0], [.52, .95], [.56, .95], [.45, .03], [0, .06]]); cyl('steel', 2.6, -.97, -1.1, -.955, .18);

  // ================= SIT-OUT =================
  at(38.6, 29.6, PI / 2, () => { // wooden swing (oonjal)
    rbox('cedar', -3.2, 1.45, -.2, 3.2, 1.7, 2.1, .08); for (const x of [-3, 3]) { box('cedar', x - .12, 1.7, -.1, x + .12, 3.6, .1); box('cedar', x - .1, 2.5, 0, x + .1, 2.65, 1.9); box('cedar', x - .1, 1.7, 1.75, x + .1, 2.55, 1.95); for (const z of [0, 1.85]) { for (let y = 2.6; y < 10.9; y += .2) { const g = new THREE.TorusGeometry(.085, .022, 5, 8); if (Math.round(y * 5) % 2) g.rotateY(PI / 2); g.translate(x, y + .1, z); add('brass', g); } ball('brass', x, 2.65, z, .13); cyl('brass', x, 10.85, z, 11, .2); } }
    box('cedar', -3, 3.4, -.09, 3, 3.65, .09); box('cedar', -3, 2.1, -.07, 3, 2.25, .07); for (let x = -2.7; x < 2.8; x += .45) cyl('cedar', x, 2.2, 0, 3.45, .06, .06, 8); rbox('linen', -2.9, 1.7, .1, 2.9, 2, 2, .14); tilt(-2.2, 2, .35, -.25, 0, 0, () => rbox('taupe', -.6, 0, 0, .6, 1.1, .35, .17)); tilt(2.2, 2, .35, -.25, 0, 0, () => rbox('green', -.6, 0, 0, .6, 1.1, .35, .17)); blk(-3.2, -.2, 3.2, 2.1);
  });
  pot(36.3, 0, 22.2, .75, 1.5); plant('broad', 36.3, 1.3, 22.2, 1); pot(42.3, 0, 33.4, .7, 1.4); plant('broad', 42.3, 1.2, 33.4, .8); pot(42.4, 0, 17.9, .6, 1.2, 'potW'); plant('snake', 42.4, 1, 17.9, .9); blk(35.6, 21.5, 37, 22.9); blk(41.6, 32.7, 43, 34.1);
  light(39.4, 21, 28); light(41.6, 29.5, 28); light(45.6, 25.8, 16); light(40.3, 43, 14);

  // ================= HALL: 3+3+3 sofas, teapoy, TV =================
  at(20.3, 19.6, 0, () => sofa(3)); at(13, 27.2, PI / 2, () => sofa(3)); at(28.2, 27.2, -PI / 2, () => sofa(3));
  flat('rugH', 15.4, 22, 25.8, 31, .02);
  at(20.5, 27.1, 0, () => { cyl('walnut', 0, 1.15, 0, 1.36, 2.05, 2.05, 40); cyl('walnut', 0, .04, 0, 1.15, 1.25, 1.25, 36); books(-1.3, 1.36, -.6, 2, 0); lathe('brass', .45, 1.36, .25, [[0, 0], [.35, 0], [.6, .24], [.56, .27], [.3, .07], [0, .07]], 28); for (let i = 0; i < 9; i++) ball(i % 3 ? 'flower' : 'flowerR', .45 + Math.cos(i * 2.4) * .11 * Math.sqrt(i), 1.56, .25 + Math.sin(i * 2.4) * .11 * Math.sqrt(i), .11, .7, 7); blk(-1.9, -1.9, 1.9, 1.9); });
  at(21.3, 34.2, PI, () => { // TV wall: one soft sage wall, one floating walnut console, a warm light line. Nothing else
    box('wallSage', -8.6, 0, 0, 8.7, H, .04); box('walnut', -5.25, .95, .04, 5.25, 1.95, 1.35); for (let i = 0; i < 4; i++) box('walnut', -5.22 + i * 2.62, .99, 1.35, -2.64 + i * 2.62, 1.88, 1.39); box('warm', -5.1, .9, .2, 5.1, .95, .3);
    box('black', -2.8, 2.35, .04, 2.8, 5.55, .16); pic('tv', 0, 3.95, .165, 5.5, 3.1); vase('ceramic', -4.1, 1.95, .7, .95); sprig(-4.1, 2.9, .7, .9, 13); lampBrass(4.2, 1.95, .7, .62); blk(-5.25, 0, 5.25, 1.45); });
  lights.push([18.4, 9.6, 32.4, 2.6], [24.2, 9.6, 32.4, 2.6]);
  curtain('x', 13.7, 17.15, 17.25, 1, .3, 8.6); curtain('x', 23.8, 29.2, 17.25, 1, .3, 8.6); curtain('z', 26, 33.4, 34.5, -1, .3, 8.6); pot(14.6, 0, 19, .7, 1.4, 'potW'); plant('snake', 14.6, 1.2, 19, .85); blk(13.9, 18.3, 15.3, 19.7); pot(13.6, 0, 33, .6, 1.2); plant('snake', 13.6, 1, 33, .9);
  { // west wall: flowing relief on the left, wood, black gloss and brass lines on the right
    const z0 = 22.35, z1 = 34.2, y0 = .5, W = z1 - z0, T = H - y0, nu = 150, nv = 110, g = new THREE.PlaneGeometry(W, T, nu, nv), P = g.attributes.position, N = g.attributes.normal, e = .004, k = .26;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) / W + .5, v = P.getY(i) / T + .5, h = wave(u, v), nx = -(wave(u + e, v) - wave(u - e, v)) * k / (2 * e * W), ny = -(wave(u, v + e) - wave(u, v - e)) * k / (2 * e * T), l = Math.hypot(nx, ny, 1); P.setZ(i, h * k); N.setXYZ(i, nx / l, ny / l, 1 / l); }
    g.rotateY(PI / 2); g.translate(12.54, y0 + T / 2, (z0 + z1) / 2); add('wave', g);
    box('skirt', 12.5, 0, z0, 12.86, .5, z1);
    box('walnut', 12.5, .5, 22.2, 12.86, H, 22.35); // plain wall beside the relief, with one Kerala mural
    at(12.52, 19.75, PI / 2, () => { frame(2.9, 4.35, 3, 'mural'); box('brass', -.8, 7.75, 0, .8, 7.83, .45); box('warm', -.75, 7.72, .3, .75, 7.75, .43); }); lights.push([13.4, 7.4, 19.75, 2]);
    lights.push([14.6, 10.2, 25.4, 7], [14.6, 10.2, 31, 7]);
  }
  // tray ceiling with a warm strip
  roof = 1;
  for (const [a, b, c, d] of [[14, 18.7, 33, 19.9], [14, 31.6, 33, 32.8], [14, 19.9, 15.2, 31.6], [31.8, 19.9, 33, 31.6]]) box('ceil', a, 10.55, b, c, 10.75, d); for (const [a, b, c, d] of [[15.1, 19.8, 31.9, 19.95], [15.1, 31.55, 31.9, 31.7], [15.05, 19.8, 15.2, 31.7], [31.8, 19.8, 31.95, 31.7]]) box('glow', a, 10.78, b, c, 10.84, d);
  for (const [x, z] of [[18, 23], [24, 23], [29.5, 23], [18, 29], [24, 29], [29.5, 29]]) light(x, z, 26); light(33.2, 26, 14);
  at(23.5, 25.8, 0, () => { cyl('brass', 0, 9.6, 0, 11, .05); cyl('brass', 0, 9.5, 0, 9.75, .3); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; tilt(0, 9.55, 0, 0, a, .06, () => box('walnut', .3, -.03, -.25, 2.3, .02, .25)); } });

  roof = 0;
  // ================= DINING: 10 seats =================
  at(28.4, 43.6, PI / 2, () => { flat('rugB', -4.1, -6.7, 4.1, 6.7, .02);
    box('honey', -1.85, 2.24, -4.4, 1.85, 2.5, 4.4); flat('slab', -1.85, -4.4, 1.85, 4.4, 2.504); for (const z of [-3.1, 3.1]) { for (const x of [-1.35, 1.35]) box('black', x - .16, .03, z - .2, x + .16, 2.24, z + .2); box('black', -1.35, .03, z - .2, 1.35, .25, z + .2); }
    box('black', -.55, 2.505, -.75, .55, 2.57, .75); vase('pot', 0, 2.57, -.25, .8); vase('black', 0, 2.57, -.25, .82); sprig(0, 3.4, -.25, .95, 22); vase('stoneP', .15, 2.57, .45, .42); vase('bronze', -.25, 2.57, .5, .34);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at(s * 2.75, -3.05 + i * 2.03, -s * PI / 2, chair); at(0, -5.75, 0, chair); at(0, 5.75, PI, chair); blk(-2.7, -5.6, 2.7, 5.6);
    box('black', -.17, 6.75, -3.3, .17, 7.05, 3.3); box('warm', -.12, 6.735, -3.2, .12, 6.75, 3.2); for (const z of [-2.8, 0, 2.8]) rod('black', [0, 7.05, z], [0, 11, z], .014, 4); });
  lights.push([26, 6.6, 43.6, 6], [30.8, 6.6, 43.6, 6]);
  curtain('z', 35.9, 41.3, 38.1, -1, .3, 8.6); at(24.5, 35.02, 0, () => frame(3.6, 2.4, 4.2, 'mural2')); at(38.08, 45.1, -PI / 2, washUnit); lights.push([36.6, 8.4, 45.1, 9]);
  for (const [x, z] of [[21.5, 38], [33.5, 38], [21.5, 45.5], [33.5, 47], [27.3, 41], [27.3, 47.5]]) light(x, z, 24); light(18.5, 55.4, 20); light(14.5, 41.7, 9, 8.2, 0);

  // ================= POOJA =================
  at(12.52, 37.12, PI / 2, () => { // sunburst wall, lit round panel, Pillaiyar on a stone top, drawers below
    pic('sunburst', 0, 4.5, .02, 4.24, 9); box('ivory', -2.1, 0, .03, 2.1, 1.8, 1.85); for (const [x0, x1] of [[-2.07, -.02], [.02, 2.07]]) box('ivory', x0, .72, 1.85, x1, 1.68, 1.9); box('stoneP', -2.12, 1.8, .03, 2.12, 2.25, 2.02);
    const disc = (m, R, z) => { const g = new THREE.CircleGeometry(R, 56); g.translate(0, 4.95, z); add(m, g); }; disc('warm', 1.2, .06); disc('balaji', 1.12, .16);
    for (const [x0, y0, x1, y1] of [[-1, 6.72, 1, 6.82], [-1, 7.27, 1, 7.37], [-1, 6.72, -.9, 7.37], [.9, 6.72, 1, 7.37]]) box('teak', x0, y0, .02, x1, y1, .16); box('glow', -.9, 6.82, .03, .9, 7.27, .06);
    tilt(0, 2.25, 1, 0, 0, 0, () => ganesha(.98)); lampBrass(-1.55, 2.25, 1.05, 1.05); lampBrass(1.55, 2.25, 1.05, 1.05); for (let i = 0; i < 13; i++) ball(i % 3 ? 'flower' : 'flowerR', (i / 12 - .5) * 1.9, 2.31, 1.72 + Math.cos((i / 12 - .5) * 3) * .1, .075, .8, 6);
    for (const x of [-1.6, 1.6]) { rod('brass', [x, 6.35, 1.3], [x, 8.9, 1.3], .014, 5); lathe('brass', x, 5.85, 1.3, [[.27, 0], [.24, .06], [.17, .2], [.15, .4], [.06, .52], [0, .54]], 18); ball('brass', x, 5.83, 1.3, .06, 1, 8); }
    box('teak', 2.05, 0, 0, 2.1, 9, 5.2); // wood side on the right; the carved glass wall is on the left
    roof = 1; box('walnut', -2.12, 9.08, 0, 2.12, 9.14, 5.22); for (let i = 0; i < 22; i++) box('teak', -2.12, 8.96, .04 + i * .237, 2.12, 9.08, .2 + i * .237); roof = 0;
    cyl('brass', 0, 8.6, 2.9, 8.96, .09); lathe('glassF', 0, 7.85, 2.9, [[0, 0], [.3, .05], [.55, .25], [.66, .55], [.6, .8]], 30); for (let i = 0; i < 26; i++) { const t = i / 26 * PI * 2; rod('white', [Math.cos(t) * .32, 7.9, 2.9 + Math.sin(t) * .32], [Math.cos(t) * .67, 8.4, 2.9 + Math.sin(t) * .67], .02, 4); } ball('warm', 0, 8.52, 2.9, .3, .5, 12); blk(-2.05, 0, 2.05, 2.1); });
  lights.push([15.2, 7.6, 37.1, 9], [13.2, 6.2, 37.1, 1.5]);

  // ================= LIFT =================
  const liftUnit = () => {
    light(27.2, 55.2, 16);
    box('walnut', 24.7, 0, 57.4, 29.8, 7.5, 57.5); rod('brass', [25.2, 3, 57.2], [29.3, 3, 57.2], .06, 8);
    box('steel', 25.8, 0, 52.05, 26, 7, 52.7); box('steel', 28.6, 0, 52.05, 28.8, 7, 52.7); box('steel', 25.8, 6.8, 52.05, 28.8, 7, 52.7); box('steel', 26, 0, 52.35, 27.28, 6.8, 52.45); box('steel', 27.32, 0, 52.35, 28.6, 6.8, 52.45); box('black', 29.15, 3.6, 51.95, 29.5, 4.5, 52); cyl('glow', 29.32, 4.05, 51.94, 4.15, .06); box('granite', 25.5, 7, 51.95, 29.1, 7.4, 52);
  }; flat('tile', 24.25, 52.75, 30.25, 58, 0); liftUnit();

  // wet area: darker non-slip floor with a kerb and a framed glass screen; a..b is the glass, the rest of the line is the way in
  const wetArea = (x0, z0, x1, z1, ax, at0, a, b) => { flat('wetTile', x0 + .03, z0 + .03, x1 - .03, z1 - .03, .015); ax === 'z' ? box('granite', at0 - .13, 0, z0, at0 + .13, .16, z1) : box('granite', x0, 0, at0 - .13, x1, .16, at0 + .13);
    box2('glass', ax, a, b, at0 - .03, at0 + .03, .16, 6.8); for (const [p, q, y0, y1] of [[a, b, 6.8, 6.92], [a, b, .16, .26], [a, a + .1, .16, 6.9], [b - .1, b, .16, 6.9]]) box2('iron', ax, p, q, at0 - .05, at0 + .05, y0, y1); ax === 'z' ? blocks.push([at0 - .1, a, at0 + .1, b, 0, 7]) : blocks.push([a, at0 - .1, b, at0 + .1, 0, 7]); };

  // ================= BEDROOM 3 (north-west, 11 x 17), dressing, washroom =================
  at(.8, 31.25, PI / 2, () => { box('ash', -4.6, 0, -.02, 4.5, 4.6, .06); for (let i = 1; i < 9; i++) box('bronze', -4.6 + i * 1.011, 0, .06, -4.58 + i * 1.011, 4.6, .075); box('warm', -4.6, 4.6, -.02, 4.5, 4.65, .05); at(0, .06, 0, () => bedSoft(6, 6.6)); }); at(.8, 37.63, PI / 2, () => { pairDoors('bureau', -1.42, 1.42, 1.84); // steel bureau, south-west corner, faces east
    rbox('beero', -1.55, .3, 0, 1.55, 6.6, 1.65, .05); box('iron', -1.5, 0, .1, 1.5, .3, 1.55); box('iron', -.015, .4, 1.64, .015, 6.5, 1.665); for (const x of [-1.42, .1]) for (const [a, b] of [[.5, 3.1], [3.3, 6.4]]) rbox('beero', x, a, 1.6, x + 1.32, b, 1.7, .04); box('steel', .16, 3.3, 1.7, .32, 3.9, 1.76); rod('steel', [.24, 3.25, 1.86], [.24, 3.95, 1.86], .035); cyl('steel', .24, 2.95, 1.72, 3.05, .06); blk(-1.55, 0, 1.55, 1.8); });
  at(11.72, 30.9, -PI / 2, () => { box('ash', -2.4, 1.3, 0, 2.4, 2, 1.2); for (const x of [-2.36, .02]) box('ivory', x, 1.34, 1.2, x + 2.34, 1.96, 1.24); box('black', -1.9, 2.9, 0, 1.9, 5, .1); pic('tv', 0, 3.95, .11, 3.7, 2); blk(-2.4, 0, 2.4, 1.2); });
  curtain('z', 22.7, 26.5, .8, 1, .3, 8.6); lathe('taupe', 2.5, 0, 24.3, [[0, 0], [.72, 0], [.8, .12], [.8, 1.3], [.68, 1.45], [0, 1.5]], 30); for (let i = 0; i < 26; i++) { const t = i / 26 * PI * 2; rod('taupe', [2.5 + Math.cos(t) * .8, .06, 24.3 + Math.sin(t) * .8], [2.5 + Math.cos(t) * .8, 1.32, 24.3 + Math.sin(t) * .8], .055, 5); } blk(1.7, 23.5, 3.3, 25.1); light(4, 26.5, 17); light(8.7, 26.5, 17); light(4, 35, 17); light(8.7, 35, 17); flat('rugB', 1.6, 25.6, 9.4, 36, .02);
  at(4.8, 13.85, 0, () => wardrobe4(8)); at(4.8, 21.9, PI, () => wardrobe4(8, H, -1.65));
  at(.76, 17.88, PI / 2, dressUnit); lights.push([2.7, 7, 17.9, 5]);
  light(10, 17.9, 24);
  wetArea(.75, 7.1, 4.75, 13.1, 'z', 4.75, 7.13, 10.7); at(.78, 8.2, PI / 2, shower); at(6.4, 7.13, 0, wc); at(9.8, 7.13, 0, () => vanity(2.8)); light(3, 10, 14); light(8.5, 10, 16);

  // ================= MASTER BEDROOM (south-west, 11 x 17) and washroom 6 x 12: the same on both floors =================
  const masterRoom = (cover, coat) => { face(coat, .75, .78, 52.75, 69.7, [[53.1, 57, 1, 8]]);
    at(.79, 61.6, PI / 2, () => bed(6, 6.6, cover)); at(6.25, 69.75, PI, () => slider(11, 8.4, 2.1, 3, 'walnut', 'kIvory', 1)); at(11.72, 61.6, -PI / 2, () => { box('walnut', -2.8, 1.2, 0, 2.8, 1.9, 1.15); box('warm', -2.7, 1.16, .1, 2.7, 1.2, .18); box('black', -1.9, 2.9, 0, 1.9, 5, .1); pic('tv', 0, 3.95, .11, 3.7, 2); vase('ceramic', 2.2, 1.9, .55, .7); sprig(2.2, 2.6, .55, .5, 8); blk(-2.8, 0, 2.8, 1.2); });
    curtain('z', 53.45, 56.6, .8, 1, .3, 8.6); at(6.6, 61.6, 0, () => flat('rugB', -4.2, -4.4, 2.4, 4.4, .02)); cove(1.35, 53.35, 11.15, 67.3); light(4, 56.5, 17); light(8.7, 56.5, 17); light(4, 64.5, 17); light(8.7, 64.5, 17); lights.push([1.9, 3.6, 57.4, 2], [1.9, 3.6, 65.6, 2]); };
  const masterBath = () => { wetArea(.75, 40, 6.77, 44, 'x', 44, .78, 4.2); at(3.6, 40.03, 0, shower); at(.78, 45.8, PI / 2, wc); at(.78, 49.7, PI / 2, () => vanity(3)); light(3.8, 42, 13); light(3.8, 48.5, 18); };
  masterRoom('olive', 'wallSage'); masterBath();

  // ================= SMALL BEDROOM 11 x 11, bathroom 11 x 6: the same on both floors =================
  const smallRoom = (cover, coat) => { box(coat, 12.5, 0, 58.75, 12.53, H, 69.75); at(12.54, 65, PI / 2, () => bed(5.2, 6.4, cover)); at(23.5, 67.2, -PI / 2, () => slider(5, 8.4, 2.1, 2, 'walnut', 'kIvory', 0));
    at(16.6, 58.78, 0, () => { box('walnut', -2.1, 2.35, 0, 2.1, 2.5, 1.55); box('kIvory', -2.1, 1.85, 0, -.6, 2.35, 1.5); box('walnut', -2.1, 5.2, 0, 2.1, 5.32, .8); books(-1.8, 5.32, .15, 6, 1); vase('ceramic', 1.4, 5.32, .4, .5); lathe('brass', 1.6, 2.5, .5, [[0, 0], [.24, 0], [.24, .05], [.04, .1], [.04, .8]]); lathe('linen', 1.6, 3.25, .5, [[.34, 0], [.2, .5]]); blk(-2.1, 0, 2.1, 1.55); at(.5, 2.7, PI, () => { rbox('oat', -.7, 1.35, .1, .7, 1.6, 1.5, .1); rbox('walnut', -.7, 1.6, 0, .7, 2.6, .12, .05); for (const x of [-.6, .6]) for (const z of [.1, 1.4]) cyl('walnut', x, 0, z, 1.4, .05, .05, 8); }); });
    curtain('x', 15.7, 20.7, 69.75, -1, .3, 8.6); cove(13.05, 59.3, 22.95, 69.2); at(18, 65, 0, () => flat('rugB', -3, -3.6, 2.6, 3.4, .02)); light(16, 62, 16); light(20.5, 62, 16); light(18.3, 67, 16); };
  const smallBath = () => { at(30.22, 61, -PI / 2, wc); at(30.22, 63.95, -PI / 2, () => vanity(2.8)); at(26, 58.78, 0, () => { pairDoors('bathroom cupboard', -1.56, 1.56, 1.06); box('walnut', -1.6, .3, 0, 1.6, 7, 1); for (let i = 0; i < 2; i++) box('cream', -1.56 + i * 1.6, .35, 1, -.04 + i * 1.6, 6.95, 1.04); blk(-1.6, 0, 1.6, 1.1); }); wetArea(24.25, 65.75, 30.25, 69.75, 'x', 65.75, 27, 30.22); at(24.28, 68, PI / 2, shower); light(27.2, 62, 16); light(27.2, 67.6, 13); };
  smallRoom('terra', 'wallClay'); smallBath(); cove(1.35, 22.9, 11.15, 38.65); cove(19, 35.7, 37.4, 51.3);

  // ================= FIRST FLOOR: stair hall, two bedrooms with washrooms over the ground floor ones, open terrace =================
  storey(11.5, () => {
    // floors: same marble as below, a hair above the slab
    const y = .015; for (const [a, b, c, d] of [[19.15, 39.25, 30.25, 52], [16.15, 40, 19.15, 43.5], [12.5, 52, 23.5, 58], [.75, 52.75, 12.5, 69.75], [12.5, 58, 24.25, 69.75], [24.25, 52, 30.25, 58], [23.5, 52, 24.25, 58]]) flat('tile', a, b, c, d, y); flat('bathFloor', .75, 40, 6.77, 52.75, y); flat('bathFloor', 24.25, 58.75, 30.25, 69.75, y);
    floors.push([.4, -5.37, 47.6, 34.6, 0], [.4, 34.6, 41.35, 39.25, 0], [31, 39.25, 41.35, 70.1, 0], [.75, 40, 6.77, 52.75, 0], [.75, 52.75, 12.5, 69.75, 0], [12.5, 52, 30.25, 69.75, 0], [19.15, 39.25, 30.25, 52, 0]);
    // walls
    wall('z', 39.25, 70.5, 0, .75, [[46.2, 50.2, 5, 8], [53.1, 57, 1, 8]]); wall('x', .75, 30.25, 69.75, 70.5, [[1.5, 11, 8.8, 10.3], [15.2, 21.2, 1, 8], [25.2, 28.8, 5, 8]]); wall('x', .75, 30.25, 39.25, 40, [[8.6, 12.6, 4, 7.5], [24.3, 27.6, 0, 7]]); wall('z', 39.25, 70.5, 30.25, 31, [[42.6, 47.6, 2.75, 7.55]]);
    wall('z', 40, 52, 6.77, 7.16); wall('x', .75, 12.5, 52, 52.75, [[4.1, 6.65, 0, 7]]); wall('z', 52.75, 69.75, 11.75, 12.5, [[53.2, 56.2, 0, 7]]); wall('x', 12.5, 30.25, 58, 58.75, [[20, 23, 0, 7]]); wall('z', 52, 69.75, 23.5, 24.25, [[62, 64.5, 0, 7]]); wall('x', 24.25, 30.25, 52, 52.75, [[25.8, 28.8, 0, 7]]);
    tileBath(.75, 40, 6.77, 52, { s: [[4.1, 6.65, 0, 7]], w: [[46.2, 50.2, 5, 8]] }); tileBath(24.25, 58.75, 30.25, 69.75, { w: [[62, 64.5, 0, 7]], s: [[25.2, 28.8, 5, 8]] });
    win('z', 46.2, 50.2, 0, .75, 5, 8); win('z', 53.1, 57, 0, .75, 1, 8); win('x', 1.5, 11, 69.75, 70.5, 8.8, 10.3, 5); win('x', 15.2, 21.2, 69.75, 70.5, 1, 8, 3); win('x', 25.2, 28.8, 69.75, 70.5, 5, 8); win('z', 42.6, 47.6, 30.25, 31, 2.75, 7.55, 3); win('x', 8.6, 12.6, 39.25, 40, 4, 7.5);
    door('x', 4.1, 6.65, 52, 52.75, 1, -1, 'walnut'); door('z', 53.2, 56.2, 11.75, 12.5, 0, -1, 'walnut'); door('x', 20, 23, 58, 58.75, 1, 1, 'walnut'); door('z', 62, 64.5, 23.5, 24.25, 1, -1, 'walnut');
    // double door to the terrace, standing open outside
    for (const [a, b, c, d] of [[24.3, 24.5, 0, 7], [27.4, 27.6, 0, 7], [24.3, 27.6, 6.8, 7]]) box('cedar', a, c, 39.19, b, d, 40.06); for (const x of [24.5, 27.26]) { box('glassF', x + .04, .6, 37.75, x + .1, 6.6, 39.1); for (const [z0, z1, y0, y1] of [[37.65, 37.85, .04, 6.76], [39, 39.18, .04, 6.76], [37.65, 39.18, .04, .8], [37.65, 39.18, 3.2, 3.4], [37.65, 39.18, 6.5, 6.76]]) box('cedar', x, y0, z0, x + .14, y1, z1); blk(x, 37.65, x + .14, 39.2, 0, 7); }
    // rooms, the same as below
    masterRoom('mist', 'wallMist'); masterBath(); smallRoom('olive', 'wallCelery'); smallBath(); liftUnit();
    // stair hall
    at(30.22, 46.2, -PI / 2, () => sofa(3)); flat('rugB', 21.4, 42.2, 27.2, 50.4, .03); at(24.2, 46.2, 0, () => { cyl('walnut', 0, 1.2, 0, 1.38, 1.45, 1.45, 36); cyl('walnut', 0, .04, 0, 1.2, .8, .8, 30); books(-.9, 1.38, -.5, 3, 0); vase('ceramic', .45, 1.38, .3, .55); sprig(.45, 1.95, .3, .5, 9); blk(-1.4, -1.4, 1.4, 1.4); });
    at(21.75, 40, 0, () => { flutes(4.6, 10.9); box('walnut', -1.7, 5, .1, 1.7, 7.2, .18); pic('art', 0, 6.1, .19, 3.2, 2); }); curtain('z', 42.6, 47.6, 30.25, -1, .3, 7.9);
    at(17.2, 58, PI, () => { box('walnut', -2.4, 2.3, 0, 2.4, 2.75, 1.2); for (const x of [-2.2, 2.08]) box('walnut', x, 0, .1, x + .12, 2.3, 1.1); rrect('brass', -1.42, 3.7, 1.42, 7.4, .7, .02); rrect('mirror', -1.36, 3.76, 1.36, 7.34, .66, .035); vase('bronze', -1.7, 2.75, .6, .7); books(.9, 2.75, .3, 3, 0); vase('black', 1.9, 2.75, .6, .6); sprig(1.9, 3.35, .6, .5, 9); blk(-2.4, 0, 2.4, 1.2); }); pot(29.4, 0, 41, .55, 1.1, 'potW'); plant('snake', 29.4, .95, 41, .8);
    cove(19.8, 40.6, 29.7, 51.4); for (const [x, z] of [[22, 43.5], [27.3, 43.5], [22, 48.5], [27.3, 48.5]]) light(x, z, 16); light(15.5, 55, 15); light(20.5, 55, 15); light(10, 41, 7, 9.6, 0); for (const [x, r] of [[23.98, 0], [27.95, 0]]) sconce(x, 6, 40, r, 2);
    const q = (ax, a, b, f, d) => box2('skirt', ax, a, b, d > 0 ? f : f - .05, d > 0 ? f + .05 : f, 0, .33); q('x', 7.16, 19.4, 40, 1); q('x', 27.6, 30.25, 40, 1); q('z', 40, 52, 30.25, -1); q('x', 12.5, 20, 58, -1); q('z', 52, 58, 23.5, -1); q('z', 56.2, 58, 12.5, 1); q('x', 23.5, 25.8, 52, -1); q('x', 28.8, 30.25, 52, -1); q('z', 56.2, 58.8, 11.75, -1); q('x', 12.5, 20, 58.75, 1); q('z', 58.75, 62, 23.5, -1); q('z', 64.5, 69.75, 23.5, -1); q('x', 12.5, 23.5, 69.75, -1);
    // terrace side: shade beams on pillars, small table with chairs, pots
    for (const [a, c] of [[.4, 1.4], [11.6, 12.8], [29.9, 31]]) { box('wallOut', a, 0, 34.25, c, 9.1, 35); box('ledge', a - .04, 0, 34.21, c + .04, .9, 35.04); blk(a, 34.25, c, 35, 0, 9); }
    for (const [x, z, k] of [[2.6, 0, 'palm'], [2.6, 12, 'flower'], [2.6, 24, 'broad'], [45.4, 3, 'flower'], [45.4, 14, 'palm'], [45.4, 30, 'bush'], [38.9, 67.4, 'palm'], [38.9, 54, 'flower'], [15, -3.4, 'flower'], [31, -3.4, 'broad']]) { pot(x, 0, z, .85, 1.5, 'potW'); plant(k, x, 1.3, z, k === 'palm' ? 1.05 : .95); blk(x - .8, z - .8, x + .8, z + .8); }
    at(18, 36.9, 0, () => { cyl('walnut', 0, 2.2, 0, 2.38, 1.5, 1.5, 32); cyl('black', 0, .05, 0, 2.2, .1, .1, 12); cyl('black', 0, 0, 0, .08, .9, .9, 24); vase('ceramic', 0, 2.38, 0, .45); sprig(0, 2.8, 0, .4, 8); at(-2.9, 0, PI / 2, chair); at(2.9, 0, -PI / 2, chair); blk(-2.9, -1, 2.9, 1); });
    for (const x of [23.2, 28.7]) sconce(x, 6.2, 39.25, PI, 4); for (const z of [41, 49.4, 57.6, 69.6]) sconce(31, 6.2, z, PI / 2, 4);
    // road-side face: white box round the window, grey stone, teak boards in a grey frame, grey band under the roof
    for (const [a, b, y0, y1] of [[42, 42.35, 2.4, 7.9], [47.85, 48.2, 2.4, 7.9], [42.35, 47.85, 2.4, 2.75], [42.35, 47.85, 7.55, 7.9]]) box('white', 31, y0, a, 32.1, y1, b);
    box('ledge', 31, 0, 50.6, 31.12, 10.2, 56.4); box('charc', 31, .9, 59, 31.9, 1.3, 68.4); box('charc', 31, 9.1, 59, 31.9, 9.5, 68.4); box('charc', 31, 1.3, 59, 31.9, 9.1, 59.4); box('charc', 31, 1.3, 68, 31.9, 9.1, 68.4); for (let y = 1.3; y < 9; y += .52) box('cedar', 31, y, 59.4, 31.14, y + .49, 68);
    box('charc', 31, 10.2, 39.25, 31.04, 11, 70.5); box('charc', 0, 10.2, 39.21, 31.04, 11, 39.25); lights.push([18, 8.4, 36.8, 12], [6, 8.4, 36.8, 8]);
    // sun shades over the outside windows
    for (const [a, b, c, d] of [[-1.5, 45.8, 0, 50.6], [-1.5, 52.7, 0, 57.4], [14.8, 70.5, 21.6, 72], [24.8, 70.5, 29.2, 72]]) { box('wallOut', a, 8.35, b, c, 8.57, d); box('accent', a - .03, 8.57, b - .03, c + .03, 8.65, d + .03); }
    // roof with a glass top over the stair
    roof = 1; for (const [a, b, c, d] of [[0, 39.25, 7.16, 70.5], [7.16, 52, 31, 70.5], [19.15, 39.25, 31, 52], [7.16, 39.25, 19.15, 40]]) { ceilP('ceil', a, b, c, d, H); flat('terr', a, b, c, d, 11.5); }
    for (let x = 8; x < 19; x += 1.55) box('walnut', x, 10.4, 40, x + .22, H, 52); box('glass', 7.16, 11.5, 40, 19.15, 11.56, 52); for (const [a, b, c, d] of [[7.06, 40, 7.16, 52], [19.15, 40, 19.25, 52], [7.16, 39.9, 19.15, 40], [7.16, 52, 19.15, 52.1]]) box('wall', a, H, b, c, 11.75, d);
    for (const [a, b, c, d] of [[0, 39.25, 31, 39.65], [0, 70.1, 31, 70.5], [0, 39.65, .4, 70.1], [30.6, 39.65, 31, 70.1]]) edge(a, b, c, d, 12.5);
    for (const [a, b, c, d] of [[-1.2, 36.6, 33.8, 39.25], [-1.2, 70.5, 33.8, 71.9], [-1.2, 39.25, 0, 70.5], [31, 39.25, 33.8, 70.5]]) box('white', a, 11, b, c, 11.6, d); for (const [x, z] of [[32.5, 41], [32.5, 47], [32.5, 53.5], [32.5, 60], [32.5, 67], [6, 38], [14, 38], [22, 38], [29, 38]]) { const g = new THREE.CircleGeometry(.22, 16); g.rotateX(PI / 2); g.translate(x, 10.99, z); add('glow', g); }
    box('wallOut', .4, 9.1, 34.25, 31, 9.8, 35); for (let x = 1; x < 30.6; x += 1.5) box('cedar', x, 9.8, 34, x + .4, 10.2, 39.2); box('cedar', .4, 9.4, 39, 31, 9.8, 39.2); roof = 0;
  });
  for (const [x, z, r] of [[35.25, 24.2, PI / 2], [47.4, 17.25, 0], [47.4, 34.2, PI]]) sconce(x, 6, z, r, 4); for (const [x, z] of [[13, -5], [30.2, -5]]) sconce(x + .6, 5.4, z, 0, 4);

  // ================= KITCHEN 10 x 17 =================
  // handleless gloss cupboards, white quartz top, light line under the top, hob between two windows
  box('kSage', 39.02, .3, 52.95, 41, 2.6, 69.75); box('kSage', 31, .3, 67.77, 39.02, 2.6, 69.75); box('black', 39.25, 0, 52.95, 41, .3, 69.7); box('black', 31, 0, 68, 39.25, .3, 69.7);
  box('quartz', 38.85, 2.76, 52.8, 41, 2.92, 69.75); box('quartz', 31, 2.76, 67.6, 38.85, 2.92, 69.75); box('quartz', 38.85, 0, 52.78, 41, 2.92, 52.95);
  box('black', 39.1, 2.6, 52.95, 41, 2.76, 69.7); box('black', 31, 2.6, 67.85, 39.1, 2.76, 69.7); box('led', 39.03, 2.63, 52.97, 39.1, 2.7, 67.8); box('led', 31, 2.63, 67.78, 39.03, 2.7, 67.85); lights.push([39.5, 4.5, 60.5, 2.5], [39.5, 4.5, 65.5, 2.5]);
  for (let i = 0; i < 8; i++) { const z = 53 + i * 1.85, q = i === 3 || i === 4; if (z > 67.6) break; for (const [y0, y1] of q ? [[.33, 1.42], [1.46, 2.58]] : [[.33, 2.58]]) box('kSage', 38.94, y0, z, 39.02, y1, z + 1.81); }
  for (let i = 0; i < 3; i++) for (const [y0, y1] of [[.33, 1.42], [1.46, 2.58]]) box('kSage', 31.04 + i * 2.64, y0, 67.69, 33.64 + i * 2.64, y1, 67.77);
  { const T = 'wallTile', e = (a, b, y0, y1) => box(T, 40.96, y0, a, 41, y1, b), w = (a, b, y0, y1) => box(T, a, y0, 69.71, b, y1, 69.75); e(52.75, 54.4, 2.92, H); e(54.4, 58.3, 2.92, 3.5); e(54.4, 58.3, 7, H); e(58.3, 69.75, 2.92, H); w(31, 32, 2.92, H); w(32, 34.2, 2.92, 3.5); w(32, 34.2, 7, H); w(34.2, 37.2, 2.92, H); w(37.2, 39.4, 2.92, 3.5); w(37.2, 39.4, 7, H); w(39.4, 41, 2.92, H); for (const y of [7.02, 9]) { box('skirt', 40.95, y, 58.3, 41, y + .012, 69.7); box('skirt', 31, y, 69.7, 41, y + .012, 69.75); } }
  // wall unit on the left wall with an open black shelf at the corner end
  box('kIvory', 39.78, 4.95, 58.8, 41, 7.75, 67.6); for (let i = 0; i < 4; i++) for (const [y0, y1] of [[4.97, 6.33], [6.37, 7.73]]) box('kIvory', 39.7, y0, 58.82 + i * 2.2, 39.78, y1, 60.98 + i * 2.2); box('led', 39.9, 4.91, 58.9, 39.98, 4.95, 69.5);
  for (const y of [4.95, 5.87, 6.8, 7.68]) box('black', 39.85, y, 67.6, 41, y + .07, 69.7); box('black', 39.85, 4.95, 69.6, 39.92, 7.75, 69.68); for (let i = 0; i < 6; i++) lathe(i % 2 ? 'brass' : 'steel', 40.4, 5.02 + (i % 3) * .925, 68.1 + (i > 2 ? .9 : 0), [[0, 0], [.2, 0], [.22, .4], [.12, .48], [0, .5]], 14);
  for (let i = 0; i < 3; i++) at(32.34 + i * 2.64, 67.67, PI, () => pairDoors('kitchen cupboard', -1.3, 1.3, .02)); for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) at(38.92, 53.905 + i * 1.85, -PI / 2, () => pairDoors('kitchen cupboard', -.9, .9, .02));
  // dark sink under the side window
  box('iron', 39.35, 2.9, 55, 40.55, 2.935, 57.5); box('black', 39.43, 2.936, 55.08, 40.47, 2.942, 57.42); for (let i = 0; i < 9; i++) rod('iron', [39.38, 2.97, 56.5 + i * .1], [40.52, 2.97, 56.5 + i * .1], .018, 4); rod('rose', [40.75, 2.92, 56.1], [40.75, 4, 56.1], .05, 10); rod('rose', [40.75, 3.98, 56.1], [39.95, 3.98, 56.1], .045, 10); rod('rose', [39.97, 3.98, 56.1], [39.97, 3.75, 56.1], .045, 10);
  // hob, black chimney and a kalasam panel behind
  box('glassDark', 34.45, 2.92, 68.05, 36.95, 2.98, 69.35); for (const [x, z] of [[35, 68.7], [35.7, 68.95], [36.4, 68.7]]) { cyl('black', x, 2.98, z, 3.06, .3); cyl('brass', x, 3.06, z, 3.09, .12); } lathe('steel', 35, 3.1, 68.7, [[0, 0], [.4, 0], [.43, .5], [.46, .5]]);
  at(35.7, 69.7, PI, () => pic('kalasam', 0, 4.35, .012, 2.4, 2.4)); box('black', 34.35, 5.75, 68.2, 37.05, 5.95, 69.7); box('black', 35.2, 5.95, 68.95, 36.2, 9.2, 69.7); box('led', 34.8, 5.735, 68.6, 36.6, 5.75, 68.66);
  for (let i = 0; i < 3; i++) lathe('steel', 32.5 + i * .65, 2.92, 69.1, [[0, 0], [.26, 0], [.26, .66 - i * .08], [.18, .7 - i * .08], [0, .74 - i * .08]]); pot(38.3, 2.92, 69.1, .25, .45, 'potW'); plant('bush', 38.3, 3.32, 69.1, .42);
  roof = 1; at(35, 60.6, 0, () => { cyl('black', 0, 9.75, 0, H, .05); cyl('black', 0, 9.45, 0, 9.75, .3, .22, 20); for (let i = 0; i < 3; i++) tilt(0, 9.6, 0, 0, i * PI * 2 / 3 + .5, 0, () => tilt(0, 0, 0, .14, 0, .03, () => rbox('black', .2, -.03, -.26, 2.5, .03, .26, .03))); }); roof = 0;
  at(31.02, 62.9, PI / 2, () => { pairDoors('fridge', -1.5, 1.5, 2.44); rbox('steel', -1.55, .1, .05, 1.55, 6, 2.3, .06); box('black', -.02, .2, 2.28, .02, 5.9, 2.32); for (const x of [-.18, .12]) box('iron', x, 2.4, 2.3, x + .06, 4.4, 2.42); blk(-1.55, 0, 1.55, 2.4); });
  blk(39, 52.8, 41, 69.75); blk(31, 67.75, 39, 69.75); light(34, 56, 22); light(37, 56, 20); light(34, 63, 22); light(37, 63, 20);

  // ================= OUTSIDE BUILDING: store, dining, outer kitchen =================
  const o = -1; { const wl = (...a) => wall(...a); const Hb = 9;
    flat('sitTile', 46.8, 39.25, 59.25, 70.5, o); floors.push([46.8, 39.25, 59.25, 70.5, o]); box('accent', 46.78, -1.5, 39.23, 59.27, -1.01, 70.52);
    // open thinnai dining (north, opposite the house's dining door), kitchen (middle), store (south)
    wl('z', 51, 69.75, 46.8, 47.5, [[55, 58.5, 2.4, 6], [65.4, 68, 3.2, 6]], o, 'wallOut', Hb); wl('z', 51, 69.75, 58.5, 59.25, [[55, 59, 2.2, 6]], o, 'wallOut', Hb); wl('x', 46.8, 59.25, 39.25, 40, [[47.7, 58.1, 2, 6.5]], o, 'wallOut', Hb);
    wl('x', 46.8, 59.25, 69.75, 70.5, [], o, 'wallOut', Hb); wl('x', 47.5, 58.5, 51, 51.75, [[48.4, 52.4, o, 6.3]], o, 'wallOut', Hb); wl('x', 47.5, 58.5, 62.75, 63.5, [[47.7, 50.7, o, 6.3]], o, 'wallOut', Hb);
    win('z', 55, 59, 58.5, 59.25, 2.2, 6); win('z', 55, 58.5, 46.8, 47.5, 2.4, 6); win('z', 65.4, 68, 46.8, 47.5, 3.2, 6); box('wallOut', 46.8, 7.9, 40, 47.5, Hb, 51); box('wallOut', 58.5, 7.9, 40, 59.25, Hb, 51);
    for (const [a, b, y0, y1] of [[54.5, 54.85, 1.7, 6.6], [59.15, 59.5, 1.7, 6.6], [54.85, 59.15, 1.7, 2.05], [54.85, 59.15, 6.25, 6.6]]) box('white', 59.25, y0, a, 60.1, y1, b); box('ledge', 59.25, -1.5, 62, 59.35, Hb - .5, 68.6); box('white', 59.25, -1.5, 39.25, 59.27, Hb, 40);
    // white uPVC folding door, 4 ft, standing folded into the kitchen
    for (const x of [48.4, 52.28]) box('upvc', x, o, 51.1, x + .12, 6.3, 51.65); box('upvc', 48.4, 6.18, 51.1, 52.4, 6.3, 51.65);
    [[48.55, 51.37, -1.3], [48.81, 52.31, 1.3], [52.25, 51.37, Math.PI + 1.3], [51.99, 52.31, Math.PI - 1.3]].forEach(([x, z, a]) => at(x, z, a, () => { box('upvc', 0, .03, -.05, .98, 7.12, .05); box('glassF', .13, 3.2, -.06, .85, 6.95, .06); }, o));
    // thinnai: 1.5 ft high and 1.5 ft wide. West side leaves the way in opposite the dining door, east side has a sloping back rest
    const seat = (x0, z0, x1, z1) => { box('wallOut', x0 + .06, o, z0, x1 - .06, o + 1.38, z1); rbox('redOxide', x0, o + 1.36, z0, x1, o + 1.5, z1 + .03, .04); blk(x0, z0, x1, z1, o, 2); };
    seat(46.8, 40, 48.3, 47.4); seat(57.75, 40, 59.25, 51);
    for (let i = 0; i < 9; i++) { const z = 40.6 + i * 1.22; tilt(58.95, .45, z, 0, 0, -.17, () => box('cedar', -.05, 0, -.07, .05, 1.75, .07)); } tilt(59.2, 2.05, 45.5, 0, 0, -.17, () => box('cedar', -.09, 0, -5.45, .09, .24, 5.45)); tilt(59.04, 1.2, 45.5, 0, 0, -.17, () => box('cedar', -.06, 0, -5.45, .06, .22, 5.45)); blk(58.8, 40, 59.25, 51, o, 6);
    cyl('cedar', 47.15, o + 1.5, 47, 7.9, .26, .22, 16); cyl('granite', 47.15, o + 1.5, 47, .85, .36, .32, 16); box('cedar', 46.8, 7.65, 46.65, 47.5, 7.9, 47.35);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) { const x = 47.7 + i * .743, y = 2 + j * .75, s = (i + j) % 2; tilt(x + .37, y + .375, 39.62, 0, 0, s ? .785 : -.785, () => box('cedar', -.52, -.06, -.12, .52, .06, .12)); }
    roof = 1; ceilP('ceil', 46.8, 39.25, 59.25, 70.5, Hb); flat('cream', 46.8, 38.7, 59.8, 71, Hb + .5); box('wallOut', 46.8, Hb, 38.7, 59.8, Hb + .02, 39.25); for (const [a, b, c, d] of [[46.8, 38.7, 59.8, 38.9], [41.75, 70.8, 59.8, 71], [46.8, 35, 47, 38.7], [59.6, 38.9, 59.8, 70.8]]) box('white', a, Hb, b, c, Hb + .8, d); box('white', 59.25, Hb + .02, 38.1, 60.6, Hb + .5, 71); box('white', 46.8, Hb + .02, 38.1, 59.25, Hb + .5, 38.7); box('charc', 59.25, Hb - .5, 51, 59.29, Hb, 70.5);
    // concrete roof over the path between the house and this building
    ceilP('ceil', 41.75, 35, 46.8, 70.8, Hb); flat('cream', 41.75, 35, 46.8, 70.8, Hb + .5); box('wallOut', 41.75, Hb, 34.2, 47.2, 9.7, 35); box('wallOut', 41, Hb, 35, 41.75, H, 52);
    for (const z of [38.5, 45, 52, 59, 66]) { lights.push([44.3, 8.6, z, 13]); cyl('white', 44.3, Hb - .07, z, Hb, .36, .36, 20); const g = new THREE.CircleGeometry(.29, 20); g.rotateX(PI / 2); g.translate(44.3, Hb - .08, z); add('glow', g); }
    // small creeper hanging from the ceiling edge over the design wall
    for (const [c, w, n, L] of [[49.7, 1.1, 7, 3.6], [53.4, .8, 5, 2.7], [56.7, 1, 6, 3.9]]) {
      box('cedar', c - w, 8.35, 38.84, c + w, 8.8, 39.2); for (const x of [c - w + .1, c + w - .14]) box('iron', x, 8.8, 39, x + .04, Hb, 39.04);
      for (let i = 0; i < n; i++) { let x = c - w + .15 + i * (2 * w - .3) / (n - 1), y = 8.8, z = 38.86; const len = L * rnd(.5, 1), q = Math.ceil(len / .2); for (let k = 0; k < q; k++) { const x2 = x + rnd(-.05, .05), y2 = y - .2, z2 = k < 2 ? 38.8 : 38.82 + rnd(.06); rod('leaf3', [x, y, z], [x2, y2, z2], .014, 3); leafy(k % 3 ? 'leaf' : 'leaf2', x2, y2, z2, rnd(.24, .4), .2, -PI / 2 + (k % 2 ? 1 : -1) * rnd(.4, 1.3), -.1, 1); x = x2; y = y2; z = z2; } }
      for (let i = 0; i < 12; i++) leafy(i % 2 ? 'leaf' : 'leaf3', c - w + rnd(2 * w), 8.8, 39, rnd(.3, .5), .2, i * 2.4, .6, .8);
    } roof = 0;
    at(0, 0, 0, () => { box('oak', 56.5, .3, 51.8, 58.5, 2.7, 62.7); box('granite', 56.4, 2.7, 51.75, 58.5, 2.85, 62.75); box('oak', 51.2, .3, 60.85, 56.5, 2.7, 62.7); box('granite', 51.15, 2.7, 60.75, 56.4, 2.85, 62.75); for (let i = 0; i < 5; i++) { box('cream', 56.44, .4, 51.9 + i * 1.77, 56.5, 2.6, 53.6 + i * 1.77); box('brass', 56.38, 2.3, 52.5 + i * 1.77, 56.44, 2.37, 53 + i * 1.77); } for (let i = 0; i < 3; i++) { box('cream', 51.25 + i * 1.72, .4, 60.79, 52.9 + i * 1.72, 2.6, 60.85); box('brass', 51.8 + i * 1.72, 2.3, 60.73, 52.35 + i * 1.72, 2.37, 60.79); }
      box('glassDark', 56.9, 2.85, 55.8, 58.1, 2.93, 58); for (const z of [56.4, 57.4]) cyl('black', 57.5, 2.93, z, 3.02, .33); lathe('steel', 57.5, 3.02, 56.4, [[0, 0], [.55, 0], [.6, .8], [.63, .8]]); box('steel', 52.4, 2.83, 61.1, 54.4, 2.87, 62.4); rod('steel', [53.4, 2.85, 62.55], [53.4, 3.9, 62.55], .045); rod('steel', [53.4, 3.88, 62.55], [53.4, 3.8, 61.9], .04); }, o);
    blk(56.4, 51.75, 58.5, 62.75, o, 2); blk(51.15, 60.75, 56.4, 62.75, o, 2);
    at(53, 44.4, 0, () => { rbox('walnut', -1.5, 2.3, -2.6, 1.5, 2.5, 2.6, .06); for (const x of [-1.3, 1.3]) for (const z of [-2.3, 2.3]) box('walnut', x - .1, 0, z - .1, x + .1, 2.3, z + .1); for (const s of [-1, 1]) { box('walnut', s * 2.2 - .5, 1.35, -2.4, s * 2.2 + .5, 1.5, 2.4); for (const z of [-2, 2]) box('walnut', s * 2.2 - .4, 0, z - .08, s * 2.2 + .4, 1.35, z + .08); } blk(-2.7, -2.6, 2.7, 2.6, o, 2); }, o);
    at(58.48, 66.65, -PI / 2, () => { for (let y = 0; y < 7; y += 1.7) box('oak', -3, y + .2, 0, 3, y + .3, 1.5); for (const x of [-3, 0, 2.9]) box('oak', x, 0, 0, x + .1, 7, 1.5); for (let i = 0; i < 9; i++) lathe(i % 3 ? 'steel' : 'pot', -2.5 + (i % 3) * .85 + (i > 5 ? 2.9 : 0), .3 + (i % 4) * 1.7, .75, [[0, 0], [.32, 0], [.34, .8], [.2, .95], [0, 1]]); blk(-3, 0, 3, 1.5, o, 2); }, o);
    for (const [x, z, p] of [[53, 42.5, 12], [53, 48.5, 14], [52.5, 57, 20], [52, 66.6, 14]]) lights.push([x, 8.6, z, p]); }

  // ---------- rooms for the menu ----------  view: x, z, look at x, y, z
  const rooms = [
    { id: 'elev', n: 'Front elevation', d: 'The full front of the house, seen from across the road', v: [100, 27, 42, 4.6, 31, 0, 8], b: [0, 0, 0, 0] },
    { id: 'elevl', n: 'Elevation from left', d: 'From the south side of the road', v: [84, 60, 44, 6, 28, 0, 9], b: [0, 0, 0, 0] },
    { id: 'elevr', n: 'Elevation from right', d: 'From the north side, over the car gate', v: [86, -14, 44, 6, 26, 0, 8], b: [0, 0, 0, 0] },
    { id: 'gate', n: 'Road and gates', d: 'Car gate at the north-east corner, small gate facing the main door', v: [78.5, 16, 40, 4.6, 16.5], b: [60, -40, 120, 110] },
    { id: 'parking', n: 'Car parking', d: "35'6\" x 22'3\", roof ends at the pillar line", v: [56, 14.5, 30, 1.5, 2], b: [12.5, -6, 60, 16.5] },
    { id: 'sitout', n: 'Sit-out', d: "17' x 8', door on the right, window and swing on the left", v: [46.6, 21.2, 37, 3, 28.6], b: [35.25, 16.5, 48, 35] },
    { id: 'front', n: 'Front yard', d: 'Open to the sky, from the gates to the pillars', v: [61, 18.7, 47, 3.8, 29], b: [48, 16.5, 60, 38] },
    { id: 'hall', n: 'Hall', d: "22' x 17', 9-seat sofa, one plain TV wall, light from the top", v: [32.3, 19.4, 18, 2.6, 30.5], b: [12.5, 17.25, 35.2, 34.6] },
    { id: 'tv', n: 'TV wall', d: 'One floating walnut console on a plain sage wall', v: [21, 23.2, 21.3, 3.7, 34], b: [0, 0, 0, 0] },
    { id: 'wavew', n: 'Wave wall', d: 'Daylight from a glass strip in the roof, and one Kerala mural', v: [24, 23.2, 12.6, 5, 25.2], b: [0, 0, 0, 0] },
    { id: 'basin', n: 'Dining wash', d: 'Black bowl on black marble, fluted wood unit, lit mirror', v: [35, 47.5, 38, 3.8, 44.6], b: [35.4, 42.4, 38.1, 47.8] },
    { id: 'dining', n: 'Dining', d: "20' x 17', 10-seat wood and black resin table", v: [35.6, 37, 23, 2.5, 48], b: [18.1, 34.6, 38.1, 52] },
    { id: 'pooja', n: 'Pooja', d: "5'3\" x 4'3\", Pillaiyar, Balaji panel, carved glass wall to the plants", v: [19.4, 36.3, 13, 3.9, 38.1], b: [12.5, 35, 21, 39.3] },
    { id: 'garden', n: 'Stair garden', d: 'Plants under the steps, light from the top, walkway to bedroom 3', v: [21.4, 43.4, 11, 3.6, 46.6], b: [7.16, 40, 19.15, 52] },
    { id: 'bed3', n: 'Bedroom 3', d: "17' x 11', window from 1 foot and a high window over the bed", v: [10.6, 37.9, 2, 2.5, 28], b: [.75, 22.27, 11.75, 39.25] },
    { id: 'dress', n: 'Dressing room', d: "11' x 8', sliding wardrobes on both sides, daylight from the roof", v: [11, 18.2, 1, 3.6, 17.7], b: [.75, 13.85, 11.75, 22.2] },
    { id: 'bath3', n: 'Bedroom 3 washroom', d: "Wet area 4' x 6', dry area 7' x 6'", v: [9.3, 12.1, 3.6, 2.4, 8], b: [.75, 7.1, 11.75, 13.8] },
    { id: 'master', n: 'Master bedroom', d: "11' x 17', window from 1 foot, sliding cupboard with a high window above", v: [10.7, 54, 3, 2.5, 65], b: [.75, 52.75, 12.4, 69.75] },
    { id: 'mbath', n: 'Master washroom', d: "Wet area 6' x 4', dry area 6' x 8'", v: [5.6, 51.2, 2.2, 2.8, 43.5], b: [.75, 40, 6.77, 52.7] },
    { id: 'small', n: 'Small bedroom', d: "11' x 11', wide window from 1 foot, sliding cupboard, study table", v: [20.9, 59.9, 14.8, 2.3, 67.2], b: [12.5, 58.4, 23.9, 69.75] },
    { id: 'sbath', n: 'Small bedroom bathroom', d: "Wet area 6' x 4', dry area 6' x 7'", v: [26, 60.8, 28.4, 2.8, 68.5], b: [23.9, 58.75, 30.25, 69.75] },
    { id: 'lift', n: 'Lift', d: "6' x 5'3\", opens to the dining side", v: [23.4, 47.6, 27.6, 4, 52.4], b: [24, 50, 31, 52.6] },
    { id: 'kitchen', n: 'Kitchen', d: "10' x 17', sage and ivory cupboards, white top", v: [33.2, 53.3, 37.5, 3, 66], b: [31, 52.3, 41, 69.75] },
    { id: 'wash', n: 'Washing stone', d: 'Beside the outer toilet, with the compound gap left open', v: [9, -1.6, 1.6, .6, -3], b: [-3, -6.5, 12.4, 6.8] },
    { id: 'otoilet', n: 'Outer toilet', d: 'Wet area on the far side, dry area at the door', v: [5.9, 2.6, 11, 2.8, 4.2], b: [4.87, 0, 12, 6.75] },
    { id: 'path', n: 'Covered path', d: 'Concrete roof between the house and the outer building', v: [44.4, 36.6, 44.6, 3, 60], b: [41.75, 35, 46.8, 70.5] },
    { id: 'thinnai', n: 'Thinnai dining', d: "Straight opposite the dining door, open with thinnai on both sides", v: [44.2, 50.7, 55, 1, 43.5], b: [46.8, 39, 60, 51.2] },
    { id: 'outer', n: 'Outer kitchen', d: "Next to the thinnai dining, with a 4' white uPVC folding door", v: [48.8, 53.2, 56, 1.8, 60], b: [47, 51.2, 59.3, 63] },
    { id: 'store', n: 'Outer store', d: "At the south end, entered from the outer kitchen", v: [48.6, 64.4, 57, 2.2, 67.6], b: [47, 63, 59.3, 70.5] },
    // first floor (f: floor height)
    { id: 'fmaster', f: 11.5, n: 'First floor master bedroom', d: "11' x 17', same as the ground floor master, right above it", v: [10.7, 54, 3, 14, 65, 11.5], b: [.75, 52.75, 12.4, 69.75] },
    { id: 'fmbath', f: 11.5, n: 'First floor master washroom', d: "Wet area 6' x 4', dry area 6' x 8'", v: [5.6, 51.2, 2.2, 14.3, 43.5, 11.5], b: [.75, 40, 6.77, 52.7] },
    { id: 'fsmall', f: 11.5, n: 'First floor bedroom 2', d: "11' x 11', wide window from 1 foot, sliding cupboard, study table", v: [20.9, 59.9, 14.8, 13.8, 67.2, 11.5], b: [12.5, 58.4, 23.9, 69.75] },
    { id: 'fsbath', f: 11.5, n: 'First floor bedroom 2 bathroom', d: "Wet area 6' x 4', dry area 6' x 7'", v: [26, 60.8, 28.4, 14.3, 68.5, 11.5], b: [23.9, 58.75, 30.25, 69.75] },
    { id: 'fhall', f: 11.5, n: 'First floor hall', d: "11' x 12', stair, lift, and door to the terrace", v: [20.3, 51.2, 25.6, 14.2, 42.6, 11.5], b: [7.16, 39.6, 31, 58.4] },
    { id: 'terrace', f: 11.5, n: 'Open terrace', d: 'Open to the sky, shade beams near the hall door', v: [33.5, 26, 20, 15, 40, 11.5], b: [0, -6, 48, 70.5] }
  ];
  // guided tour: legs are separated by a short fade. Each stop: x, z, look x,y,z, seconds to stay, room id
  const tour = [
    [[80, 14, 40, 5, 16.5, 3, 'gate'], [68, 19.2, 40, 4, 17, 1, 'gate'], [63.6, 18.9, 50, 4, 36, 3.5, 'front'], [56, 18.6, 30, 1.5, 3, 3, 'parking'], [49.5, 19.2, 38, 3.4, 21, .5, 'sitout'], [44.2, 20, 38.5, 2.6, 30, 3.5, 'sitout'], [37.4, 19.3, 30, 4, 20, 0, 'sitout'], [32.4, 19.7, 18, 2.6, 28, 4, 'hall'], [31.6, 26, 20, 3, 33, 3.5, 'hall'], [32.3, 34.6, 30, 3.4, 44, 0, 'hall'], [35.2, 40.6, 38.1, 3.9, 45.4, 3.5, 'basin'], [34, 37.2, 24, 2.6, 46, 4, 'dining'], [22.6, 36.9, 12, 4, 37.1, 3.5, 'pooja'], [16.4, 36.7, 15, 3.2, 41, 4, 'pooja'], [20.4, 37, 15, 4, 42, 0, 'pooja'], [21.6, 42.6, 11, 4, 46, 4, 'garden'], [18.4, 42.9, 12.5, 14, 45.5, 3, 'garden'], [12.2, 42.9, 9.8, 4.5, 39, 0, 'garden'], [9.75, 42.4, 9, 4, 34, 0, 'garden'], [9.4, 37.7, 3, 2.6, 28, 4, 'bed3'], [9.4, 27.4, 10.2, 3.6, 14, 0, 'bed3'], [10.3, 22.8, 10, 3.6, 12, .5, 'dress'], [10.6, 18.2, 1, 3.6, 17.7, 4, 'dress'], [10.3, 14, 9, 3.6, 8, 0, 'dress'], [9.6, 11.8, 3, 3.2, 9.2, 4, 'bath3']],
    [[21.4, 49.6, 20.5, 4, 58, .5, 'dining'], [21, 55.2, 14, 4, 54.8, 0, 'dining'], [13.8, 54.8, 6, 3.4, 57, 0, 'dining'], [10.2, 54.5, 2.6, 2.5, 63, 4, 'master'], [9.6, 58.6, 5, 4, 69, 3, 'master'], [9.6, 55, 5.4, 4, 50, 0, 'master'], [5.4, 54, 4.6, 4, 48, 0, 'master'], [5.4, 51, 2.4, 3, 43.6, 3.5, 'mbath']],
    [[21.4, 55, 21.4, 4, 64, 0, 'small'], [20.8, 60.6, 14, 2.4, 67, 4, 'small'], [22.2, 63.2, 28, 3.6, 63.2, 0, 'small'], [25.7, 63.1, 28.8, 2.8, 61, 2, 'sbath'], [26, 61.6, 28, 3, 69, 4, 'sbath']],
    [[23.2, 47.8, 27.6, 4, 52.4, 3.5, 'lift']],
    [[33, 49.6, 34, 4, 60, 0, 'dining'], [33.4, 54.8, 39, 3, 64, 4, 'kitchen'], [34.6, 60.6, 40, 4, 66.6, 3, 'kitchen']],
    [[33.4, 50.2, 41, 3.6, 50.2, 0, 'dining'], [40.2, 50.2, 50, 3, 50, 0, 'outer'], [44.3, 50, 55, 1, 44, 3.5, 'thinnai'], [49.4, 49.2, 58.5, 1.4, 43, 4, 'thinnai'], [50.4, 50, 53, 2, 60, 0, 'thinnai'], [50.3, 53.6, 56, 1.8, 59.5, 4, 'outer'], [49.2, 60.4, 50, 3, 68, 0, 'outer'], [49.2, 64.8, 57, 2.2, 67, 2.5, 'store']],
    [[11.5, -1.4, 1.6, .6, -3, 4, 'wash']],
    // up the stair to the first floor. The last number is the height the stop stands on
    [[21.4, 50.2, 13, 4.5, 50, 1, 'garden'], [18.6, 50.2, 11, 6, 50, 0, 'garden', .5], [11.6, 50.2, 8, 9, 48, 0, 'garden', 4], [9.1, 48, 9, 12, 40, 0, 'garden', 5.5], [9.1, 43.9, 11, 14, 40.5, 0, 'garden', 7.5], [9.5, 41.8, 18, 15, 41.6, 0, 'fhall', 8.5], [11.8, 41.8, 22, 15.6, 42, 0, 'fhall', 9], [15.6, 41.8, 24, 15.6, 44, 0, 'fhall', 11], [21, 41.9, 28, 14, 48, 3.5, 'fhall', 11.5], [20.9, 50.6, 27, 15, 52.4, 3, 'fhall', 11.5], [21, 55, 14, 15.5, 54.8, 0, 'fhall', 11.5], [13.8, 54.8, 6, 14.9, 57, 0, 'fhall', 11.5], [10.2, 54.5, 2.6, 14, 63, 4, 'fmaster', 11.5], [9.6, 58.6, 5, 15.5, 69, 2.5, 'fmaster', 11.5], [9.6, 55, 5.4, 15.5, 50, 0, 'fmaster', 11.5], [5.4, 54, 4.6, 15.5, 48, 0, 'fmaster', 11.5], [5.4, 51, 2.4, 14.5, 43.6, 3.5, 'fmbath', 11.5]],
    [[21.4, 55, 21.4, 15.5, 64, 0, 'fsmall', 11.5], [20.8, 60.6, 14, 13.9, 67, 4, 'fsmall', 11.5], [22.2, 63.2, 28, 15.1, 63.2, 0, 'fsmall', 11.5], [25.7, 63.1, 28.8, 14.3, 61, 1.5, 'fsbath', 11.5], [26, 61.6, 28, 14.5, 69, 3.5, 'fsbath', 11.5]],
    [[21, 43, 26, 15.5, 38, .5, 'fhall', 11.5], [25.9, 41.6, 26, 15.5, 30, 0, 'fhall', 11.5], [25.9, 36.4, 30, 15, 10, 1, 'terrace', 11.5], [33.5, 26, 20, 15, 40, 4, 'terrace', 11.5], [40, 14, 80, 9, 16, 3, 'terrace', 11.5]]
  ];
  return { parts, MAT, wave, swings, blocks, floors, lights, rooms, tour, sun: [.62, .62, .3], eastX };
})();
