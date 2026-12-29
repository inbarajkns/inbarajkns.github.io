// The house itself: every wall, opening and piece of furniture, in feet.
// x = feet east of the west outer wall, z = feet south of the north outer wall, y = up (0 = indoor floor).
// Sizes are measured from FINAL.pdf (Model No 04, ground floor).
const HOUSE = (() => {
  const V3 = THREE.Vector3, PI = Math.PI;
  const doors = [], plan = { walls: [], wins: [] }; let sink = null; // doors: leaves the page can swing. plan: lines for the 2D drawing
  const parts = {};                      // "material|zone|roof" -> {p,n,u}
  const blocks = [], floors = [];        // for walking: solid boxes and surfaces you can stand on
  const lights = [];                     // ceiling lights, used by the light bake
  let M = new THREE.Matrix4(), roof = 0, lvl = 0, seed = 7; // roof: 1 = hidden when looking from the top. lvl: 0 ground floor, 2 first floor
  const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

  // ---------- materials: colour, roughness, texture name, texture size in feet ----------
  const MAT = {
    wall: { c: '#f6f4ef', r: .9 }, wallOut: { c: '#f3f0ea', r: .92 }, accent: { c: '#573a29', r: .7 }, terr: { c: '#bdb5a8', r: .75, t: 'soft', s: 4 }, murugan: { c: '#ffffff', avg: '#b4aea4', r: .3, t: 'murugan', own: 1, two: 1 }, sage: { c: '#cfc0ae', r: .9 }, clay: { c: '#e4d9ca', r: .9 }, blue: { c: '#e6e0d6', r: .9 }, blueP: { c: '#2f6db0', r: .45, two: 1 }, washStone: { c: '#8e8a86', r: .7, t: 'soft', s: 2 }, redOxide: { c: '#8f3a2a', r: .3 },
    ceil: { c: '#fcfaf6', r: .95 }, skirt: { c: '#a3a29e', r: .5 },
    cwall: { c: '#ffffff', r: .92 }, tile: { c: '#e0e0de', avg: '#9d9d9a', r: .85, t: 'mattg', s: 8 }, sitW: { c: '#ffffff', avg: '#e6e4df', r: .22, t: 'whitet', s: 8 }, bgran: { c: '#5c5c5c', avg: '#08080a', r: .42, env: .3, t: 'bgran', s: 4 }, bwhite: { c: '#f2f0eb', r: .3 }, lwal: { c: '#ffffff', avg: '#85593a', r: .42, t: 'lwal', s: 4, grain: 1 }, seat: { c: '#cfc3b0', r: 1, t: 'weave', s: 1 }, boucle: { c: '#c3b4a5', r: 1, t: 'boucle', s: 1.5 }, onyx: { c: '#ffffff', avg: '#dccdb4', r: .12, t: 'onyx', s: 6 }, pwall: { c: '#dedad3', r: .16 }, taupeG: { c: '#a8988d', r: .4 }, gods: { c: '#ffffff', avg: '#8a5a34', r: .4, t: 'gods', own: 1 }, arts: { c: '#ffffff', avg: '#d9ccb6', r: .8, t: 'arts', own: 1 }, clock: { c: '#ffffff', avg: '#efe9dc', r: .5, t: 'clock', own: 1 }, sitTile: { c: '#ffffff', avg: '#a9826a', r: .4, t: 'terra', s: 4 },
    bathTile: { c: '#ffffff', avg: '#d8d3c8', r: .3, t: 'marble', s: 4 }, bathFloor: { c: '#ffffff', avg: '#8d877d', r: .5, t: 'anti', s: 2 },
    sageD: { c: '#8f9988', r: .55 }, sageL: { c: '#677060', r: .7 }, beigeC: { c: '#cdc1b1', r: .5 },
    ptile: { c: '#b4b4b4', avg: '#3d3e41', r: .8, env: .35, t: 'ptile', s: 8 }, cane: { c: '#ffffff', avg: '#c39a60', r: .8, t: 'cane', s: .5 },
    paver: { c: '#ffffff', avg: '#a89a8a', r: .9, t: 'paver', s: 4 }, grass: { c: '#ffffff', avg: '#5b7a34', r: 1, t: 'grass', s: 8 }, road: { c: '#ffffff', avg: '#55565a', r: 1, t: 'noise', s: 8 }, earth: { c: '#b79c78', r: 1, t: 'soft', s: 10 },
    teak: { c: '#ffffff', avg: '#8a5530', r: .42, t: 'teak', s: 4, grain: 1 }, walnut: { c: '#ffffff', avg: '#5a3a26', r: .45, t: 'walnut', s: 4, grain: 1 }, oak: { c: '#ffffff', avg: '#c39a6c', r: .5, t: 'oak', s: 4, grain: 1 },
    cream: { c: '#efe6d6', r: .35 }, white: { c: '#f6f4ef', r: .3 }, ceramic: { c: '#fbfbf9', r: .08 }, black: { c: '#1c1b1b', r: .35 }, granite: { c: '#2a2827', r: .15, t: 'soft', s: 2 },
    brass: { c: '#c9973f', r: .25, m: 1 }, beero: { c: '#b3a494', r: .32, m: .2 }, steel: { c: '#c4c6c8', r: .28, m: 1 }, iron: { c: '#2b2a2c', r: .5, m: .6 }, mirror: { c: '#e4eaec', r: .32, m: 1 },
    sofa: { c: '#b9a88f', r: 1, t: 'weave', s: 1 }, sofa2: { c: '#7d6b57', r: 1, t: 'weave', s: 1 }, linen: { c: '#f4efe6', r: 1, t: 'weave', s: 1 }, rust: { c: '#b4532f', r: 1, t: 'weave', s: 1 }, mustard: { c: '#cf9a35', r: 1, t: 'weave', s: 1 }, green: { c: '#54704f', r: 1, t: 'weave', s: 1 }, indigo: { c: '#3d5570', r: 1, t: 'weave', s: 1 },
    curtain: { c: '#e2d2b6', r: 1, t: 'weave', s: 1, two: 1 }, rug: { c: '#ffffff', avg: '#a5674a', r: 1, t: 'rug', own: 1 },
    leaf: { c: '#4f7f3a', r: .6, two: 1 }, leaf2: { c: '#7fa34a', r: .6, two: 1 }, leaf3: { c: '#2f5f38', r: .5, two: 1 }, bark: { c: '#8b7358', r: 1 }, pot: { c: '#b5673f', r: .8 }, potW: { c: '#e8e2d6', r: .6 }, soil: { c: '#4a3626', r: 1 }, wetTile: { c: '#ffffff', avg: '#5d6a70', r: .45, t: 'mosaic', s: 2 }, pebble: { c: '#ddd6c9', r: .8 }, flower: { c: '#e79a1c', r: .8, two: 1 }, flowerR: { c: '#c2263a', r: .8, two: 1 },
    gloss: { c: '#dfdedf', r: .09 }, smoke: { c: '#1b1714', r: .05, glass: 1, op: .32 }, amber: { c: '#b5742c', glow: .62 }, marbleW: { c: '#ffffff', avg: '#e4e0da', r: .1, t: 'marbleW', s: 6 }, quartz: { c: '#f3f0ec', r: .16 }, wallTile: { c: '#e6ddd2', r: .16 }, nero: { c: '#ffffff', avg: '#1d1a19', r: .1, t: 'nero', s: 4 }, travertine: { c: '#ffffff', avg: '#b7a78f', r: .35, t: 'travertine', s: 5 }, rose: { c: '#b87650', r: .22, m: 1 }, led: { c: '#ffd8c4', glow: 1.7 }, wave: { c: '#ffffff', avg: '#ddd2c2', r: .7, t: 'wave', own: 1 }, kalasam: { c: '#ffffff', avg: '#d8c8b8', r: .2, t: 'kalasam', own: 1 },
    honey: { c: '#ffffff', avg: '#a8703c', r: .3, t: 'honey', s: 4, grain: 1 }, slab: { c: '#ffffff', avg: '#a8703c', r: .16, t: 'slab', own: 1 }, tan: { c: '#b98256', r: .5 }, ash: { c: '#ffffff', avg: '#b39a83', r: .5, t: 'ash', s: 4, grain: 1 }, ivory: { c: '#e3d8c8', r: .4 }, greige: { c: '#8b817a', r: .45 }, slat: { c: '#7d6f65', r: .6 }, slatB: { c: '#4a413b', r: .8 }, bronze: { c: '#8f6c4a', r: .35, m: .8 },
    rugB: { c: '#ffffff', avg: '#bcae9f', r: 1, t: 'rugb', s: 6 }, quilt: { c: '#d8cbbb', r: 1, t: 'weave', s: 1 }, taupe: { c: '#8b7767', r: 1, t: 'weave', s: 1, two: 1 }, stoneP: { c: '#d8c9b3', r: .3, t: 'soft', s: 2 }, sunburst: { c: '#ffffff', avg: '#cfb999', r: .55, t: 'sunburst', own: 1 }, balaji: { c: '#ffffff', avg: '#8d7a66', r: .4, t: 'balaji', own: 1 }, warm: { c: '#ffbe7a', glow: 1.2 },
    gmar: { c: '#ffffff', avg: '#746a61', r: .16, t: 'gmar', s: 9 }, chev: { c: '#ffffff', avg: '#7d4f30', r: .4, t: 'chev', s: 4 }, flow: { c: '#ffffff', avg: '#c6baab', r: .8, t: 'flow', own: 1 }, char: { c: '#4a4643', r: .38 }, plast: { c: '#b8aa9a', r: .9 }, screen: { c: '#0b0c0e', r: .05 }, amberG: { c: '#a55d18', r: .05, glass: 1, op: .6 },
    lotus: { c: '#ffffff', avg: '#d9c9b4', r: .7, t: 'lotus', own: 1 }, matS: { c: '#7f9079', r: .95 }, matT: { c: '#b06a4a', r: .95 }, matB: { c: '#5d7484', r: .95 }, matL: { c: '#cdbfae', r: .95 }, cork: { c: '#b98f62', r: .9 }, rubber: { c: '#242526', r: .6 }, gball: { c: '#8fa3a8', r: .35, nobake: 1 }, mist: { c: '#ffffff', r: 1, t: 'mist', own: 1, decal: 1, two: 1 },
    wash: { c: '#ffce8c', glow: 1.05, r: 1, t: 'wash', own: 1, decal: 1 }, cane: { c: '#ffffff', avg: '#b08a60', r: .9, t: 'cane', s: .5 }, cow: { c: '#ffffff', r: .4, t: 'cow', own: 1, decal: 1 }, walnutD: { c: '#a08a80', avg: '#3d271a', r: .45, t: 'walnut', s: 4, grain: 1 }, slate: { c: '#ffffff', avg: '#4b4a4b', r: .75, t: 'slate', s: 5 }, cone: { c: '#ffd39a', glow: 1.25, r: 1, t: 'cone', own: 1, decal: 1 }, lotusB: { c: '#b99a55', r: .42, m: .35 }, lotusD: { c: '#8f7336', r: .5, m: .35 }, claddW: { c: '#ffffff', avg: '#5a3a26', r: .5, t: 'walnut', s: 6, grain: 1 },
    glass: { c: '#cfe3e6', r: .05, glass: 1 }, glassDark: { c: '#1d2529', r: .06 }, glow: { c: '#fff3dc', glow: 2.2 }, flame: { c: '#ffb43c', glow: 3 },
    carCurvv: { c: '#ffffff', avg: '#5d161c', r: .2, t: 'carCurvv', own: 1, cut: 1, env: .75 }, carCity: { c: '#ffffff', avg: '#b9bcbc', r: .18, t: 'carCity', own: 1, cut: 1 }, cityW: { c: '#eef0f0', r: .18 }, well: { c: '#0c0c0d', r: 1, two: 1 }, wheelD: { c: '#17181a', r: .35 }, alloy: { c: '#c9cccf', r: .3 }, chrome: { c: '#c6cace', r: .15 }, drl: { c: '#f3f7ff', glow: 2.2 }, tailG: { c: '#ff2a20', glow: 1.2 }, lamp: { c: '#e9f0fa', glow: 1.3 }, tyre: { c: '#1a1a1b', r: .9 }, upvc: { c: '#f4f5f4', r: .25 }, glassF: { c: '#dfe9ea', r: .15 }, tail: { c: '#a51c1c', r: .3 },
    tv: { c: '#ffffff', avg: '#223344', glow: .55, t: 'tv', own: 1 }, om: { c: '#ffffff', avg: '#a87a3a', r: .4, t: 'om', own: 1 }, kolam: { c: '#ffffff', r: 1, t: 'kolam', own: 1, decal: 1 }, art: { c: '#ffffff', avg: '#c98f5e', r: .8, t: 'art', own: 1 }, sign: { c: '#ffffff', avg: '#c9b28f', r: .8, t: 'sign', own: 1 }
  };

  // ---------- drawing helpers ----------
  const tmp = new V3(), nm = new THREE.Matrix3();
  function add(mat, geo, long) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, m = MAT[mat];
    tmp.set(P.getX(0), P.getY(0), P.getZ(0)).applyMatrix4(M);
    const key = mat + '|' + Math.floor(tmp.x / 24) + ',' + Math.floor(tmp.z / 24) + '|' + (roof + lvl), o = (sink || parts)[sink ? mat : key] ||= { p: [], n: [], u: [] };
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
  const picA = (mat, x, y, z, w, h, a) => { const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, a[0] + (a[2] - a[0]) * U.getX(i), a[1] + (a[3] - a[1]) * U.getY(i)); g.translate(x, y, z); add(mat, g); }; // one picture out of a sheet
  function poly(mat, pts, y0, y1) { // flat polygon in x,z pulled up from y0 to y1
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(0, y0, 0); add(mat, g);
  }
  const blk = (x0, z0, x1, z1, y0 = 0, y1 = 3) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { tmp.set(x, 0, z).applyMatrix4(M); a = Math.min(a, tmp.x); b = Math.min(b, tmp.z); c = Math.max(c, tmp.x); d = Math.max(d, tmp.z); } blocks.push([a, b, c, d, y0, y1]); };
  const light = (x, z, power, y = 10.6, show = 1) => { lights.push([x, y, z, power]); if (show) { const old = roof; roof = 1; cyl('white', x, 10.93, z, 11, .36, .36, 20); const g = new THREE.CircleGeometry(.29, 20); g.rotateX(PI / 2); g.translate(x, 10.92, z); add('glow', g); roof = old; } };

  // a door leaf: drawn closed round its hinge at (x, z), open = how far it swings (radians), cx, cz = middle of the doorway
  const hinged = (x, z, rot, open, cx, cz, fn) => { const old = M, e = old.elements, p = new V3(x, 0, z).applyMatrix4(old), c = new V3(cx, 0, cz).applyMatrix4(old); M = new THREE.Matrix4(); sink = {}; fn(); doors.push({ x: p.x, y: p.y, z: p.z, rot: rot + Math.atan2(-e[2], e[0]), open, cx: c.x, cz: c.z, lv: roof + lvl, parts: sink }); sink = null; M = old; };
  // draws a storey F feet higher: shapes, walking blocks, floors and lamps all move up together
  const storey = (F, fn) => { const n = [blocks.length, lights.length, floors.length]; lvl = 2; at(0, 0, 0, fn, F); lvl = 0; for (const b of blocks.slice(n[0])) { b[4] += F; b[5] += F; } for (const l of lights.slice(n[1])) l[1] += F; for (const f of floors.slice(n[2])) f[4] += F; };
  const cove = (x0, z0, x1, z1, w = 1) => { const old = roof; roof = 1; for (const [a, b, c, d] of [[x0, z0, x1, z0 + w], [x0, z1 - w, x1, z1], [x0, z0 + w, x0 + w, z1 - w], [x1 - w, z0 + w, x1, z1 - w]]) box('ceil', a, 10.55, b, c, 10.75, d); const e = w - .1; for (const [a, b, c, d] of [[x0 + e, z0 + e, x1 - e, z0 + w + .05], [x0 + e, z1 - w - .05, x1 - e, z1 - e], [x0 + e, z0 + w, x0 + w + .05, z1 - w], [x1 - w - .05, z0 + w, x1 - e, z1 - w]]) box('glow', a, 10.78, b, c, 10.84, d); roof = old; };
  const sconce = (x, y, z, rot, p = 5) => { at(x, z, rot, () => { rbox('walnut', -.16, y - .5, 0, .16, y + .5, .3, .03); box('warm', -.12, y + .5, .04, .12, y + .53, .26); box('warm', -.12, y - .53, .04, .12, y - .5, .26); }); lights.push([x + Math.sin(rot) * .5, y + .9, z + Math.cos(rot) * .5, p]); };
  const flutes = (w, h, n = Math.round(w / .3)) => { box('walnut', -w / 2, 0, 0, w / 2, h, .04); for (let i = 0; i < n; i++) box('walnut', -w / 2 + (i + .17) * w / n, 0, .04, -w / 2 + (i + .83) * w / n, h, .1); for (const x of [-w / 2 - .07, w / 2]) box('warm', x, 0, 0, x + .07, h, .05); };

  // ---------- walls, doors, windows ----------
  const H = 11, box2 = (mat, ax, a, b, w0, w1, y0, y1) => ax === 'x' ? box(mat, a, y0, w0, b, y1, w1) : box(mat, w0, y0, a, w1, y1, b);
  function wall(ax, a, b, w0, w1, holes = [], base = 0, mat = 'wall', top = H) {
    let at0 = a;
    const solid = (p, q, y0, y1, over) => { ax === 'x' ? box(mat, p, y0, w0, q, y1, w1, over && 'x') : box(mat, w0, y0, p, w1, y1, q, over && 'z'); if (y0 < base + 5) ax === 'x' ? blocks.push([p, w0, q, w1, y0, y1]) : blocks.push([w0, p, w1, q, y0, y1]); };
    { let c = a; for (const [p, q, y0, y1] of [...holes].sort((m, n) => m[0] - n[0])) { if (y0 <= base + .3 || y1 > y0 + 1) { plan.walls.push([ax, c, p, w0, w1, lvl]); c = q; } } plan.walls.push([ax, c, b, w0, w1, lvl]); }
    for (const [p, q, y0, y1] of holes) { solid(at0, p, base, top); solid(p, q, base, y0, 1); solid(p, q, y1, top, 1); if (y0 > base) ax === 'x' ? blocks.push([p, w0, q, w1, y0, y1]) : blocks.push([w0, p, w1, q, y0, y1]); at0 = q; }
    solid(at0, b, base, top);
  }
  function win(ax, a, b, w0, w1, y0, y1, n = 2, fr = 'walnut') {
    plan.wins.push([ax, a, b, w0, w1, lvl]); const f = .16, m = (w0 + w1) / 2, B = (p, q, r, s, t = .2) => box2(fr, ax, p, q, m - t / 2, m + t / 2, r, s);
    B(a, b, y0, y0 + f, .3); B(a, b, y1 - f, y1, .3); B(a, a + f, y0, y1, .3); B(b - f, b, y0, y1, .3);
    for (let i = 1; i < n; i++) { const c = a + (b - a) * i / n; B(c - .07, c + .07, y0, y1); }
    if (y1 - y0 > 2.5) for (let y = y0 + .55; y < y1 - .2; y += .5) ax === 'x' ? rod('iron', [a, y, m + .12], [b, y, m + .12], .025, 5) : rod('iron', [m + .12, y, a], [m + .12, y, b], .025, 5);
    box2('glass', ax, a + f, b - f, m - .02, m + .02, y0 + f, y1 - f);
    box2('granite', ax, a - .1, b + .1, w0 - .12, w1 + .12, y0 - .09, y0);
  }
  // hinge: 0 = at a, 1 = at b. side: -1 opens toward smaller coordinate, +1 toward larger. Leaf is drawn standing open.
  function door(ax, a, b, w0, w1, hinge, side, mat = 'walnut', h = 7, fr = mat, extra) {
    const f = .2; box2(fr, ax, a, a + f, w0 - .06, w1 + .06, 0, h); box2(fr, ax, b - f, b, w0 - .06, w1 + .06, 0, h); box2(fr, ax, a, b, w0 - .06, w1 + .06, h - f, h);
    const L = b - a - 2 * f - .1, X = ax === 'x', u = hinge ? b - f - .08 : a + f + .08, v = side > 0 ? w1 - .06 : w0 + .06, c = (a + b) / 2, rot = X ? (hinge ? PI : 0) : (hinge ? PI / 2 : -PI / 2), to = X ? (side > 0 ? -PI / 2 : PI / 2) : (side > 0 ? 0 : PI), d = Math.atan2(Math.sin(to - rot), Math.cos(to - rot));
    hinged(X ? u : v, X ? v : u, rot, d, X ? c : v, X ? v : c, extra ? () => extra(L, h - f) : () => {
      box(mat, -.07, .04, -.06, L, h - f - .04, .06); for (const e of [-1, 1]) { for (const [p, q] of [[.4, 2.6], [3.3, h - .75]]) { box('slatB', .3, p - .035, e > 0 ? .06 : -.064, L - .3, q + .035, e > 0 ? .064 : -.06); rbox(mat, .34, p, e > 0 ? .05 : -.1, L - .34, q, e > 0 ? .1 : -.05, .03); }
        box('brass', L - .235, 2.75, e > 0 ? .06 : -.085, L - .105, 3.4, e > 0 ? .085 : -.06); rod('brass', [L - .17, 3.1, 0], [L - .17, 3.1, e * .2], .03, 8); rod('brass', [L - .17, 3.1, e * .19], [L - .55, 3.1, e * .19], .032, 8); }
    });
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
  // dressing room cupboards: sage green doors, beige bodies, 1 ft handleless drawers below, long black handles
  function sageDoor(x0, x1, d, top, hx, groove) { // groove 1: long lines from the top, 2: short lines from the top, 3: arch from the bottom
    box('beigeC', x0, .16, d - .09, x1, 1.14, d); box('sageL', x0, 1.14, d - .09, x1, 1.2, d - .05); box('sageD', x0, 1.2, d - .09, x1, top, d);
    box('black', hx - .035, 2.15, d + .05, hx + .035, 4.75, d + .13); for (const y of [2.3, 4.6]) box('black', hx - .025, y - .03, d, hx + .025, y + .03, d + .06);
    if (!groove) return; const c = (x0 + x1) / 2, y = groove === 1 ? 3 : groove === 2 ? 5.1 : 3.3;
    for (let k = 0; k < 5; k++) { const q = .045 + k * .05; for (const e of [-1, 1]) groove < 3 ? box('sageL', c + e * q - .009, y, d, c + e * q + .009, top - .02, d + .012) : box('sageL', c + e * q - .009, 1.22, d, c + e * q + .009, y, d + .012); const g = new THREE.TorusGeometry(q, .011, 4, 22, PI); if (groove < 3) g.rotateZ(PI); g.translate(c, y, d); add('sageL', g); }
  }
  function sideCupboard(w, h) { // four equal doors, nothing above
    const d = 2, p = w / 4; box('beigeC', -w / 2, .12, 0, w / 2, h, d - .09); box('slatB', -w / 2, 0, 0, w / 2, .12, d - .2);
    for (let i = 0; i < 4; i++) { const x0 = -w / 2 + i * p + .012, x1 = x0 + p - .024; sageDoor(x0, x1, d, h - .03, i % 2 ? x0 + .1 : x1 - .1, [1, 2, 0, 3][i]); }
    blk(-w / 2, 0, w / 2, d);
  }
  function eastUnit() { // 8 ft wall, 1.5 ft deep. Left to right: 3 ft double cupboard, 2.5 ft mirror set half a foot back, 1 ft rack over two drawers, 1.5 ft cupboard, loft above all
    const d = 1.5, L = -4.02, R = 4.02, A = -1.02, B = 1.48, C = 2.48, T = 7, m = (L + A) / 2;
    box('slatB', L, 0, 0, A, .12, d - .2); box('slatB', B, 0, 0, R, .12, d - .2); box('beigeC', L, .12, 0, A, T, d - .09); box('beigeC', C, .12, 0, R, T, d - .09); box('greige', L, T, 0, R, H, d - .09);
    sageDoor(L + .012, m - .012, d, T - .03, m - .1, 1); sageDoor(m + .012, A - .012, d, T - .03, m + .1, 3); sageDoor(C + .012, R - .012, d, T - .03, C + .11, 2);
    for (let i = 0; i < 4; i++) box('beigeC', L + i * 2.01 + .012, T + .03, d - .09, L + (i + 1) * 2.01 - .012, H - .03, d); // loft: four equal doors
    box('beigeC', A, 0, 0, B, T, .08); for (const x of [A, B - .05]) box('beigeC', x, 0, 0, x + .05, T, d); // sit-down dressing place: mirror, two drawers, open below
    const c = (A + B) / 2; rrect('warm', A + .16, 2.86, B - .16, T - .16, .62, .1); rrect('mirror', A + .24, 2.94, B - .24, T - .24, .55, .13); cyl('glow', c, T - .03, .95, T - .005, .12, .12, 16);
    rbox('sageD', A + .05, 2.46, .08, B - .05, 2.56, d + .04, .03); box('beigeC', A + .05, 1.98, .08, B - .05, 2.46, d - .1); for (const [x0, x1] of [[A + .06, c - .01], [c + .01, B - .06]]) { box('beigeC', x0, 2, d - .1, x1, 2.4, d); box('sageL', x0, 2.4, d - .1, x1, 2.46, d - .04); }
    lathe('beigeC', c, 0, d + .28, [[0, 0], [.5, 0], [.5, .05], [.44, .09], [.44, .14], [0, .14]], 32); lathe('sageD', c, .14, d + .28, [[0, 0], [.52, 0], [.58, .06], [.58, .92], [.54, 1], [0, 1]], 36); for (let i = 0; i < 30; i++) { const t = i / 30 * PI * 2; rod('sageL', [c + Math.cos(t) * .582, .2, d + .28 + Math.sin(t) * .582], [c + Math.cos(t) * .582, 1.08, d + .28 + Math.sin(t) * .582], .012, 4); } lathe('linen', c, 1.14, d + .28, [[0, 0], [.52, 0], [.6, .09], [.6, .2], [.5, .31], [.2, .35], [0, .36]], 36); // cushion stool
    lathe('brass', B - .5, 2.56, .6, [[0, 0], [.2, 0], [.22, .05], [0, .05]], 20); vase('ceramic', A + .38, 2.56, .5, .34); sprig(A + .38, 2.86, .5, .3, 7); cyl('rose', B - .56, 2.61, .62, 2.8, .05, .05, 12); cyl('ivory', B - .43, 2.61, .56, 2.86, .06, .06, 12);
    blk(c - .6, d, c + .6, d + .88, 0, 1.6);
    box('beigeC', B, .12, 0, B + .05, T, d); box('beigeC', C - .05, .12, 0, C, T, d); box('beigeC', B, 2.3, 0, C, T, .06); box('beigeC', B, .12, .06, C, 2.3, d - .1); for (const y of [.16, 1.24]) { box('beigeC', B + .06, y, d - .1, C - .06, y + .98, d); box('sageL', B + .06, y + .98, d - .1, C - .06, y + 1.06, d - .05); }
    for (const y of [2.3, 3.4, 4.45, 5.5, 6.3]) { box('beigeC', B + .05, y, .06, C - .05, y + .06, d - .08); const t = y > 6 ? .62 : y > 5 ? .76 : .98; box('warm', B + .1, y + t, .08, C - .1, y + t + .03, .12); }
    const bot = (k, x, y, z, h, q = .075) => { cyl(k, x, y, z, y + h, q, q, 14); cyl('brass', x, y + h, z, y + h + .09, q * .55, q * .55, 10); }; bot('rose', 1.7, 2.36, 1.1, .42); bot('glassF', 1.93, 2.36, .95, .55); bot('ivory', 2.2, 2.36, 1.1, .32, .1); bot('ivory', 1.75, 3.46, 1.05, .5); bot('rose', 2, 3.46, 1.1, .3, .1); bot('glassDark', 2.24, 3.46, 1, .44); rbox('linen', 1.68, 4.51, .6, 2.28, 4.7, 1.25, .05); rbox('taupe', 1.7, 4.7, .62, 2.26, 4.88, 1.23, .05); rbox('walnut', 1.7, 5.56, .6, 2.26, 5.86, 1.2, .03); vase('ceramic', 1.98, 6.36, .8, .4);
    blk(L, 0, R, d);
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
    const h = w / 2; for (let i = 0; i < 9; i++) rbox('quilt', -h - .35 + i * (w + .7) / 9 + .01, .3, 0, -h - .35 + (i + 1) * (w + .7) / 9 - .01, 4.1, .42, .12); rbox('quilt', -h - .15, .25, .35, h + .15, 1.15, l + .2, .14); box('black', -h, 0, .5, h, .25, l);
    rbox('linen', -h + .04, 1, .4, h - .04, 1.8, l + .02, .2); rbox('quilt', -h - .05, 1.05, 2.5, h + .05, 1.93, l + .1, .2); for (let i = 0; i < 5; i++) rbox('taupe', -h - .1, 1.12 + (i % 2) * .02, 4.35 + i * .27, h + .1, 1.98 + (i % 2) * .03, 4.66 + i * .27, .1);
    for (const e of [-1, 1]) { tilt(e * h * .5, 1.8, .6, -.5, 0, 0, () => rbox('linen', -1.2, -.05, 0, 1.2, 1.35, .45, .22)); tilt(e * h * .48, 1.8, 1.15, -.55, 0, 0, () => rbox('taupe', -.85, 0, 0, .85, 1.05, .38, .18));
      at(e * (h + 1.25), .1, 0, () => { box('ash', -.78, .2, 0, .78, 1.75, 1.3); box('ivory', -.72, .28, 1.28, .72, .96, 1.34); box('ivory', -.72, 1.02, 1.28, .72, 1.68, 1.34); lathe('bronze', 0, 1.75, .65, [[0, 0], [.28, 0], [.28, .06], [.05, .1], [.05, .75]]); lathe('linen', 0, 2.4, .65, [[.42, 0], [.32, .7]]); }); }
    tilt(0, 1.8, 1.55, -.55, 0, 0, () => rbox('quilt', -.75, 0, 0, .75, .7, .32, .15)); blk(-h - 2, 0, h + 2, 1.4); blk(-h, 0, h, l + .2);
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
    tilt(-h + .75, 1.62, 1.25, -.35, .25, 0, () => rbox('rust', -.65, 0, 0, .65, 1.25, .4, .19)); tilt(h - .75, 1.62, 1.25, -.35, -.25, 0, () => rbox('mustard', -.65, 0, 0, .65, 1.25, .4, .19));
    blk(-h - .5, 0, h + .5, 2.9);
  }
  function bed(w, l, cover, head = 'walnut') {
    const h = w / 2; box(head, -h - .5, 0, 0, h + .5, 3.6, .28); for (let i = 0; i < 4; i++) rbox('sofa', -h - .3 + i * (w + .6) / 4 + .03, 1.6, .2, -h - .3 + (i + 1) * (w + .6) / 4 - .03, 3.4, .48, .1);
    box(head, -h - .08, .2, .28, h + .08, 1, l + .1); rbox('linen', -h, .95, .3, h, 1.75, l, .18); rbox(cover, -h - .07, 1.0, 2.6, h + .07, 1.86, l + .08, .14); rbox('linen', -h - .08, 1.2, 2.2, h + .08, 1.89, 3, .12);
    for (const s of [-1, 1]) { tilt(s * h * .5, 1.8, .55, -.5, 0, 0, () => rbox('linen', -1.15, -.05, 0, 1.15, 1.25, .45, .22)); at(s * (h + 1.25), .1, 0, () => { box(head, -.72, .15, 0, .72, 1.75, 1.3); box('cream', -.66, .3, 1.28, .66, 1.0, 1.33); box('cream', -.66, 1.05, 1.28, .66, 1.68, 1.33); lathe('brass', 0, 1.75, .65, [[0, 0], [.28, 0], [.28, .06], [.05, .1], [.05, .75]]); lathe('linen', 0, 2.4, .65, [[.42, 0], [.28, .7]]); }); }
    tilt(h * .5, 1.75, 1.05, -.55, .1, 0, () => rbox(cover, -.6, 0, 0, .6, 1, .35, .17)); blk(-h - 2, 0, h + 2, 1.4); blk(-h, 0, h, l + .1);
  }
  function wardrobe(w, h = 8, d = 2, n = Math.round(w / 1.7), mat = 'oak', mirrorAt = -1) {
    box(mat, -w / 2, .25, 0, w / 2, h, d - .08); box('black', -w / 2, 0, 0, w / 2, .25, d - .2);
    for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n + .02, b = -w / 2 + w * (i + 1) / n - .02; box(i === mirrorAt ? 'mirror' : (h > 6 ? 'cream' : mat), a, .27, d - .08, b, h > 6 ? 6.7 : h - .02, d); if (h > 6) box(mat, a, 6.74, d - .08, b, h - .02, d); const e = i % 2 ? a + .1 : b - .16; box('brass', e, h > 6 ? 3 : h * .4, d, e + .06, h > 6 ? 4.2 : h * .7, d + .08); }
    blk(-w / 2, 0, w / 2, d);
  }
  function woodSofa(n) { // light walnut frame with slatted back and sides, loose seat and back cushions
    const h = n * 1.1 + .12, W = 'lwal'; for (const s of [-1, 1]) { for (const z of [.2, 2.62]) { const g = new THREE.CylinderGeometry(.085, .06, z < 1 ? 2.1 : 2.02, 12); g.translate(s * (h + .12), z < 1 ? 1.05 : 1.01, z); add(W, g); } rbox(W, s * (h + .12) - .14, 2, .02, s * (h + .12) + .14, 2.12, 2.85, .05); box(W, s * (h + .12) - .05, .86, .2, s * (h + .12) + .05, 1.1, 2.62); for (let i = 1; i < 5; i++) box(W, s * (h + .12) - .025, 1.1, .2 + i * .484 - .04, s * (h + .12) + .025, 2.02, .2 + i * .484 + .04); }
    rbox(W, -h, .84, 2.52, h, 1.1, 2.7, .04); box(W, -h, .84, .14, h, 1.1, .26); for (let i = 0; i <= n; i++) box(W, -h + i * 2 * h / n - .05, .9, .2, -h + i * 2 * h / n + .05, 1.05, 2.6); box(W, -h, .98, .2, h, 1.04, 2.6);
    tilt(0, 1.02, .22, -.13, 0, 0, () => { rbox(W, -h - .06, 1.72, -.06, h + .06, 1.94, .08, .05); box(W, -h, .1, -.03, h, .24, .06); const k = n * 7; for (let i = 1; i < k; i++) box(W, -h + i * 2 * h / k - .035, .2, -.02, -h + i * 2 * h / k + .035, 1.75, .05); });
    for (let i = 0; i < n; i++) { const a = -h + i * 2 * h / n + .02, b = a + 2 * h / n - .04; rbox('seat', a, 1.05, .3, b, 1.52, 2.76, .15); tilt(0, 1.5, .36, -.15, 0, 0, () => rbox('seat', a + .03, 0, 0, b - .03, 1.3, .46, .19)); }
    blk(-h - .3, 0, h + .3, 2.8);
  }
  function oldChair() { // old Tamil house armchair: turned legs, cane seat and back, curved crest, scrolled arms
    const W = 'walnut', turn = (x, y, z, h, q = 1) => lathe(W, x, y, z, [[0, 0], [.07, 0], [.1, .05], [.06, .12], [.07, .2], [.12, .42], [.09, .56], [.12, .62], [.12, .68], [.075, .74], [.11, .9], [.11, 1], [0, 1]].map(p => [p[0] * q, p[1] * h]), 16);
    for (const e of [-1, 1]) { turn(e * .98, 0, 1.95, 1.4); turn(e * .98, 1.5, 1.95, .8, .8); rod(W, [e * .92, 0, -.12], [e * .92, 1.4, .1], .085, 10); rod(W, [e * .95, .5, 0], [e * .98, .5, 1.95], .045, 8); }
    rod(W, [-.96, .5, 1], [.96, .5, 1], .045, 8); rbox(W, -1.08, 1.3, 1.82, 1.08, 1.52, 2.08, .05); rbox(W, -1.05, 1.3, -.02, 1.05, 1.52, .2, .05); for (const e of [-1, 1]) rbox(W, e * .97 - .11, 1.3, .1, e * .97 + .11, 1.52, 1.9, .05); box('cane', -.88, 1.43, .18, .88, 1.49, 1.84);
    tilt(0, 1.45, .08, -.2, 0, 0, () => { for (const e of [-1, 1]) { lathe(W, e * .92, 0, 0, [[0, 0], [.09, 0], [.09, .75], [.12, .82], [.07, .9], [.085, 1.6], [.085, 2.5], [.12, 2.56], [.06, 2.64], [.11, 2.78], [.06, 2.92], [0, 2.95]], 16); }
      box(W, -.9, .4, -.05, .9, .54, .06); box(W, -.9, 2.02, -.05, .9, 2.14, .06); box('cane', -.68, .54, -.012, .68, 2.02, .022); for (const e of [-1, 1]) box(W, e * .72 - .05, .5, -.045, e * .72 + .05, 2.05, .055);
      const p = new THREE.Shape(); p.moveTo(-.88, 2.3); p.lineTo(.88, 2.3); p.lineTo(.88, 2.46); p.quadraticCurveTo(.62, 2.46, .5, 2.62); p.quadraticCurveTo(.3, 2.86, 0, 2.9); p.quadraticCurveTo(-.3, 2.86, -.5, 2.62); p.quadraticCurveTo(-.62, 2.46, -.88, 2.46); p.closePath(); const g = new THREE.ExtrudeGeometry(p, { depth: .08, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -.04); add(W, g);
      for (const x of [-.6, -.3, 0, .3, .6]) lathe(W, x, 2.13, 0, [[0, 0], [.03, 0], [.05, .09], [.03, .18], [0, .18]], 10); { const k = new THREE.CylinderGeometry(.13, .13, .03, 20); k.rotateX(PI / 2); k.translate(0, 2.6, .07); add(W, k); for (let i = 0; i < 8; i++) ball(W, Math.cos(i * PI / 4) * .17, 2.6 + Math.sin(i * PI / 4) * .17, .06, .045, 1, 8); } });
    for (const e of [-1, 1]) { let p = null; for (let i = 0; i <= 10; i++) { const t = i / 10, c = [e * (.92 + .1 * Math.sin(t * PI * .5)), 2.52 - .2 * Math.sin(t * PI) * (1 - t) - .16 * t, -.13 + 2.2 * t]; if (p) { rod(W, p, c, .085, 10); ball(W, ...c, .085, 1, 8); } p = c; } const g = new THREE.CylinderGeometry(.13, .13, .22, 18); g.rotateZ(PI / 2); g.translate(e * 1.02, 2.27, 2.1); add(W, g); }
    blk(-1.1, -.3, 1.1, 2.2);
  }
  const dchair = () => { // rounded cloth back held by a wooden band, cloth seat, tapered legs
    const W = 'lwal', leg = (a, b, r0, r1) => { const A = new V3(...a), B = new V3(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 12); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); add(W, g); };
    { const g = new THREE.SphereGeometry(1, 28, 16), P = g.attributes.position, q = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, q(x, .72) * .84, 1.56 + q(y, .5) * .2 + (y > 0 ? .03 * (1 - x * x - z * z) : 0), 1.02 + q(z, .72) * .82); } g.computeVertexNormals(); add('boucle', g); }
    const bow = x => .16 + .44 * Math.pow(Math.abs(x) / .86, 2.2); { const g = new THREE.SphereGeometry(1, 32, 20), P = g.attributes.position, q = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), x = q(a, .8) * .86, y = 2.5 + q(b, .7) * .56; P.setXYZ(i, x, y, bow(x) - (y - 2.5) * .16 + c * .12); } g.computeVertexNormals(); add('boucle', g); }
    { const n = 16; let p = null; for (let i = 0; i <= n; i++) { const x = -.92 + 1.84 * i / n, c = [x, 2.12, bow(x) - .06]; if (p) tilt((p[0] + c[0]) / 2, 2.12, (p[2] + c[2]) / 2, 0, -Math.atan2(c[2] - p[2], c[0] - p[0]), 0, () => { const L = Math.hypot(c[0] - p[0], c[2] - p[2]) / 2 + .012; box(W, -L, -.13, -.05, L, .13, .04); }); p = c; } }
    for (const e of [-1, 1]) { leg([e * .8, 0, .02], [e * .9, 2.2, .5], .055, .09); ball(W, e * .91, 2.24, .52, .115, 1.25, 12); leg([e * .82, 0, 1.92], [e * .7, 1.42, 1.66], .055, .1); box(W, e * .76 - .05, 1.2, .4, e * .76 + .05, 1.4, 1.7); } box(W, -.74, 1.2, 1.6, .74, 1.4, 1.7); box(W, -.78, 1.2, .36, .78, 1.4, .46);
  };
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
  // ---------- the family's two cars at true size: one smooth shell each, with windows, lamps, grille and door lines drawn from photos (carTex in app.js uses the same feet) ----------
  // k: line through [z, value] points, front to rear
  const line = pts => { const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); const up = pts[0][0] < pts[n - 1][0]; return x => { let i = 0; while (i < n - 2 && (up ? x > pts[i + 1][0] : x < pts[i + 1][0])) i++; const h = pts[i + 1][0] - pts[i][0], t = Math.max(0, Math.min(1, (x - pts[i][0]) / h)), a = t * t * (3 - 2 * t), b = t * (1 - t); return pts[i][1] * (1 - a) + pts[i + 1][1] * a + h * b * ((1 - t) * m[i] - t * m[i + 1]); }; };
  const CARS = {
    curvv: { mat: 'carCurvv', half: 2.95, ax: [4.3, -4.1], r: 1.138, bow: [.5, .3], pull: [.3, .24], len: [1.9, 1.3], alloy: 'curvv',
      nose: line([[.6, 6.62], [.95, 6.95], [1.3, 7.05], [1.8, 7.07], [2.4, 6.98], [2.8, 6.9], [3.0, 6.78], [3.12, 6.55]]), back: line([[.6, -6.6], [1.1, -6.95], [1.9, -7.07], [2.5, -7.0], [3.2, -6.78], [3.7, -6.86], [3.95, -6.8]]),
      low: line([[7, .72], [5.6, .74], [3, .8], [-3, .82], [-5.4, .92], [-7, 1.02]]), belt: line([[6.6, 3.1], [6.02, 3.12], [5.1, 3.44], [3.6, 3.74], [2, 3.8], [0, 3.88], [-2, 3.97], [-4.6, 4.05], [-5.8, 4.02], [-6.9, 3.92]]),
      roof: line([[6.05, 3.08], [3.75, 3.72], [3.4, 3.86], [2.2, 4.5], [1, 5.0], [0, 5.16], [-1.2, 5.24], [-2.4, 5.18], [-3.4, 5.02], [-4.6, 4.65], [-5.8, 4.18], [-6.45, 3.9], [-6.9, 3.8]]), rail: line([[6.6, 2.72], [3.7, 2.72], [3.2, 2.62], [1, 2.16], [-1, 2.08], [-3.4, 2.1], [-4.8, 2.28], [-6, 2.6], [-6.9, 2.72]]), crown: line([[6.7, 0], [5.5, .1], [3.6, .16], [1, .16], [-3, .14], [-5.8, .1], [-6.8, 0]]) },
    city: { mat: 'carCity', half: 2.85, ax: [4.36, -4.17], r: 1.0, bow: [.75, .4], pull: [.36, .26], len: [2.3, 1.6], alloy: 'city',
      nose: line([[.55, 7.2], [.8, 7.46], [1.1, 7.5], [1.6, 7.48], [2.1, 7.4], [2.42, 7.28], [2.56, 7.05]]), back: line([[.6, -7.0], [1.1, -7.35], [1.9, -7.5], [2.6, -7.42], [3.2, -7.2], [3.55, -7.05], [3.68, -6.95]]),
      low: line([[7.4, .6], [5.6, .62], [3, .64], [-3, .66], [-5.4, .76], [-7.4, .95]]), belt: line([[7.1, 2.56], [6.28, 2.58], [5.3, 2.88], [3.5, 3.22], [2, 3.34], [0, 3.42], [-3, 3.52], [-5, 3.58], [-7, 3.66]]),
      roof: line([[6.3, 2.54], [3.6, 3.2], [3.2, 3.38], [2.2, 3.9], [.9, 4.48], [0, 4.68], [-1.1, 4.76], [-2.2, 4.7], [-3.2, 4.52], [-4.2, 4.2], [-5.2, 3.8], [-5.8, 3.62], [-7, 3.55]]), rail: line([[7.1, 2.62], [3.5, 2.62], [3, 2.5], [.9, 2.02], [-1, 1.95], [-3, 2.0], [-4.3, 2.18], [-5.6, 2.5], [-7, 2.6]]), crown: line([[7.2, 0], [6, .14], [3.5, .18], [1, .15], [-3, .15], [-5.6, .08], [-7, 0]]) } };
  function car(kind) { // nose toward local +z, centred
    const C = CARS[kind], F = C.nose(9), B = C.back(9), mix = (a, b, t) => a + (b - a) * t, pos = [], uv = [], tri = [];
    const side = [[0, .93], [.12, .975], [.3, .995], [.52, 1], [.78, .985], [.92, .962], [1, .93]], sx = line(side), beltK = .93;
    const zAt = (y, t, u = 1) => mix(C.nose(y) - C.bow[0] * Math.abs(u) ** 2.4, C.back(y) + C.bow[1] * Math.abs(u) ** 2.4, t);
    const width = z => { const a = Math.max(0, 1 - (F - z) / C.len[0]), b = Math.max(0, 1 - (z - B) / C.len[1]); return C.half * (1 - C.pull[0] * .5 * a ** 2.2 - C.pull[1] * .5 * b ** 2.2); };
    const skin = (s, t, v) => { // side: v 0 sill, 1 window line, 2 roof rail
      const z0 = mix(F - C.bow[0], B + C.bow[1], t), w = width(z0), yb = C.belt(z0); let x, y;
      if (v <= 1) { y = mix(C.low(z0), yb, v); x = w * sx(v); const d = C.ax.map(a => Math.hypot(z0 - a, y - C.r)), k = Math.min(...d); if (v < .9) x += .07 * Math.max(0, 1 - Math.abs(k - C.r * 1.2) / .55); } else { const q = v - 1, R = Math.max(yb, C.roof(z0)), top = Math.min(w * beltK, C.rail(z0)); y = mix(yb, R, q); x = mix(w * beltK, top, q ** 1.25); }
      return [s * x, y, zAt(Math.min(y, yb), t)]; };
    const lid = (t, u) => { const p = skin(1, t, 2), z0 = mix(F - C.bow[0], B + C.bow[1], t); return [p[0] * u, p[1] + C.crown(z0) * Math.min(1, t * 9, (1 - t) * 9) * (1 - Math.abs(u) ** 2.6), zAt(C.belt(z0), t, u)]; };
    const cap = (e, u, v) => { const z0 = e ? B + C.bow[1] : F - C.bow[0], p = skin(1, e, v); return [p[0] * u, p[1], zAt(p[1], e, u)]; };
    const UV = { side: p => [(8 - p[2]) / 16, 1 - (5.6 - p[1]) / 16], lid: p => [(8 - p[2]) / 16, 1 - (370 + (3.1 - Math.abs(p[0])) * 64) / 1024], front: p => [(p[0] + 3.1) * 82 / 1024, 1 - (580 + (4.2 - p[1]) * 82) / 1024], rear: p => [(512 + (3.1 - p[0]) * 82) / 1024, 1 - (580 + (4.2 - p[1]) * 82) / 1024] };
    const grid = (na, nb, fn, map) => { const o = pos.length; for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) { const p = fn(i / na, j / nb); pos.push(p); uv.push(map(p)); } for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = o + i * (nb + 1) + j, b = a + nb + 1; tri.push([a, b, b + 1], [a, b + 1, a + 1]); } };
    for (const s of [-1, 1]) grid(72, 24, (t, v) => skin(s, t, v < .625 ? v / .625 : 1 + (v - .625) / .375), UV.side);
    grid(72, 20, (t, v) => lid(t, v * 2 - 1), UV.lid); grid(20, 15, (u, v) => cap(0, u * 2 - 1, v), UV.front); grid(20, 15, (u, v) => cap(1, u * 2 - 1, v), UV.rear);
    const sum = {}, id = p => p.map(q => Math.round(q * 400)).join(), P = [], N = [], U = [], ok = [];
    for (const t of tri) { const [a, b, c] = t.map(i => new V3(...pos[i])), n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.length() < 1e-5) continue; const m = a.clone().add(b).add(c).divideScalar(3); if (n.x * m.x * .6 + n.y * (m.y - 2.4) + n.z * m.z * .25 < 0) { [t[1], t[2]] = [t[2], t[1]]; n.negate(); } ok.push(t); for (const i of t) (sum[id(pos[i])] ||= new V3()).add(n); }
    for (const t of ok) for (const i of t) { P.push(...pos[i]); N.push(...sum[id(pos[i])].clone().normalize().toArray()); U.push(...uv[i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); add(C.mat, g);
    // strip of light or metal lying on the shell: pts are [u, v] on one end, w its height
    const strip = (mat, e, pts, w, out = .015) => { const q = [], T = e ? -1 : 1, sel = (u, y) => { let v = .5; const z0 = e ? B + C.bow[1] : F - C.bow[0], lo = C.low(z0), hi = C.belt(z0); v = (y - lo) / (hi - lo); const p = cap(e, u, Math.min(1, v)); return [p[0], y, p[2] + T * out]; }; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) { const at1 = f => { const u = mix(pts[i][0], pts[i + 1][0], f), y = mix(pts[i][1], pts[i + 1][1], f); return [sel(u, y - w / 2), sel(u, y + w / 2)]; }, [a, b] = at1(k / 6), [c, d] = at1((k + 1) / 6); T > 0 ? q.push(...a, ...c, ...d, ...a, ...d, ...b) : q.push(...a, ...d, ...c, ...a, ...b, ...d); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(q.length / 3 * 2).fill(0), 2)); h.computeVertexNormals(); add(mat, h); };
    // wheels: rounded tyre, dark dish and cut alloy blades; dark lining inside the arches
    const W = C.half, R = C.r, rim = R * .77;
    for (const z of C.ax) for (const s of [-1, 1]) {
      const lin = new THREE.CylinderGeometry(R * 1.2, R * 1.2, 1.1, 24, 1, true); lin.rotateZ(PI / 2); lin.translate(s * (W - .62), R + .04, z); add('well', lin);
      tilt(s * (W - .03), R, z, 0, 0, -s * PI / 2, () => { lathe('tyre', 0, 0, 0, [[rim, -.72], [R - .1, -.72], [R - .02, -.66], [R, -.55], [R, -.17], [R - .03, -.07], [R - .12, 0], [rim, -.03]], 36); lathe('wheelD', 0, 0, 0, [[0, -.16], [rim * .5, -.17], [rim * .93, -.2], [rim * .95, -.03], [rim * 1.01, -.02]], 36);
        const blade = (mat, pts, a, h) => { const S = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] * rim, p[1] * rim))), e = new THREE.ExtrudeGeometry(S, { depth: h, bevelEnabled: false }); e.rotateX(-PI / 2); e.rotateY(a); e.translate(0, -.15, 0); add(mat, e); };
        if (C.alloy === 'curvv') for (let i = 0; i < 6; i++) { const a = i * PI / 3; blade('wheelD', [[.12, -.12], [.5, -.3], [.93, -.12], [.9, .2], [.45, .1]], a, .1); blade('alloy', [[.5, -.3], [.93, -.12], [.91, -.02], [.56, -.22]], a, .115); blade('alloy', [[.86, .0], [.93, .02], [.8, .48], [.74, .44]], a, .1); }
        else for (let i = 0; i < 10; i++) { const a = i * PI / 5; blade('alloy', [[.14, -.045], [.93, -.1], [.93, .06], [.14, .045]], a, .1); blade('wheelD', [[.3, .035], [.93, .06], [.93, .1], [.3, .055]], a, .1); }
        cyl('wheelD', 0, -.16, 0, -.03, rim * .17, rim * .15, 16); cyl('alloy', 0, -.03, 0, -.025, rim * .09, rim * .09, 12); }); }
    box('well', -W + 1.1, .62, B + .9, W - 1.1, 2.3, F - .9);
    if (kind === 'curvv') {
      strip('drl', 0, [[-.93, 3.02], [-.6, 2.9], [0, 2.87], [.6, 2.9], [.93, 3.02]], .085); strip('drl', 0, [[-.93, 2.985], [-.64, 2.87]], .09); strip('drl', 0, [[.64, 2.87], [.93, 2.985]], .09); strip('tailG', 1, [[-.95, 3.4], [-.82, 3.66], [0, 3.72], [.82, 3.66], [.95, 3.4]], .1);
      for (const s of [-1, 1]) strip('lamp', 0, [[s > 0 ? .8 : -.88, 2.2], [s > 0 ? .88 : -.8, 2.2]], .16); strip('alloy', 0, [[-.62, .86], [-.55, .8], [.55, .8], [.62, .86]], .09, .05);
      for (const s of [-1, 1]) { rbox('black', s * 3.12 - .3, 3.72, 2.32, s * 3.12 + .3, 4.12, 2.7, .13); box('black', s * 2.72 - .2, 3.7, 2.42, s * 2.72 + .2, 3.78, 2.6); }
      rbox('black', -.04, 5.08, -3.5, .04, 5.36, -3.05, .03);
    } else {
      strip('chrome', 0, [[-.97, 2.5], [-.5, 2.44], [0, 2.42], [.5, 2.44], [.97, 2.5]], .11, .03); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u = .56 + i * .062, y = 2.2 + i * .022; strip('drl', 0, [[s > 0 ? u : -u - .045, y], [s > 0 ? u + .045 : -u, y]], .075); }
      for (const s of [-1, 1]) { rbox('cityW', s * 2.95 - .3, 3.36, 2.2, s * 2.95 + .3, 3.74, 2.56, .14); box('black', s * 2.6 - .22, 3.3, 2.3, s * 2.6 + .22, 3.38, 2.48); for (const [z, y] of [[-.05, 2.92], [-3.15, 3.02]]) rbox('chrome', s * 2.83 - .06, y, z - .36, s * 2.83 + .08, y + .1, z + .36, .04); }
      rbox('cityW', -2.1, 3.6, -7.0, 2.1, 3.77, -6.5, .04); rbox('cityW', -.05, 4.55, -3.5, .05, 4.84, -3.05, .04);
    }
    blk(-3, B, 3, F, -1.5, 3);
  }
  const frame = (w, h, y, mat = 'art') => { box('walnut', -w / 2 - .1, y - .1, 0, w / 2 + .1, y + h + .1, .1); pic(mat, 0, y + h / 2, .11, w, h); };

  // ================= PLOT =================
  const eastX = z => 67.3 - (z + 5.7) * 3.5 / 78.95, northZ = x => -6.77 + (x + 2.75) * 1.07 / 70.05, E = Math.atan2(-3.5, 78.95);
  floors.push([-200, -200, 200, 200, -1.5]);
  flat('earth', -160, -150, 66, 160, -1.62);
  at(eastX(33), 33, E, () => { flat('earth', 0, -160, 6, 160, -1.6); flat('road', 6, -160, 30, 160, -1.55); flat('earth', 30, -160, 160, 160, -1.6); for (let z = -150; z < 150; z += 14) flat('white', 17.7, z, 18.2, z + 7, -1.53); flat('paver', 0, -37, 6, -21, -1.52); flat('paver', 0, -17, 6, -10.5, -1.52); });
  flat('paver', -2.75, -6.7, 66.9, 73.2, -1.5);
  for (const [a, b, c, d] of [[60.2, 38.5, 63.6, 72.5]]) { flat('grass', a, b, c, d, -1.42); box('cream', a - .3, -1.5, b - .3, a, -1.3, d); box('cream', a - .3, -1.5, b - .3, c, -1.3, b); box('cream', a, -1.5, d, c, -1.3, d + .3); }
  const cw = (a, b, zt = 3.6) => { box('cwall', -.3, -1.5, a, .3, zt, b); box('bgran', -.42, zt, a - .1, .42, zt + .2, b + .1); };
  at(eastX(33), 33, E, () => { // compound wall on the road side, with the two gates
    const G = [-36.5, -21.5], S = [-15.9, -11.7]; cw(-39.6, G[0]); cw(G[1], S[0]); cw(S[1], 40.2);
    for (const z of [...G, ...S]) { box('cwall', -.65, -1.5, z - .65, .65, 5, z + .65); box('bgran', -.8, 5, z - .8, .8, 5.25, z + .8); rbox('glow', -.3, 5.25, z - .3, .3, 5.85, z + .3, .1); }
    const leaf = (z0, z1) => { box('iron', -.1, -1.25, z0, .1, -1.05, z1); box('iron', -.1, 3.9, z0, .1, 4.1, z1); for (const z of [z0, z1 - .2]) box('iron', -.1, -1.25, z, .1, 4.1, z + .2); for (let y = -.85; y < 3.7; y += .62) box('walnut', -.06, y, z0 + .2, .06, y + .44, z1 - .2); };
    at(-.3, G[0] + .8, -PI / 2, () => leaf(0, 6.7)); at(-.3, G[1] - .8, -PI / 2, () => leaf(0, 6.7)); // car gate stands open, so the two cars are seen from the road
    at(-.3, S[1] - .7, -PI / 2, () => leaf(0, 2.75)); // small gate stands open
    for (const [a, b] of [[-40, G[0] + .65], [G[1] - .65, S[0] + .65], [S[1] - .65, 40.3]]) for (let z = a; z < b - .01; z += Math.min(4, b - z)) blk(-.4, z, .4, Math.min(z + 4, b), -1.5, 4);
    at(-.68, S[0], -PI / 2, () => pic('sign', 0, 3, 0, 1.1, .7)); at(.68, S[0], PI / 2, () => pic('sign', 0, 3, 0, 1.1, .7));
  });
  at(32.3, -6.35, Math.atan2(1.07, 70.05) * -1, () => { box('cwall', -35, -1.5, -.3, 34.6, 3.6, 0); box('bgran', -35, 3.6, -.4, 34.6, 3.8, .1); }); blocks.push([-3, -7.2, 67, -6.0, -1.5, 4]);
  box('cwall', -3.2, -1.5, -6.9, -2.75, 3.6, 73.6); box('bgran', -3.3, 3.6, -6.9, -2.65, 3.8, 73.8); blocks.push([-3.2, -7, -2.75, 74, -1.5, 4]); box('cwall', -3.2, -1.5, 73.25, 64, 3.6, 73.7); box('bgran', -3.2, 3.6, 73.15, 64, 3.8, 73.8); blocks.push([-3.2, 73.25, 64, 73.7, -1.5, 4]);
  for (let z = 40.4; z < 71; z += 3.1) plant(z % 2 > 1 ? 'flower' : 'bush', eastX(z) - 1.5, -1.42, z, 1.25);
  roof = 1; coconut(62, 42, 26, 3); roof = 0; coconut(82, 58, 30, 3); coconut(-9, 20, 32, -3); coconut(-12, 60, 27, 2);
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
  roomFloor('sitW', 35.25, 16.5, 43.25, 34.2); roomFloor('sitW', 38.85, 34.2, 43.25, 35); roomFloor('sitTile', 38.85, 35, 41.75, 52);
  // sit-out is 8 ft deep; one step down to a covered strip at car parking level, up to the pillar line
  // white floor with a black granite border, black treads, every step edge white
  box('bgran', 41.95, 0, 16.5, 43.13, .015, 35); box('bgran', 35.25, 0, 16.5, 41.95, .015, 17.3); box('bgran', 38.85, 0, 33.6, 41.95, .015, 35); box('bgran', 35.25, 0, 33.6, 38.85, .015, 34.2);
  box('bwhite', 43.13, -.5, 16.5, 43.3, .02, 35); box('bwhite', 43.25, -1.5, 16.5, 44.25, -.52, 35); box('bgran', 43.3, -.52, 16.5, 44.12, -.5, 35); box('bwhite', 44.12, -1, 16.5, 44.29, -.495, 35);
  flat('bgran', 44.25, 16.5, 47.86, 35, -.995); box('bwhite', 47.86, -1.5, 17.25, 48.18, -.97, 34.2); box('bwhite', 44.25, -1.5, 34.98, 48, -1.01, 35.02);
  box('bgran', 35.25, 0, 20.95, 35.32, .36, 34.2); box('bgran', 35.32, 0, 34.13, 41.75, .36, 34.2);
  // plinth
  box('accent', 0, -1.5, 7.1, .02, 0, 70.5); box('accent', 4.87, -1.5, 0, 12.5, -.01, .02); box('accent', 12.48, -1.5, 0, 12.52, 0, 16.5); box('accent', 12.5, -1.5, 16.48, 43.25, -.01, 16.5); box('accent', 41.75, -1.5, 35, 41.77, -.01, 70.5); box('accent', 41.75, -1.5, 34.98, 43.25, -.01, 35); box('accent', 0, -1.5, 70.48, 41.75, 0, 70.52); box('accent', 4.85, -1.5, 0, 4.87, 0, 6.75); box('accent', .75, -1.5, 6.73, 4.87, 0, 6.75);
  flat('paver', 0, -5.77, 12.5, 16.5, -1); flat('ptile', 13.5, -4.77, 46.9, 15.5, -1); for (const [a, b, c, d] of [[12.5, -5.77, 47.9, -4.77], [12.5, 15.5, 47.9, 16.5], [12.5, -4.77, 13.5, 15.5], [46.9, -4.77, 47.9, 15.5]]) flat('bgran', a, b, c, d, -1);
  box('bgran', 47.9, -1.5, -5.77, 48.15, -.98, 16.5); box('cream', 47.9, -1.5, 16.5, 48.15, -.98, 35); poly('ptile', [[48.1, -3.5], [51, -3.5], [51, 12.5], [48.1, 12.5]], -1.5, -1.47); tilt(48.1, -1, 4.5, 0, 0, -.17, () => { box('ptile', 0, -.05, -7.5, 3, 0, 7.5); for (const e of [-8, 7.5]) box('bgran', 0, -.05, e, 3, 0, e + .5); }); floors.push([48, -3.5, 49, 12.5, -1.17], [49, -3.5, 50, 12.5, -1.34]);

  wall('z', 0, 70.5, 0, .75, [[8.55, 11.55, 5, 7], [22.7, 27.7, 3, 7], [46.2, 50.2, 5, 7], [53.4, 57.4, 3, 7]], -1);
  wall('x', 4.87, 12.5, 0, .75, [[6.65, 9.7, 5, 7]], -1); wall('z', .75, 6.75, 4.87, 5.25, [[1.05, 3.55, 0, 7]]); wall('x', .75, 11.75, 6.75, 7.1, [], -1);
  wall('z', .75, 39.25, 11.75, 12.5, [], -1); wall('x', .75, 11.75, 13.1, 13.85, [[7.25, 9.75, 0, 7]]); wall('x', .75, 11.75, 21.9, 22.27, [[7.25, 9.75, 0, 7]]);
  wall('x', .75, 18.1, 39.25, 40, [[8.3, 11.3, 0, 7], [12.75, 17.5, .75, 8.75]]); wall('z', 40, 52, 6.77, 7.16); wall('x', .75, 12.5, 52, 52.75, [[4.1, 6.65, 0, 7]]); blocks.push([12.5, 52, 19.15, 52.3, 0, 11]);
  wall('z', 52.75, 69.75, 11.75, 12.5, [[53.2, 56.2, 0, 7]]);
  wall('x', 12.5, 35.25, 16.5, 17.25, [[13.4, 17.45, 3, 7], [24.5, 28.5, 3, 7]], -1);
  wall('z', 17.25, 34.2, 34.5, 35.25, [[17.6, 20.9, 0, 7], [27.7, 31.7, 1, 7]]);
  wall('x', 12.5, 30, 34.2, 35); wall('x', 34.5, 41.75, 34.2, 35); wall('z', 35, 39.25, 17.75, 18.1, [[35.5, 38.75, 0, 7.3]]);
  wall('z', 35, 52, 38.1, 38.85, [[35.6, 41.6, 3, 7], [48.5, 51.8, 0, 7]]);
  wall('x', 23.5, 33.4, 52, 52.75, [[25.8, 28.8, 0, 7]]); wall('x', 37.4, 41.75, 52, 52.75);
  wall('z', 52.75, 69.75, 23.5, 24.25, [[62, 64.5, 0, 7]]); wall('x', 12.5, 31, 58, 58.75, [[20, 23, 0, 7]]);
  wall('z', 52.75, 69.75, 30.25, 31); wall('z', 52.75, 69.75, 41, 41.75, [[55.5, 58.5, 3.6, 7]], -1);
  wall('x', .75, 41.75, 69.75, 70.5, [[19.15, 23.2, 3, 7], [25.2, 28.8, 5, 7], [33.4, 38.6, 1, 7]], -1);
  box('wall', 30, 9.2, 34.2, 34.5, H, 35); box('wall', 33.4, 8, 52, 37.4, H, 52.75); box('wall', 12.48, 9, 52, 23.5, H, 52.75);
  blocks.push([25.8, 52, 28.8, 52.75, 0, 7]);
  // feature walls (thin panels on the wall face)
  box('sage', .75, 0, 27.7, .78, H, 39.25); box('sage', .75, 0, 22.3, .78, 3, 27.7); box('sage', .75, 7, 22.3, .78, H, 27.7); box('sage', .75, 3, 22.3, .78, 7, 22.7);
  // (sage panel leaves the window clear)
  // bathroom wall tiles, 7 ft high
  const tileBath = (x0, z0, x1, z1, gaps) => { const t = .03, seg = (ax, a, b, w0, w1, holes) => { let p = a; for (const [c, d, y0, y1] of holes) { box2('bathTile', ax, p, c, w0, w1, 0, 7.2); box2('bathTile', ax, c, d, w0, w1, 0, y0); box2('bathTile', ax, c, d, w0, w1, y1, 7.2); p = d; } box2('bathTile', ax, p, b, w0, w1, 0, 7.2); }; seg('x', x0, x1, z0, z0 + t, gaps.n || []); seg('x', x0, x1, z1 - t, z1, gaps.s || []); seg('z', z0, z1, x0, x0 + t, gaps.w || []); seg('z', z0, z1, x1 - t, x1, gaps.e || []); };
  tileBath(.75, 7.1, 11.75, 13.1, { s: [[7.25, 9.75, 0, 7]], w: [[8.55, 11.55, 5, 7]] }); tileBath(.75, 40, 6.77, 52, { s: [[4.1, 6.65, 0, 7]], w: [[46.2, 50.2, 5, 7]] }); tileBath(24.25, 58.75, 30.25, 69.75, { w: [[62, 64.5, 0, 7]], s: [[25.2, 28.8, 5, 7]] }); tileBath(5.25, .75, 11.75, 6.75, { n: [[6.65, 9.7, 5, 7]], w: [[1.05, 3.55, 0, 7]] });

  // columns
  for (const [a, b, c, d] of [[0, -5.77, .75, -4.6], [11.75, -5.77, 13, -5], [28.8, -5.77, 30, -5], [46.8, -5.77, 48, -5], [46.8, 16.5, 48, 17.25], [46.8, 34.2, 48, 35]]) { box('accent', a, -1.5, b, c, .8, d); box('wallOut', a - .015, .8, b - .015, c + .015, H, d + .015); blocks.push([a, b, c, d, -1.5, H]); }
  // beams round the car porch and sit-out
  box('wallOut', 0, 9.7, -5.77, 48, H, -5); box('wallOut', 47.2, 9.7, -5, 48, H, 35); box('wallOut', 0, 9.7, -5, .75, H, 0); box('wallOut', 41.75, 9.7, 34.2, 47.2, H, 35); box('wallOut', 35.25, 9.7, 16.5, 47.2, H, 17.25);

  // skirting
  const sk = (ax, a, b, f, d) => box2('skirt', ax, a, b, d > 0 ? f : f - .05, d > 0 ? f + .05 : f, 0, .33);
  sk('z', 15.85, 19.9, .76, 1); sk('x', 12.5, 34.5, 17.25, 1); sk('z', 20.9, 34.2, 34.5, -1); sk('x', 12.5, 30, 34.2, -1); sk('z', 17.25, 34.2, 12.5, 1); sk('x', 18.1, 30, 35, 1); sk('z', 35, 48.5, 38.1, -1); sk('z', 22.27, 39.25, .78, 1); sk('z', 22.27, 39.25, 11.75, -1); sk('x', .75, 8.3, 39.25, -1); sk('z', 56.2, 67, 11.75, -1); sk('z', 58.75, 69.75, 12.53, 1); sk('x', 12.5, 20, 58.75, 1); sk('z', 58.75, 62, 23.5, -1); sk('z', 64.5, 69.75, 23.5, -1); sk('x', 12.5, 24, 69.75, -1); sk('x', 12.5, 20, 58, -1); sk('z', 52.75, 58, 23.5, -1); sk('x', 23.5, 25.8, 52, -1); sk('x', 28.8, 33.4, 52, -1); sk('z', 53, 69, 31, 1);

  // windows
  win('z', 8.55, 11.55, 0, .75, 5, 7); win('z', 22.7, 27.7, 0, .75, 3, 7, 3); win('z', 46.2, 50.2, 0, .75, 5, 7); win('z', 53.4, 57.4, 0, .75, 3, 7);
  win('x', 6.65, 9.7, 0, .75, 5, 7); win('x', 13.4, 17.45, 16.5, 17.25, 3, 7); win('x', 24.5, 28.5, 16.5, 17.25, 3, 7); win('z', 27.7, 31.7, 34.5, 35.25, 1, 7, 3, 'teak'); box('teak', 34.78, 2.35, 27.7, 34.98, 2.5, 31.7); // 4 ft wide, 6 ft high, 1 ft from the floor, top in line with the door
  win('z', 35.6, 41.6, 38.1, 38.85, 3, 7, 3); win('z', 55.5, 58.5, 41, 41.75, 3.6, 7, 2, 'white'); win('x', 19.15, 23.2, 69.75, 70.5, 3, 7); win('x', 25.2, 28.8, 69.75, 70.5, 5, 7); win('x', 33.4, 38.6, 69.75, 70.5, 1, 7, 3, 'white');
  // doors
  // main door: horizontal planks and long steel handles
  door('z', 17.6, 20.9, 34.5, 35.25, 0, -1, 'teak', 7, 'teak', (L, T) => { box('slatB', -.06, .05, -.09, L - .01, T - .05, .09); for (let i = 0; i < 9; i++) box('teak', -.07, .06 + i * (T - .1) / 9, -.12, L, .04 + (i + 1) * (T - .1) / 9, .12); for (const e of [-1, 1]) { cyl('steel', L - .34, 1.9, e * .27, 5.2, .05, .05, 14); for (const y of [2.3, 4.8]) rod('steel', [L - .34, y, e * .1], [L - .34, y, e * .27], .035, 8); } });
  for (const [y0, y1, z0, z1] of [[0, 7.18, 17.38, 17.62], [0, 7.18, 20.88, 21.12], [6.98, 7.18, 17.38, 21.12]]) box('teak', 34.4, y0, z0, 35.36, y1, z1);
  door('x', 8.3, 11.3, 39.25, 40, 1, -1, 'walnut'); door('x', 7.25, 9.75, 13.1, 13.85, 1, -1, 'walnut'); door('x', 7.25, 9.75, 21.9, 22.27, 1, 1, 'walnut'); door('x', 4.1, 6.65, 52, 52.75, 1, -1, 'walnut'); door('z', 53.2, 56.2, 11.75, 12.5, 0, -1, 'walnut'); door('x', 20, 23, 58, 58.75, 1, 1, 'walnut'); door('z', 62, 64.5, 23.5, 24.25, 1, -1, 'walnut'); door('z', 1.05, 3.55, 4.87, 5.25, 0, 1, 'walnut');
  // pooja double door, back double door
  for (const [a, b, w0, w1, m, h] of [[48.5, 51.8, 38.1, 38.85, 'walnut', 7]]) { const f = .18; box(m, w0 - .06, 0, a, w1 + .06, h, a + f); box(m, w0 - .06, 0, b - f, w1 + .06, h, b); box(m, w0 - .06, h - f, a, w1 + .06, h, b); const L = (b - a) / 2 - f - .09; for (const e of [0, 1]) hinged(w0 + .08, e ? b - f - .08 : a + f + .08, e ? PI / 2 : -PI / 2, e ? PI / 2 : -PI / 2, w0 + .08, (a + b) / 2, () => { box(m, -.07, .04, -.06, L, h - .22, .06); for (const q of [-1, 1]) { for (const [y0, y1] of [[.35, 2.2], [2.6, 4.4], [4.8, h - .55]]) rbox(m, .2, y0, q > 0 ? .05 : -.1, L - .2, y1, q > 0 ? .1 : -.05, .03); for (const y of [2.4, 4.6]) for (const x of [.35, L / 2, L - .35]) ball('brass', x, y, q * .07, .07); } cyl('brass', L - .1, 3.1, .15, 3.9, .03, .03, 10); cyl('brass', L - .1, 3.1, -.15, 3.9, .03, .03, 10); }); }
  // pooja door, 3 ft 3 in x 7 ft 3 in: round-cornered walnut frame, two leaves with clear glass, cow and lotus panels, woven cane, brass lotus handle across both
  at(18.1, 37.125, PI / 2, () => {
    const w = 1.625, h = 7.3, f = .2, Q = 1.12, cv = [], P2 = (x, y) => new THREE.Vector2(x, y);
    const arch = (x, y0, y1, q) => { const p = [P2(-x, y0), P2(x, y0)]; for (let i = 0; i <= 14; i++) p.push(P2(x - q + Math.cos(i / 14 * PI / 2) * q, y1 - q + Math.sin(i / 14 * PI / 2) * q)); for (let i = 0; i <= 14; i++) p.push(P2(-x + q - Math.sin(i / 14 * PI / 2) * q, y1 - q + Math.cos(i / 14 * PI / 2) * q)); return p; };
    const half = (x0, x1, y0, y1, q) => { const p = [P2(x0, y0), P2(x1, y0)]; for (let i = 0; i <= 14; i++) p.push(P2(x1 - q + Math.cos(i / 14 * PI / 2) * q, y1 - q + Math.sin(i / 14 * PI / 2) * q)); p.push(P2(x0, y1)); return p; };
    const ext = (m, pts, z0, z1, holes = [], flip) => { const F = p => flip ? p.map(v => P2(-v.x, v.y)).reverse() : p, S = new THREE.Shape(F(pts)); for (const o of holes) S.holes.push(new THREE.Path(F(o))); const g = new THREE.ExtrudeGeometry(S, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); add(m, g, 'y'); };
    ext('wall', [P2(-w, 0), P2(w, 0), P2(w, h), P2(-w, h)], -.35, 0, [arch(w - .01, .001, h - .01, Q)]); // wall back in the two round corners
    ext('walnutD', arch(w + .1, 0, h + .1, Q + .1), -.42, .1, [arch(w - f, .001, h - f, Q - f)]);
    const L = w - f - .012, T = h - f - .012, q = Q - f, s = .2;
    for (const e of [0, 1]) hinged(e ? -L : L, -.02, 0, e ? -PI / 2 : PI / 2, 0, 0, () => at(e ? L : -L, .02, 0, () => {
      ext('walnutD', half(.008, L, .03, T, q), -.16, 0, [half(.008 + s, L - s, 2.62, T - s, q - s), [P2(.008 + s, .32), P2(L - s, .32), P2(L - s, 1.92), P2(.008 + s, 1.92)]], e);
      ext('glass', half(.008 + s, L - s, 2.62, T - s, q - s), -.09, -.07, [], e); const a = e ? -L + s : .008 + s, b = e ? -.008 - s : L - s;
      box('cane', a, .32, -.12, b, 1.92, -.05); rrect('black', a + .01, 2.01, b - .01, 2.53, .1, .004); rrect('walnutD', a + .035, 2.035, b - .035, 2.505, .09, .008);
      { const g = new THREE.PlaneGeometry(.92, .431); if (!e) g.attributes.uv.array.forEach((v, i, A) => { if (i % 2 === 0) A[i] = 1 - v; }); g.translate((a + b) / 2, 2.265, .014); add('cow', g); }
      for (const y of [.9, 3.6, 5.6]) cyl('brass', e ? -L - .006 : L + .006, y, .01, y + .28, .022, .022, 8);
    // lotus handle: three rings of petals, cut in the middle where the leaves meet
    for (const [n, R, k, z, m, o] of [[14, .36, .11, .03, 'lotusD', 0], [12, .285, .1, .06, 'lotusB', .26], [8, .2, .085, .09, 'lotusD', 0], [6, .12, .07, .115, 'lotusB', .5]]) for (let i = 0; i < n; i++) { const u = (i + o) / n * PI * 2 + .11; if ((Math.cos(u) >= 0) === !!e) continue; tilt(0, 3.3, z, 0, 0, u, () => tilt(0, 0, 0, 0, -.28, 0, () => { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(R * .5, k, .028); g.translate(R * .52, 0, 0); add(m, g); })); }
    }));
  });
  // mango-leaf thoranam over the main door
  for (let i = 0; i < 13; i++) { const z = 17.7 + i * .26; leafy('leaf', 35.45, 7.1, z, .62, .24, 0, -1.45, .1); ball('flower', 35.47, 7.1, z + .13, .07, 1, 6); }

  // roof slab with the open-to-sky opening above the stair garden
  roof = 1;
  const slab = (a, b, c, d) => ceilP('ceil', a, b, c, d, H);
  slab(0, -5.77, 48, 35); slab(0, 35, 7.16, 70.5); slab(7.16, 35, 41.75, 40); slab(19.15, 40, 41.75, 52); slab(7.16, 52, 41.75, 70.5); slab(16.15, 40, 19.15, 43.5);
  flat('terr', 0, -5.77, 48, 34.25, 11.5); flat('terr', 31, 34.25, 41.75, 70.5, 11.5); flat('sitTile', 0, 34.25, 31, 39.25, 11.5);
  // front elevation box: white frame with a fine black edge standing out from the wall, walnut lining, inside it walnut on the left and dark stone on the right, warm hidden light all round.
  // xb back, xp panel face, xf front, zs where stone ends and walnut starts; o.hole = window [z0, z1, y0, y1], o.rays = lit lines, o.cuts = joints [z, y, z, y], o.spots = z of the lamps under the top
  function litBox(xb, xp, xf, z0, z1, y0, y1, zs, o) {
    const t = .5, a = z0 + t, b = z1 - t, c = y0 + t, d = y1 - t, W = 1.7, h = o.hole; box('wallOut', xb, d, z0, xf, y1, z1); box('wallOut', xb, y0, z0, xf, c, z1); box('wallOut', xb, c, z0, xf, d, a); box('wallOut', xb, c, b, xf, d, z1);
    box('black', xb, y1, z0 - .1, xf + .1, y1 + .1, z1 + .1); box('black', xf - .3, y0 - .02, z0 - .1, xf + .1, y1, z0); box('black', xf - .3, y0 - .02, z1, xf + .1, y1, z1 + .1); box('black', xf - .3, y0 - .1, z0 - .1, xf + .1, y0, z1 + .1);
    box('walnut', xp, d - .05, a, xf - .12, d, b); box('walnut', xp, c, a, xf - .12, d, a + .05); box('walnut', xp, c, b - .05, xf - .12, d, b);
    const bits = h ? [[a, h[0], c, d], [h[1], b, c, d], [h[0], h[1], c, h[2]], [h[0], h[1], h[3], d]] : [[a, b, c, d]]; for (const [p, q, u, v] of bits) { box('wallOut', xb, u, p, xp - .06, v, q); for (const [m, e, f] of [['slate', p, Math.min(q, zs)], ['claddW', Math.max(p, zs), q]]) if (f > e) box(m, xp - .06, u, e, xp + (m === 'slate' ? 0 : .06), v, f); }
    if (h) { const [p, q, u, v] = h, e = .14; box('white', xb, u - e, p - e, xp + .1, u, q + e); box('white', xb, v, p - .5, xp + 1, v + e, q + .5); box('white', xb, u, p - e, xp + .1, v, p); box('white', xb, u, q, xp + .1, v, q + e); }
    for (let n = Math.round((b - zs) / 3.5), i = 1; i < n; i++) { const z = zs + (b - zs) * i / n; box('slatB', xp + .055, c, z - .02, xp + .066, d, z + .02); } box('slatB', xp, c, zs - .03, xp + .09, d, zs);
    const line = (m, [p, u, q, v], w, k) => { const L = Math.hypot(q - p, v - u); tilt(xp, (u + v) / 2, (p + q) / 2, Math.atan2(-(v - u), q - p), 0, 0, () => box(m, 0, -w / 2, -L / 2, k, w / 2, L / 2)); }; for (const g of o.cuts) line('black', g, .035, .006); for (const g of o.rays) line('warm', g, .07, .03);
    const up = c + .12; box('warm', xp + .06, d - .13, a + .05, xp + .17, d - .05, b - .05); box('warm', xp + .06, c, a + .05, xp + .17, c + .08, b - .05); box('warm', xf - .3, d - .08, a + .05, xf - .2, d - .05, b - .05);
    const wash = (z, y, len, turn, w) => { const g = new THREE.PlaneGeometry(len, w); g.translate(0, -w / 2, 0); g.rotateZ(turn); g.rotateY(PI / 2); g.translate(xp + .075, y, z); add('wash', g); }; wash((a + b) / 2, d - .05, b - a, 0, W); wash((a + b) / 2, up - .1, b - a, PI, W * .8);
    for (const z of o.spots) { cyl('white', xp + .75, d - .4, z, d - .05, .13, .13, 14); const e = new THREE.CircleGeometry(.1, 14); e.rotateX(PI / 2); e.translate(xp + .75, d - .41, z); add('glow', e); const g = new THREE.PlaneGeometry(3.4, 3.8); g.rotateY(PI / 2); g.translate(xp + .085, d - 2.2, z); add('cone', g); lights.push([xp + .9, d - .7, z, 12]); }
  }
  const edge = (x0, z0, x1, z1, h = 14.3) => { box('wallOut', x0, 11, z0, x1, h, z1); box('accent', x0 - .12, h, z0 - .12, x1 + .12, h + .2, z1 + .12); };
  for (const [a, b, c, d] of [[0, -5.77, 48, -5.37], [47.6, -5.77, 48, 35], [41.75, 34.6, 48, 35], [41.35, 35, 41.75, 70.5], [31, 70.1, 41.75, 70.5], [0, -5.77, .4, 39.25]]) { edge(a, b, c, d); blocks.push([a, b, c, d, 11.5, 14.6]); }
  box('accent', 48, 10.9, -5.8, 48.12, 11.6, 35.05); litBox(47.4, 48.16, 50.4, -5.95, 35.25, 10.4, 16.7, 17.3, { cuts: [[14.9, 10.9, 9.4, 16.2], [9.6, 10.9, 12.2, 13.5], [4.6, 16.2, -.7, 10.9], [-5.45, 13.4, 1.8, 13.4]], rays: [[17, 14.6, 13.3, 10.9], [7.2, 10.9, 4.4, 13.7], [4.4, 13.7, .6, 13.7], [.6, 13.7, -1.9, 16.2]], spots: [-2.6, 4, 10.6] });
  for (const z of [-3, 4.5, 12, 20.5, 26.2, 31.9]) { cyl('white', 49.2, 10.25, z, 10.31, .3, .3, 20); const g = new THREE.CircleGeometry(.24, 20); g.rotateX(PI / 2); g.translate(49.2, 10.24, z); add('glow', g); lights.push([49.2, 9.9, z, 5]); }
  // slab edges seen from the stair and from outside
  box('wallOut', 0, 11, 39.25, .75, 11.5, 70.5); box('wallOut', .75, 11, 69.75, 31, 11.5, 70.5); box('accent', -.08, 11.05, 39.25, 0, 11.45, 70.58); box('accent', 0, 11.05, 70.5, 41.8, 11.45, 70.58);
  box('wall', 7.06, H, 39.9, 16.15, 11.5, 40); box('wall', 7.06, H, 52, 19.15, 11.5, 52.1); box('wall', 7.06, H, 40, 7.16, 11.5, 52); box('wall', 19.15, H, 43.5, 19.25, 11.5, 52); box('wall', 16.15, H, 43.4, 19.15, 11.5, 43.5); box('wall', 16.15, H, 40, 16.25, 11.5, 43.4);
  roof = 0; floors.push([16.15, 40, 19.15, 43.5, 11.5]);

  // ================= STAIR + GARDEN =================
  const T = .55, step = (n, pts) => { const y = n * .5; poly('wall', pts, y - T, y - .1); poly('walnut', pts, y - .1, y); const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); if (pts.length === 4) floors.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), y, 1]); else floors.push([Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), y, 1, pts]); };
  const nose = (x0, z0, x1, z1, y) => box('warm', x0, y - .17, z0, x1, y - .11, z1); // light line under each step
  const R = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  for (let i = 1; i <= 8; i++) if (i !== 2) { step(i, R(19.15 - i, 48.5, 20.15 - i, 52)); nose(20.15 - i, 48.8, 20.17 - i, 51.7, i * .5); }
  box('wall', 18.15, 0, 48.55, 19.1, .4, 52); // first step is solid, standing on the floor
  // second step, 1 ft high, runs out to the walkway: a wooden thinnai under the whole stair
  box('lwal', 7.16, .9, 44.4, 18.2, 1, 52); box('lwal', 7.16, .12, 44.46, 18.12, .9, 44.52); box('lwal', 18.06, .12, 44.46, 18.12, .9, 52); box('slatB', 7.16, 0, 44.6, 18, .12, 52); box('warm', 7.3, .1, 44.5, 18, .13, 44.54); floors.push([7.16, 44.4, 18.2, 52, 1, 1]);
  step(9, [[11.15, 48.5], [11.15, 52], [7.16, 52]]); step(10, [[11.15, 48.5], [7.16, 52], [7.16, 48.5]]);
  for (let i = 11; i <= 15; i++) { step(i, R(7.16, 48.5 - (i - 10), 11.15, 49.5 - (i - 10))); nose(7.5, 59.5 - i, 10.8, 59.52 - i, i * .5); }
  step(16, [[11.15, 43.5], [7.16, 43.5], [7.16, 40]]); step(17, [[11.15, 43.5], [7.16, 40], [11.15, 40]]);
  for (let i = 18; i <= 22; i++) { step(i, R(11.15 + i - 18, 40, 12.15 + i - 18, 43.5)); nose(i - 6.87, 40.3, i - 6.85, 43.2, i * .5); }
  // railing on the garden side: brass handrail, slim posts, glass
  const rail = (a, b, post) => {
    const A = new V3(a[0], a[1] + 2.9, a[2]), B = new V3(b[0], b[1] + 2.9, b[2]), L = A.distanceTo(B), flat = Math.hypot(a[0] - b[0], a[2] - b[2]), g = new THREE.BoxGeometry(.15, .24, L + .15), up = new THREE.Matrix4().lookAt(B, A, new V3(0, 1, 0)); g.applyMatrix4(up); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); add('lwal', g);
    const n = Math.max(1, Math.round(flat / .52)), u = [(b[0] - a[0]) / flat, (b[2] - a[2]) / flat]; for (let i = 0; i < n; i++) for (const e of [-.065, .065]) { const t = (i + .5) / n + e / flat, p = a.map((v, k) => v + (b[k] - v) * t); rod('black', [p[0], p[1] - .12, p[2]], [p[0], p[1] + 2.85, p[2]], .027, 6); }
    if (post) box('lwal', a[0] - .12, a[1] + 1.75, a[2] - .075, a[0] + .12, a[1] + 3.02, a[2] + .075); };
  rail([17, 1.5, 52.08], [12.6, 3.7, 52.08], 1); rail([17, 1.5, 48.6], [11.2, 4.2, 48.6], 1); rail([11.05, 5.2, 48.4], [11.05, 7.7, 43.6]); rail([11.2, 9, 43.4], [16.1, 11.5, 43.4]); lvl = 2; rail([16.15, 11.5, 43.55], [19.1, 11.5, 43.55]); rail([19.1, 11.5, 43.55], [19.1, 11.5, 52.08]); rail([19.1, 11.5, 52.08], [12.6, 11.5, 52.08]); lvl = 0; blocks.push([16.1, 43.45, 19.2, 43.65, 11.5, 15], [19, 43.5, 19.2, 52.2, 11.5, 15], [12.5, 52, 19.2, 52.2, 11.5, 15]);
  // plants stand on the thinnai: a pebble bed at the back, pots in front, the east end stays free to sit
  for (const [a, b, c, d] of [[7.2, 45.2, 14, 45.32], [13.88, 45.32, 14, 51.2], [7.2, 51.08, 13.88, 51.2]]) box('lwal', a, 1, b, c, 1.26, d); flat('pebble', 7.2, 45.3, 13.9, 51.1, 1.14); blk(7.2, 45.2, 14, 51.9, 0, 3);
  for (let i = 0; i < 150; i++) ball(i % 4 ? 'pebble' : 'potW', rnd(7.4, 13.7), 1.15, rnd(45.5, 50.9), rnd(.08, .17), .6, 6);
  const Y = 1.12; plant('broad', 12.4, Y, 47.3, 1.15); plant('palm', 11.3, Y, 47.6, .9); plant('broad', 9.8, Y, 47.2, .75); plant('snake', 13.2, Y, 47.7, .8); plant('flower', 13.2, Y, 45.8, .5); plant('bush', 11.4, Y, 45.8, .6); plant('flower', 9.9, Y, 45.8, .45); plant('snake', 8.3, Y, 45.9, .75); plant('broad', 9.3, Y, 49.4, .85); plant('bush', 11, Y, 48.4, .65); plant('snake', 10.4, Y, 50.4, .7); plant('bush', 12.6, Y, 49.4, .5); plant('flower', 13.2, Y, 50.3, .4);
  pot(15, 1, 45.4, .42, .8, 'potW'); plant('snake', 15, 1.7, 45.4, .7); pot(16, 1, 45.15, .3, .55); plant('bush', 16, 1.5, 45.15, .42); blk(14.5, 44.7, 16.4, 45.9, 0, 3);
  lathe('brass', 16.9, 1, 47.1, [[0, 0], [.3, 0], [.68, .3], [.74, .3], [.7, .37], [.62, .34], [0, .2]], 32); { const g = new THREE.CircleGeometry(.61, 28); g.rotateX(-PI / 2); g.translate(16.9, 1.29, 47.1); add('glassDark', g); } for (let i = 0; i < 9; i++) ball(i % 3 ? 'flower' : 'flowerR', 16.9 + Math.cos(i * 2.4) * .17 * Math.sqrt(i), 1.33, 47.1 + Math.sin(i * 2.4) * .17 * Math.sqrt(i), .1, .7, 7); // urli bowl
  for (const [x, z] of [[13.4, 46.7], [8.2, 47.6], [11.8, 50.5]]) { cyl('black', x, 1.14, z, 1.45, .13, .16, 10); cyl('warm', x, 1.45, z, 1.47, .13, .13, 10); lights.push([x, 2.3, z, 4]); }
  const trail = (x, y, z, L, dir) => { const q = Math.ceil(L / .2); for (let k = 0; k < q; k++) { const x2 = x + rnd(-.05, .05), y2 = y - .2, z2 = z + rnd(-.05, .05); rod('leaf3', [x, y, z], [x2, y2, z2], .014, 3); leafy(k % 3 ? 'leaf' : 'leaf2', x2, y2, z2, rnd(.24, .4), .2, dir + (k % 2 ? 1 : -1) * rnd(.4, 1.3), -.1, 1); x = x2; y = y2; z = z2; } };
  roof = 1; for (let i = 0; i < 13; i++) { const z = 44 + i * .62; trail(19.08, 11.55, z, rnd(1, 2.9), PI); leafy('leaf', 19.05, 11.5, z, .45, .22, PI, .7, .9); } for (let i = 0; i < 5; i++) trail(16.4 + i * .55, 11.45, 43.58, rnd(.8, 1.9), PI / 2);
  for (const [x, z, y] of [[13.4, 46.2, 15.2], [12.2, 47.2, 17], [14.8, 47, 16.2], [13.9, 45, 18]]) { rod('black', [x, y, z], [x, 22, z], .02, 5); cyl('brass', x, y - .02, z, y + .22, .1, .06, 12); ball('warm', x, y - .3, z, .32, 1, 14); lights.push([x, y - .8, z, 7]); } roof = 0;
  // picture glass in the pooja room's south wall, right way round from the steps side: printed sheet between two clear ones, walnut plywood frame
  for (const [a, b, c, d] of [[12.75, 12.93, .75, 8.75], [17.32, 17.5, .75, 8.75], [12.93, 17.32, .75, .93], [12.93, 17.32, 8.57, 8.75]]) box('walnut', a, c, 39.19, b, d, 40.05); for (const z of [39.5, 39.74]) box('glass', 12.93, .93, z, 17.32, 8.57, z + .03); at(15.125, 39.64, 0, () => pic('murugan', 0, 4.75, 0, 4.39, 7.64));
  for (const [a, b, c, d] of [[12.62, 12.93, .75, 8.88], [17.32, 17.63, .75, 8.88], [12.93, 17.32, 8.57, 8.88], [12.93, 17.32, .75, .93]]) box('walnut', a, c, 40.05, b, d, 40.12); for (const [a, b, c, d] of [[12.93, 13.0, .93, 8.57], [17.25, 17.32, .93, 8.57], [13.0, 17.25, 8.5, 8.57], [13.0, 17.25, .93, 1.0]]) box('walnut', a, c, 39.78, b, d, 39.9); box('warm', 12.95, 8.53, 39.55, 17.3, 8.57, 39.72);

  // ================= CAR PORCH, WASH, OUTER TOILET =================
  at(31, 0, PI / 2, () => car('city'), -1); at(31, 10.6, PI / 2, () => car('curvv'), -1); // noses toward the car gate
  at(2.8, 6.6, PI, () => { rbox('white', -1.1, -1, .1, 1.1, 1.9, 2.1, .06); const g = new THREE.CylinderGeometry(.68, .68, .08, 28); g.rotateX(PI / 2); g.translate(0, .45, 2.12); add('steel', g); const k = new THREE.CylinderGeometry(.54, .54, .1, 28); k.rotateX(PI / 2); k.translate(0, .45, 2.13); add('glassDark', k); blk(-1.1, 0, 1.1, 2.1, -1, 2); });
  at(8, .78, 0, wc); at(7.6, 6.72, PI, () => vanity(1.8)); at(11.72, 2.6, -PI / 2, shower); flat('wetTile', 9.23, .78, 11.72, 6.72, .015); box('granite', 9.07, 0, .75, 9.33, .16, 6.75); box('glass', 9.17, .16, .78, 9.23, 6.8, 4); for (const [a, b, y0, y1] of [[.78, 4, 6.8, 6.92], [.78, 4, .16, .26], [.78, .88, .16, 6.9], [3.9, 4, .16, 6.9]]) box('iron', 9.15, y0, a, 9.25, y1, b); blocks.push([9.1, .78, 9.3, 4, 0, 7]);
  light(20, 1, 34); light(20, 11, 34); light(38, 1, 34); light(38, 11, 34); light(6, -3, 14); light(8.5, 4, 14);

  // washing stone, inside the building line so the gap to the compound walls stays free
  box('cream', 1.1, -1, -4.5, 1.5, 1.35, -2.4); box('cream', 3.7, -1, -4.5, 4.1, 1.35, -2.4); tilt(2.6, 1.35, -3.45, .1, 0, 0, () => { rbox('washStone', -1.65, 0, -1.15, 1.65, .35, 1.15, .06); for (let i = -4; i < 5; i++) box('granite', -1.3, .345, i * .19 - .02, 1.3, .362, i * .19 + .02); });
  blk(.95, -4.6, 4.25, -2.3, -1, 2); box('cream', .7, -1, -4.62, 4.9, -.72, -4.5); box('cream', 4.8, -1, -4.5, 4.92, -.72, -.3); flat('bathFloor', .3, -4.5, 4.8, -.2, -.97);
  box('bathTile', 0, -1, -4.6, .3, 2.6, -1.9); box('accent', -.03, 2.6, -4.6, .33, 2.72, -1.87); blocks.push([0, -4.6, .3, -1.9, -1, 3]);
  rod('steel', [.42, -1, -2.6], [.42, 2.1, -2.6], .05); rod('steel', [.42, 2.05, -2.6], [.85, 2.05, -2.6], .05); rod('steel', [.85, 2.07, -2.6], [.85, 1.8, -2.6], .045); lathe('blueP', 4.3, -.97, -1.2, [[0, 0], [.42, 0], [.52, .95], [.56, .95], [.45, .03], [0, .06]]); cyl('steel', 2.6, -.97, -1.1, -.955, .18);

  // ================= SIT-OUT =================
  for (const z of [27.9, 31.5]) at(36.5, z, PI / 2, oldChair); // two old-style chairs in front of the window
  pot(36.3, 0, 22.2, .75, 1.5); plant('broad', 36.3, 1.3, 22.2, 1); pot(42.3, 0, 33.4, .7, 1.4); plant('broad', 42.3, 1.2, 33.4, .8); pot(42.4, 0, 17.9, .6, 1.2, 'potW'); plant('snake', 42.4, 1, 17.9, .9); blk(35.6, 21.5, 37, 22.9); blk(41.6, 32.7, 43, 34.1);
  light(39.4, 21, 28); light(41.6, 29.5, 28); light(45.6, 25.8, 16); light(40.3, 43, 14);

  // ================= HALL: 3+3+3 sofas, teapoy, TV =================
  at(20.3, 19.6, 0, () => woodSofa(3)); at(12.8, 27.2, PI / 2, () => woodSofa(3)); at(28.2, 27.2, -PI / 2, () => woodSofa(3));
  flat('rug', 15.4, 22.6, 25.8, 31.2, .02);
  at(20.5, 27.1, 0, () => { cyl('walnut', 0, 1.15, 0, 1.36, 2.05, 2.05, 40); cyl('walnut', 0, .04, 0, 1.15, 1.25, 1.25, 36); books(-1.3, 1.36, -.6, 2, 0); lathe('brass', .55, 1.36, .35, [[0, 0], [.3, 0], [.46, .22], [.42, .24], [.24, .06], [0, .06]]); for (let i = 0; i < 6; i++) ball(i % 2 ? 'flower' : 'flowerR', .55 + Math.cos(i) * .22, 1.53, .35 + Math.sin(i) * .22, .12, .7, 7); vase('ceramic', .5, 1.36, -.75, .4); blk(-1.9, -1.9, 1.9, 1.9); });
  at(21.3, 34.2, PI, () => { // TV unit from the photo: dark lit shelves on the left, grey marble behind the TV, walnut slats on the right, floating base. Left as seen from the sofa = local -x
    const T = 10.4; box('plast', -4.95, 1.2, 0, 3.2, T, .05); box('char', -7, .75, 0, -6.86, T, 1.45); box('char', -5.08, 2, 0, -4.94, T, 1.45); box('char', -6.86, T - .22, 0, -5.08, T, 1.45); box('walnut', -6.86, 2, 0, -5.08, T - .22, .06); for (let i = 0; i < 12; i++) box('slatB', -6.8 + i * .147, 2, .06, -6.775 + i * .147, T - .22, .07);
    const S = i => 2 + i * 1.64; for (let i = 1; i < 5; i++) box('char', -6.86, S(i) - .1, .05, -5.08, S(i), 1.38); for (let i = 1; i <= 5; i++) box('warm', -6.8, S(i) - (i === 5 ? .29 : .15), .08, -5.14, S(i) - (i === 5 ? .23 : .1), .17);
    for (let i = 0; i < 16; i++) box('walnut', 3.2 + i * .238, 0, .05, 3.345 + i * .238, T, .2); box('slatB', 3.2, 0, 0, 6.95, T, .05);
    box('warm', -4.9, 8.36, .1, 4.3, 8.48, .24); box('warm', -4.9, 2.82, .1, 4.3, 2.94, .24); box('warm', 4.36, 2.9, .22, 4.48, 8.4, .32); for (const [p, q] of [[-4.92, -3.42], [-3.4, 2.98], [3.0, 4.4]]) box('gmar', p, 2.9, .2, q, 8.4, .4);
    box('char', -7, .75, 0, 6.6, 1.88, 1.55); for (let i = 0; i < 6; i++) box('char', -6.98 + i * 2.265, .8, 1.55, -4.74 + i * 2.265, 1.84, 1.6); box('lwal', -4.94, 1.88, 0, 6.62, 2, 1.63); box('char', -7, 1.88, 0, -4.94, 2, 1.63); box('warm', -6.8, .69, .5, 6.4, .75, .62);
    box('black', -3.1, 4.05, .4, 2.5, 7.3, .52); box('screen', -3.05, 4.12, .52, 2.45, 7.25, .53); box('black', -2, 2, .75, 1.4, 2.24, 1.1);
    vase('ceramic', -4.3, 2, .85, .8); sprig(-4.3, 2.85, .85, .75, 16); at(-3.45, .72, .15, () => { box('black', -.3, 2, 0, .3, 2.95, .05); box('ceil', -.24, 2.06, .05, .24, 2.89, .06); }); ball('black', -2.75, 2.2, 1, .2, .95, 16);
    vase('black', 3.1, 2, .8, .5); books(3.7, 2, .55, 3, 0); lathe('ceramic', 4.1, 2.36, .85, [[0, 0], [.14, 0], [.26, .16], [.22, .2], [0, .05]]); vase('black', 5.6, 2, .8, 1.05); sprig(5.6, 3.1, .8, 1.35, 30);
    books(-6.6, S(0), .4, 3, 0); books(-6.7, S(1), .4, 5, 1); ball('black', -5.5, S(1) + .28, .7, .28, .95, 16); at(-6.2, .5, .1, () => { box('black', -.3, S(2), 0, .3, S(2) + .85, .05); picA('arts', 0, S(2) + .43, .055, .5, .75, [.4, 0, .8, 1]); }); vase('black', -5.5, S(2), .7, .6); at(-6.1, .5, .1, () => { box('black', -.36, S(3), 0, .36, S(3) + .9, .05); picA('arts', 0, S(3) + .45, .055, .62, .8, [0, 0, .4, 1]); }); vase('ceramic', -5.45, S(4), .7, .75); vase('potW', -6.35, S(4), .7, .5); sprig(-6.35, S(4) + .5, .7, .5, 12); blk(-7, 0, 7, 1.7); });
  lights.push([18.4, 9.3, 33.3, 2.4], [21.3, 9.3, 33.3, 2.4], [24.4, 9.3, 33.3, 2.4], [16.9, 5.6, 33.4, 1.2], [18.6, 8.75, 33.95, .8], [21.4, 8.75, 33.95, .8], [24.4, 8.75, 33.95, .8], [16.7, 5.6, 33.9, .6], [21.3, 2.6, 33.4, 1], [21, .5, 33.2, 1.6], [27.3, 8.8, 33.5, .9], [27.3, 5.6, 33.5, .9], [27.3, 3.2, 33.5, .7]);
  curtain('x', 13.4, 17.45, 17.25, 1, .3, 8); curtain('x', 24.5, 28.5, 17.25, 1, .3, 8); curtain('z', 28, 31.4, 34.5, -1, .3, 7.9);
  at(20.9, 17.3, 0, () => frame(3.4, 2.2, 4.4)); pot(14.6, 0, 19, .7, 1.4, 'potW'); plant('snake', 14.6, 1.2, 19, .85); blk(13.9, 18.3, 15.3, 19.7); pot(13.6, 0, 33, .6, 1.2); plant('snake', 13.6, 1, 33, .9);
  at(12.51, 27.2, PI / 2, () => { // west wall from the photo: white flowing lines in the middle with light at both sides, walnut panels beside it
    const T = 10.95; box('plast', -5.1, 0, 0, 5.1, T, .02); box('plast', -4.8, .33, .1, 4.8, T, .24); pic('flow', 0, (T + .33) / 2, .245, 9.6, T - .33); for (const s of [-1, 1]) box('warm', s * 4.93 - .05, .4, .02, s * 4.93 + .05, T - .05, .08);
    for (const [p, q, g] of [[-7, -5.1, -6.05], [5.1, 9.94, 7.5]]) { box('walnut', p, 3.5, 0, g - .06, T, .2); box('walnut', g + .06, 3.5, 0, q, T, .2); box('black', g - .06, 3.5, 0, g + .06, T, .05); box('warm', g - .04, 5, .05, g + .04, 7.2, .14); box('black', p, 3.44, 0, q, 3.5, .16); box('slatB', p, .33, 0, q, 3.44, .1); const n = Math.round((q - p) / .16); for (let i = 0; i < n; i++) box('walnut', p + (i + .15) * (q - p) / n, .33, .1, p + (i + .8) * (q - p) / n, 3.44, .18); } });
  box('skirt', 12.5, 0, 17.25, 12.55, .33, 34.2); lights.push([15, 10.2, 27.2, 8], [13, 8.2, 32.2, .9], [13, 4.2, 32.2, .9], [13, 8.2, 22.2, .9], [13, 4.2, 22.2, .9]);
  // tray ceiling with a warm strip
  roof = 1;
  for (const [a, b, c, d] of [[14, 18.7, 33, 19.9], [14, 31.6, 33, 32.8], [14, 19.9, 15.2, 31.6], [31.8, 19.9, 33, 31.6]]) box('ceil', a, 10.55, b, c, 10.75, d); for (const [a, b, c, d] of [[15.1, 19.8, 31.9, 19.95], [15.1, 31.55, 31.9, 31.7], [15.05, 19.8, 15.2, 31.7], [31.8, 19.8, 31.95, 31.7]]) box('glow', a, 10.78, b, c, 10.84, d);
  for (const [x, z] of [[18, 23], [24, 23], [29.5, 23], [18, 29], [24, 29], [29.5, 29]]) light(x, z, 26); light(33.2, 26, 14);
  at(23.5, 25.8, 0, () => { cyl('brass', 0, 9.6, 0, 11, .05); cyl('brass', 0, 9.5, 0, 9.75, .3); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; tilt(0, 9.55, 0, 0, a, .06, () => box('walnut', .3, -.03, -.25, 2.3, .02, .25)); } });

  roof = 0;
  // ================= DINING: 10 seats =================
  at(28.4, 43.6, PI / 2, () => { flat('rugB', -4.1, -6.7, 4.1, 6.7, .02);
    const rr = (w, l, q) => { const p = new THREE.Shape(), a = w / 2, b = l / 2; p.moveTo(-a + q, -b); p.lineTo(a - q, -b); p.absarc(a - q, -b + q, q, -PI / 2, 0); p.lineTo(a, b - q); p.absarc(a - q, b - q, q, 0, PI / 2); p.lineTo(-a + q, b); p.absarc(-a + q, b - q, q, PI / 2, PI); p.lineTo(-a, -b + q); p.absarc(-a + q, -b + q, q, PI, PI * 1.5); return p; };
    { const g = new THREE.ExtrudeGeometry(rr(3.74, 8.74, .5), { depth: .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .04, bevelSegments: 3, curveSegments: 10 }); g.rotateX(PI / 2); g.translate(0, 2.48, 0); add('onyx', g); } // cream stone top with round corners
    for (const z of [-2.75, 2.75]) for (let k = 0; k < 8; k++) { // two fluted legs, each bent like a U
      const R = 1.3 - k * .095, q = R - .078, B = 1.33, T0 = 2.32, d = .56 - (k % 2) * .03, p = new THREE.Shape(); p.moveTo(-R, T0); p.lineTo(-R, B); p.absarc(0, B, R, PI, 2 * PI, false); p.lineTo(R, T0); p.lineTo(q, T0); p.lineTo(q, B); p.absarc(0, B, q, 0, -PI, true); p.lineTo(-q, T0); p.closePath();
      const g = new THREE.ExtrudeGeometry(p, { depth: d * 2, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 20 }); g.translate(0, 0, z - d); add('lwal', g); }
    lathe('ceramic', 0, 2.52, 0, [[0, 0], [.2, 0], [.42, .22], [.47, .45], [.4, .68], [.2, .8], [.2, .88], [.16, .88], [.14, .78], [0, .76]], 28); sprig(0, 3.35, 0, .95, 24);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at(s * 2.75, -3.05 + i * 2.03, -s * PI / 2, dchair); at(0, -5.75, 0, dchair); at(0, 5.75, PI, dchair); blk(-2.7, -5.6, 2.7, 5.6);
  });
  roof = 1; at(28.4, 43.6, PI / 2, () => { // ceiling from the photo: walnut arrow panel with light behind it, five-blade fan, three amber glass lamps at each end
    box('chev', -2.4, 10.5, -5.2, 2.4, 10.62, 5.2); for (const [a, b, c, d] of [[-2.5, -5.3, 2.5, -5.2], [-2.5, 5.2, 2.5, 5.3], [-2.5, -5.2, -2.4, 5.2], [2.4, -5.2, 2.5, 5.2]]) box('walnut', a, 10.46, b, c, 10.66, d); box('ceil', -2, 10.62, -4.8, 2, 11, 4.8); for (const [a, b, c, d] of [[-2.1, -4.9, 2.1, -4.8], [-2.1, 4.8, 2.1, 4.9], [-2.1, -4.8, -2, 4.8], [2, -4.8, 2.1, 4.8]]) box('warm', a, 10.72, b, c, 10.82, d);
    lathe('steel', 0, 10.12, 0, [[0, 0], [.1, 0], [.2, .1], [.24, .38], [0, .38]]); cyl('steel', 0, 9.2, 0, 10.2, .05); lathe('bronze', 0, 8.72, 0, [[0, 0], [.2, .02], [.36, .14], [.4, .28], [.3, .42], [.12, .52], [.07, .7], [0, .7]], 28); cyl('glow', 0, 8.7, 0, 8.73, .17, .17, 20);
    for (let i = 0; i < 5; i++) { const g = new THREE.ExtrudeGeometry((() => { const p = new THREE.Shape(); p.moveTo(.3, -.1); p.quadraticCurveTo(1.1, -.36, 2.05, -.24); p.quadraticCurveTo(2.3, -.12, 2.2, .1); p.quadraticCurveTo(1.2, .2, .3, .1); return p; })(), { depth: .035, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-PI / 2 + .16); tilt(0, 8.98, 0, 0, i * PI * .4 + .3, .03, () => add('lwal', g)); }
    for (const e of [-1, 1]) at(0, e * 3.75, 0, () => { cyl('black', 0, 10.4, 0, 10.5, .5, .5, 28); for (const [x, z, y] of [[-.27, -.1, 7.15], [.24, -.2, 7.6], [.06, .28, 6.75]]) { rod('black', [x, y + .72, z], [x, 10.42, z], .016, 5); cyl('black', x, y + .56, z, y + .76, .1, .07, 12); lathe('amberG', x, y, z, [[.2, 0], [.27, .06], [.29, .2], [.2, .38], [.13, .46], [.12, .58]], 20); ball('flame', x, y + .3, z, .055, 1.9, 10); } }); });
  for (const [a, b, c, d] of [[19.95, 36.65, 36.45, 36.83], [19.95, 50.17, 36.45, 50.35], [19.95, 36.83, 20.13, 50.17], [36.27, 36.83, 36.45, 50.17]]) box('walnut', a, 10.4, b, c, 10.74, d); for (const [a, b, c, d] of [[20.13, 36.83, 36.27, 36.88], [20.13, 50.12, 36.27, 50.17], [20.13, 36.88, 20.18, 50.12], [36.22, 36.88, 36.27, 50.12]]) box('warm', a, 10.7, b, c, 10.78, d); // walnut edge with warm light round the raised ceiling
  roof = 0; lights.push([24.65, 6.6, 43.6, 6], [32.15, 6.6, 43.6, 6], [28.4, 10.75, 40.6, 2], [28.4, 10.75, 46.6, 2]);
  curtain('z', 35.6, 41.6, 38.1, -1, .3, 7.9); at(24.5, 35.02, 0, () => frame(3.6, 2.4, 4.2)); at(38.08, 45.1, -PI / 2, washUnit); lights.push([36.6, 8.4, 45.1, 9]);
  for (const [x, z] of [[21.5, 38], [33.5, 38], [21.5, 45.5], [33.5, 47], [27.3, 39.6], [27.3, 48.3]]) light(x, z, 22); light(18.5, 55.4, 20); light(14.5, 41.7, 9, 8.2, 0);

  // ================= POOJA =================
  at(12.52, 37.12, PI / 2, () => { // plain light wall with seven Tanjore paintings, drawers with a cream top, wooden box ceiling
    box('pwall', -2.12, 0, 0, 2.12, 9, .03); box('pwall', 2.05, 0, 0, 2.1, 9, 5.2);
    box('taupeG', -2.08, 0, .03, 2.05, .28, 1.6); box('slatB', -2.1, .28, .03, 2.05, 2.06, 1.72); for (let i = 0; i < 3; i++) for (const [a, b] of [[.3, 1.12], [1.18, 2.02]]) box('taupeG', -2.09 + i * 1.383, a, 1.7, -.73 + i * 1.383, b, 1.78); box('quartz', -2.12, 2.06, .03, 2.05, 2.2, 1.9);
    const god = (x, y, w, h, a) => { for (const [p, q, u, v] of [[-w / 2 - .075, w / 2 + .075, y - .075, y], [-w / 2 - .075, w / 2 + .075, y + h, y + h + .075], [-w / 2 - .075, -w / 2, y, y + h], [w / 2, w / 2 + .075, y, y + h]]) box('black', x + p, u, .03, x + q, v, .15); picA('gods', x, y + h / 2, .08, w, h, a); };
    god(0, 3.1, 1.55, 2.27, [0, 0, .5333, 1]); for (const e of [0, 1]) for (let k = 0; k < 3; k++) god(e ? 1.5 : -1.5, 2.72 + (2 - k) * 1.17, .8, .93, [.5333 + e * .2333, 1 - (k + 1) / 3, .7667 + e * .2333, 1 - k / 3]);
    cyl('brass', -.5, 2.2, 1.05, 2.25, .42, .46, 28); for (const [x, z] of [[-.66, 1], [-.34, 1], [-.5, 1.22]]) lathe('brass', x, 2.25, z, [[0, 0], [.09, 0], [.13, .1], [.1, .16], [0, .14]], 14); lampBrass(-.5, 2.25, .8, .42); cyl('brass', .38, 2.2, 1.1, 2.23, .27, .29, 24); lampBrass(.38, 2.23, 1.1, .34);
    cyl('brass', 1.15, 2.2, .8, 2.75, .07, .07, 14); rbox('walnut', 1.35, 2.2, 1.1, 1.9, 2.36, 1.32, .03); for (let i = 0; i < 9; i++) ball(i % 3 ? 'flower' : 'flowerR', -1.5 + (i % 3) * .14, 2.24, .9 + Math.floor(i / 3) * .14, .075, .8, 6);
    roof = 1; box('teak', -2.12, 9.02, 0, 2.12, 9.1, 5.22); for (let i = 0; i <= 3; i++) { const x = -2.04 + i * 1.36, z = .08 + i * 1.69; box('teak', x - .08, 8.74, 0, x + .08, 9.03, 5.22); box('teak', -2.12, 8.745, z - .08, 2.12, 9.03, z + .08); } roof = 0;
    for (const [a, b, c, d] of [[-.58, 1.87, .58, 1.92], [-.58, 3.3, .58, 3.35], [-.58, 1.92, -.53, 3.3], [.53, 1.92, .58, 3.3]]) box('warm', a, 8.96, b, c, 9, d); ball('warm', 0, 8.93, 2.6, .12, 1, 12); for (const [x, z] of [[-1.36, .92], [1.36, .92], [-1.36, 4.3], [1.36, 4.3]]) cyl('glow', x, 8.99, z, 9.015, .1, .1, 14); blk(-2.05, 0, 2.05, 1.9); });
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
  at(.8, 30.9, PI / 2, () => { box('ash', -5.05, 0, -.02, 3.15, 5.4, .06); for (let i = 0; i < 9; i++) box('bronze', -5.05 + i * 1.02, 0, .06, -5.03 + i * 1.02, 5.4, .075); box('warm', -5.05, 5.4, -.02, 3.15, 5.45, .05); at(0, .06, 0, () => bedSoft(6, 6.6)); }); at(.8, 37.55, PI / 2, () => { // steel bureau, south-west corner, faces east
    rbox('beero', -1.55, .3, 0, 1.55, 6.6, 1.65, .05); box('iron', -1.5, 0, .1, 1.5, .3, 1.55); box('iron', -.015, .4, 1.64, .015, 6.5, 1.665); for (const x of [-1.42, .1]) for (const [a, b] of [[.5, 3.1], [3.3, 6.4]]) rbox('beero', x, a, 1.6, x + 1.32, b, 1.7, .04); box('steel', .16, 3.3, 1.7, .32, 3.9, 1.76); rod('steel', [.24, 3.25, 1.86], [.24, 3.95, 1.86], .035); cyl('steel', .24, 2.95, 1.72, 3.05, .06); blk(-1.55, 0, 1.55, 1.8); });
  at(11.72, 30.9, -PI / 2, () => { box('ash', -2.4, 1.3, 0, 2.4, 2, 1.2); for (const x of [-2.36, .02]) box('ivory', x, 1.34, 1.2, x + 2.34, 1.96, 1.24); box('black', -1.9, 3.3, 0, 1.9, 5.4, .1); pic('tv', 0, 4.35, .11, 3.7, 2); blk(-2.4, 0, 2.4, 1.2); });
  curtain('z', 22.7, 27.7, .8, 1, .3, 7.9, 'taupe'); lathe('taupe', 2.5, 0, 24.3, [[0, 0], [.72, 0], [.8, .12], [.8, 1.3], [.68, 1.45], [0, 1.5]], 30); for (let i = 0; i < 26; i++) { const t = i / 26 * PI * 2; rod('taupe', [2.5 + Math.cos(t) * .8, .06, 24.3 + Math.sin(t) * .8], [2.5 + Math.cos(t) * .8, 1.32, 24.3 + Math.sin(t) * .8], .055, 5); } blk(1.7, 23.5, 3.3, 25.1); light(4, 26.5, 17); light(8.7, 26.5, 17); light(4, 35, 17); light(8.7, 35, 17); flat('rugB', 1.6, 25.6, 9.4, 36, .02);
  at(4, 13.85, 0, () => sideCupboard(6.5, 7)); at(4, 21.9, PI, () => sideCupboard(6.5, 7)); // 6.5 ft each, four equal doors
  at(11.74, 17.875, -PI / 2, eastUnit); at(.76, 17.875, PI / 2, () => { rrect('warm', -1.4, .32, 1.4, 7.3, .85, .05); box('beigeC', -.9, 1, 0, .9, 6.6, .045); rrect('mirror', -1.32, .4, 1.32, 7.22, .77, .08); }); // full mirror in the middle of the west wall
  lights.push([2.2, 6.5, 17.9, 4]); lights.push([8.9, 5.5, 18.1, 5]);
  light(6.2, 17.8, 24);
  wetArea(.75, 7.1, 4.75, 13.1, 'z', 4.75, 7.13, 10.7); at(.78, 8.2, PI / 2, shower); at(6.4, 7.13, 0, wc); at(9.8, 7.13, 0, () => vanity(2.8)); light(3, 10, 14); light(8.5, 10, 16);

  // ================= MASTER BEDROOM (south-west, 11 x 17) and washroom 6 x 12: the same on both floors =================
  const masterRoom = cover => { box('clay', .75, 0, 52.75, .78, 11, 53.4); box('clay', .75, 0, 57.4, .78, H, 69.7); box('clay', .75, 0, 53.4, .78, 3, 57.4); box('clay', .75, 7, 53.4, .78, H, 57.4);
    at(.78, 61.9, PI / 2, () => flutes(8.9, 10.55)); at(.89, 61.9, PI / 2, () => bed(6, 6.6, cover)); at(6.25, 69.75, PI, () => wardrobe(11, 8.5, 2, 6, 'walnut', 2)); at(11.72, 61.6, -PI / 2, () => { flutes(5.6, 8.2); box('walnut', -2.8, 1.3, 0, 2.8, 2, 1.2); box('black', -1.9, 3.3, .1, 1.9, 5.4, .2); pic('tv', 0, 4.35, .21, 3.7, 2); blk(-2.8, 0, 2.8, 1.2); });
    curtain('z', 53.4, 57.4, .8, 1, .3, 7.9); at(7.7, 61, 0, () => flat('rugB', -1, -3, 1.2, 5, .02)); cove(1.35, 53.35, 11.15, 67.3); light(4, 56.5, 17); light(8.7, 56.5, 17); light(4, 64.5, 17); light(8.7, 64.5, 17); lights.push([1.9, 3.6, 57.7, 2], [1.9, 3.6, 66.1, 2]); };
  const masterBath = () => { wetArea(.75, 40, 6.77, 44, 'x', 44, .78, 4.2); at(3.6, 40.03, 0, shower); at(.78, 45.8, PI / 2, wc); at(.78, 49.7, PI / 2, () => vanity(3)); light(3.8, 42, 13); light(3.8, 48.5, 18); };
  masterRoom('rust'); masterBath();

  // ================= SMALL BEDROOM 11 x 11, bathroom 11 x 6: the same on both floors =================
  const smallRoom = cover => { box('blue', 12.5, 0, 58.75, 12.53, H, 69.75); at(12.53, 65, PI / 2, () => flutes(7.9, 10.55)); at(12.64, 65, PI / 2, () => bed(5.2, 6.4, cover)); at(15.4, 58.78, 0, () => wardrobe(5.6, 8, 1.9, 4, 'walnut')); curtain('x', 19.15, 23.2, 69.75, -1, .3, 7.9); cove(13.05, 59.3, 22.95, 69.2); light(16, 62, 16); light(20.5, 62, 16); light(18.3, 67, 16); };
  const smallBath = () => { at(30.22, 61, -PI / 2, wc); at(30.22, 63.95, -PI / 2, () => vanity(2.8)); at(27.25, 58.78, 0, () => { box('walnut', -1.6, .3, 0, 1.6, 7, 1); for (let i = 0; i < 2; i++) box('cream', -1.56 + i * 1.6, .35, 1, -.04 + i * 1.6, 6.95, 1.04); blk(-1.6, 0, 1.6, 1.1); }); wetArea(24.25, 65.75, 30.25, 69.75, 'x', 65.75, 27, 30.22); at(24.28, 68, PI / 2, shower); light(27.2, 62, 16); light(27.2, 67.6, 13); };
  smallRoom('indigo'); smallBath(); cove(1.35, 22.9, 11.15, 38.65); cove(19, 35.7, 37.4, 51.3);

  // ================= YOGA ROOM over the small bedroom: empty floor, mat rack, exercise side; its 11 x 6 bathroom is split into bathroom and steam bath =================
  const yogaRoom = () => {
    box('blue', 12.5, 0, 58.75, 12.53, H, 69.75); box('skirt', 12.53, 0, 58.75, 12.58, .33, 69.75); curtain('x', 19.15, 23.2, 69.75, -1, .3, 7.9); cove(13.05, 59.3, 22.95, 69.2); light(16, 62, 16); light(20.5, 62, 16); light(16, 67, 16); light(20.5, 67, 16);
    at(12.53, 64.6, PI / 2, () => { const ring = (mat, R, t, z) => { const g = new THREE.TorusGeometry(R, t, 10, 64); g.translate(0, 5.6, z); add(mat, g); }; ring('warm', 1.98, .05, .04); const g = new THREE.CircleGeometry(1.95, 64); g.translate(0, 5.6, .12); add('lotus', g); ring('walnut', 1.97, .085, .12); }); lights.push([13.3, 5.6, 64.6, 2.5]);
    // two mats on the open floor, facing east
    for (const [z, m] of [[63.1, 'matS'], [66.4, 'matT']]) { box(m, 14.6, .015, z - 1, 20.3, .045, z + 1); for (const [a, b, c, d] of [[14.75, z - .86, 20.15, z - .83], [14.75, z + .83, 20.15, z + .86], [14.75, z - .83, 14.78, z + .83], [20.12, z - .83, 20.15, z + .83]]) box('matL', a, .045, b, c, .048, d); }
    // small rack for yoga mats, south wall
    const roll = (x, y, z, L, m, q = .23) => { for (const [R, a, b, c] of [[q, 0, L, m], [q * .72, -.002, L + .004, 'matL'], [q * .6, -.004, L + .008, m], [q * .32, -.006, L + .012, 'matL'], [q * .2, -.008, L + .016, 'rubber']]) { const g = new THREE.CylinderGeometry(R, R, b, 22); g.rotateX(PI / 2); g.translate(x, y + q, z + a + (b - a) / 2 - (b - a - b) / 2); add(c, g); } };
    at(15.3, 69.72, PI, () => { const w = 1.75; for (const x of [-w, w - .1]) box('walnut', x, 0, 0, x + .1, 3.7, 1.25); for (const y of [.25, 1.35, 2.45, 3.6]) box('walnut', -w + .1, y, 0, w - .1, y + .1, 1.25); box('walnut', -w + .1, .35, 0, w - .1, 3.6, .05); box('warm', -w + .15, 3.55, .1, w - .15, 3.6, .16);
      ['matS', 'matT', 'matB', 'matS', 'matT'].forEach((m, i) => roll(-1.28 + i * .62, 2.55, .12, 1.12, m)); ['matB', 'matS', 'matT'].forEach((m, i) => roll(-1.28 + i * .52, 1.45, .12, 1.12, m)); roll(-1.02, 1.85, .12, 1.12, 'matL'); for (let i = 0; i < 4; i++) box('cork', .42 + (i % 2) * .56, 1.45 + (i >> 1) * .3, .3, .92 + (i % 2) * .56, 1.73 + (i >> 1) * .3, 1.1);
      for (let i = 0; i < 4; i++) rbox(['linen', 'matL', 'taupe', 'linen'][i], -1.5, .35 + i * .19, .15, -.2, .53 + i * .19, 1.15, .07); rbox('cork', .15, .35, .15, 1.5, 1.05, 1.1, .1); for (let i = 0; i < 3; i++) rbox(['linen', 'taupe', 'linen'][i], .25 + i * .4, .8, .3, .62 + i * .4, 1.18, .95, .08);
      vase('ceramic', -1.2, 3.7, .6, .6); sprig(-1.2, 4.3, .6, .5, 12); lampBrass(1.15, 3.7, .6, .42); blk(-w, 0, w, 1.3); });
    // exercise side, north wall: dumbbells on a two-step rack, kettlebells, gym ball, bands and rope on a wall board
    at(16, 58.78, 0, () => { const bell = (x, y, z, q, m) => { const g = new THREE.CylinderGeometry(.045, .045, .5, 10); g.rotateX(PI / 2); g.translate(x, y + q, z); add('steel', g); for (const e of [-1, 1]) { const h = new THREE.CylinderGeometry(q, q, .26, 6); h.rotateX(PI / 2); h.translate(x, y + q, z + e * .3); add(m, h); const c = new THREE.CylinderGeometry(q * .5, q * .5, .27, 16); c.rotateX(PI / 2); c.translate(x, y + q, z + e * .3); add('steel', c); } };
      for (const x of [-1.75, 1.65]) { box('black', x, 0, .1, x + .1, 2.3, .2); box('black', x, 0, .1, x + .1, .1, 1.4); rod('black', [x + .05, .05, 1.35], [x + .05, 2.2, .3], .05, 6); } for (const [y, z] of [[.75, .72], [1.75, .42]]) { box('black', -1.7, y - .1, z - .42, 1.7, y, z + .42); box('walnut', -1.72, y - .12, z + .42, 1.72, y + .06, z + .47); }
      for (let i = 0; i < 6; i++) { bell(-1.38 + i * .55, .75, .72, .2, 'rubber'); bell(-1.38 + i * .55, 1.75, .42, .15, ['matB', 'matB', 'matS', 'matS', 'matT', 'matT'][i]); }
      for (const [x, z, q, m] of [[2.35, .6, .3, 'rubber'], [3.0, .75, .26, 'matB'], [2.62, 1.35, .22, 'matT']]) { ball(m, x, q * .94, z, q, .95, 18); const g = new THREE.TorusGeometry(q * .62, q * .16, 8, 20, PI * 1.25); g.rotateZ(-PI * .125); g.translate(x, q * 1.95, z); add('rubber', g); }
      ball('gball', -2.45, 1.02, 1.15, 1.02, 1, 30); for (const y of [.5, .8, 1.22, 1.54]) { const q = Math.sqrt(1.02 ** 2 - (y - 1.02) ** 2), g = new THREE.TorusGeometry(q, .012, 5, 40); g.rotateX(PI / 2); g.translate(-2.45, y, 1.15); add('matL', g); }
      box('walnut', -1.75, 5.1, 0, 1.75, 5.55, .08); for (let i = 0; i < 5; i++) { const x = -1.4 + i * .7; rod('steel', [x, 5.32, .08], [x, 5.36, .4], .03, 8); if (i < 3) { const g = new THREE.TorusGeometry(.42, .035, 8, 28); g.scale(.45, 1.35, 1); g.translate(x, 4.78, .28); add(['matT', 'matS', 'matB'][i], g); } } for (const e of [-.08, .08]) { rod('rubber', [.7 + e, 5.34, .28], [.7 + e * 2.4, 3.6, .28], .018, 5); rod('walnut', [.7 + e * 2.4, 3.6, .28], [.7 + e * 2.4, 3.15, .28], .045, 8); } rbox('linen', 1.12, 3.7, .16, 1.68, 5.38, .3, .05);
      blk(-3.4, 0, 3.4, 1.6); });
    pot(22.5, 0, 68.8, .6, 1.2, 'potW'); plant('snake', 22.5, 1.05, 68.8, .9); blk(21.9, 68.2, 23.1, 69.4);
  };
  const yogaBath = () => { // bathroom 6 x 6'5" with the window; behind it the steam bath 6 x 4, entered through a glass door so the wet part stays inside
    at(30.22, 64.32, -PI / 2, () => vanity(1.9)); at(30.22, 66.2, -PI / 2, wc); wetArea(24.25, 67.1, 30.25, 69.75, 'x', 67.1, 27, 30.22); at(24.28, 68.5, PI / 2, shower); light(26.4, 65.2, 16); light(27.2, 68.4, 13);
    wall('x', 24.25, 30.25, 62.95, 63.3, [[25, 27, 0, 7]]); tileBath(24.25, 58.75, 30.25, 62.95, { s: [[25, 27, 0, 7]] }); tileBath(24.25, 63.3, 30.25, 69.75, { w: [[63.9, 66.4, 0, 7]], s: [[25.2, 28.8, 5, 7]], n: [[25, 27, 0, 7]] });
    for (const [a, b, c, d] of [[24.95, 25.05, 0, 7], [26.95, 27.05, 0, 7], [24.95, 27.05, 6.92, 7.02]]) box('black', a, c, 62.92, b, d, 63.35); box('granite', 24.95, 0, 62.9, 27.05, .05, 63.36);
    box('glass', 26.98, .1, 63.4, 27.03, 6.85, 65.2); for (const [y0, y1, z0, z1] of [[.06, .16, 63.36, 65.24], [6.8, 6.9, 63.36, 65.24], [.06, 6.9, 63.36, 63.44], [.06, 6.9, 65.16, 65.24]]) box('black', 26.96, y0, z0, 27.05, y1, z1); rod('walnut', [26.9, 2.9, 65], [26.9, 4.3, 65], .05, 8); blk(26.95, 63.35, 27.06, 65.25, 0, 7);
    // steam bath: low tiled ceiling, two-step wooden bench with light under it, steam outlet, control panel, bucket and towels
    roof = 1; box('bathTile', 24.25, 7.4, 58.75, 30.25, 7.5, 62.95); for (const [x, z] of [[25.6, 60], [27.25, 60], [28.9, 60], [25.6, 61.8], [27.25, 61.8], [28.9, 61.8]]) cyl('warm', x, 7.38, z, 7.4, .09, .09, 12); roof = 0; box('warm', 24.3, 7.22, 58.8, 30.2, 7.3, 58.86);
    box('bathTile', 24.28, 0, 58.78, 30.22, 1.32, 60.3); box('warm', 24.3, 1.25, 60.3, 30.2, 1.31, 60.36); for (let i = 0; i < 6; i++) box('lwal', 24.3, 1.36, 58.82 + i * .27, 30.2, 1.46, 59.04 + i * .27); for (let i = 0; i < 4; i++) box('lwal', 24.3, 2 + i * .32, 58.79, 30.2, 2.24 + i * .32, 58.87); blk(24.25, 58.75, 30.25, 60.4);
    box('steel', 30.1, .5, 61.4, 30.22, .95, 62.1); for (let i = 0; i < 4; i++) box('black', 30.07, .57 + i * .09, 61.48, 30.1, .61 + i * .09, 62.02); box('black', 30.14, 4, 61.5, 30.22, 4.75, 62.05); box('warm', 30.12, 4.42, 61.58, 30.14, 4.62, 61.97);
    lathe('walnut', 29.6, 1.46, 59.6, [[0, 0], [.3, 0], [.36, .6], [.32, .6], [.28, .06], [0, .06]], 20); for (const y of [1.6, 1.9]) cyl('brass', 29.6, y, 59.6, y + .05, .34, .345, 20); for (let i = 0; i < 3; i++) rbox(['linen', 'matL', 'linen'][i], 24.5, 1.46 + i * .17, 59, 25.5, 1.62 + i * .17, 59.8, .06);
    for (const [x, y, z, w, t] of [[29.2, 1.9, 61.7, 2.6, -.9], [28.2, 3.6, 61.4, 3.6, -.5], [26.6, 5.2, 60.8, 4.4, -.2]]) at(x, z, t, () => pic('mist', 0, y, 0, w, w)); // soft steam
    lights.push([27.2, 6.6, 60.9, 9], [27.2, .7, 60.9, 1.5]); };

  // ================= FIRST FLOOR: stair hall, two bedrooms with washrooms over the ground floor ones, open terrace =================
  storey(11.5, () => {
    // floors: same marble as below, a hair above the slab
    const y = .015; for (const [a, b, c, d] of [[19.15, 39.25, 30.25, 52], [16.15, 40, 19.15, 43.5], [12.5, 52, 23.5, 58], [.75, 52.75, 12.5, 69.75], [12.5, 58, 24.25, 69.75], [24.25, 52, 30.25, 58], [23.5, 52, 24.25, 58]]) flat('tile', a, b, c, d, y); flat('bathFloor', .75, 40, 6.77, 52.75, y); flat('bathFloor', 24.25, 58.75, 30.25, 69.75, y);
    floors.push([.4, -5.37, 47.6, 34.6, 0], [.4, 34.6, 41.35, 39.25, 0], [31, 39.25, 41.35, 70.1, 0], [.75, 40, 6.77, 52.75, 0], [.75, 52.75, 12.5, 69.75, 0], [12.5, 52, 30.25, 69.75, 0], [19.15, 39.25, 30.25, 52, 0]);
    // walls
    wall('z', 39.25, 70.5, 0, .75, [[46.2, 50.2, 5, 7], [53.4, 57.4, 3, 7]]); wall('x', .75, 30.25, 69.75, 70.5, [[19.15, 23.2, 3, 7], [25.2, 28.8, 5, 7]]); wall('x', .75, 30.25, 39.25, 40, [[8.6, 12.6, 4, 7.5], [24.3, 27.6, 0, 7]]); wall('z', 39.25, 70.5, 30.25, 31, [[42.6, 47.6, 3, 7]]);
    wall('z', 40, 52, 6.77, 7.16); wall('x', .75, 12.5, 52, 52.75, [[4.1, 6.65, 0, 7]]); wall('z', 52.75, 69.75, 11.75, 12.5, [[53.2, 56.2, 0, 7]]); wall('x', 12.5, 30.25, 58, 58.75, [[20, 23, 0, 7]]); wall('z', 52, 69.75, 23.5, 24.25, [[63.9, 66.4, 0, 7]]); wall('x', 24.25, 30.25, 52, 52.75, [[25.8, 28.8, 0, 7]]);
    tileBath(.75, 40, 6.77, 52, { s: [[4.1, 6.65, 0, 7]], w: [[46.2, 50.2, 5, 7]] });
    win('z', 46.2, 50.2, 0, .75, 5, 7); win('z', 53.4, 57.4, 0, .75, 3, 7); win('x', 19.15, 23.2, 69.75, 70.5, 3, 7); win('x', 25.2, 28.8, 69.75, 70.5, 5, 7); win('z', 42.6, 47.6, 30.25, 31, 3, 7, 3); win('x', 8.6, 12.6, 39.25, 40, 4, 7.5);
    door('x', 4.1, 6.65, 52, 52.75, 1, -1, 'walnut'); door('z', 53.2, 56.2, 11.75, 12.5, 0, -1, 'walnut'); door('x', 20, 23, 58, 58.75, 1, 1, 'walnut'); door('z', 63.9, 66.4, 23.5, 24.25, 1, -1, 'walnut');
    // double door to the terrace
    for (const [a, b, c, d] of [[24.3, 24.5, 0, 7], [27.4, 27.6, 0, 7], [24.3, 27.6, 6.8, 7]]) box('walnut', a, c, 39.19, b, d, 40.06); for (const e of [0, 1]) { const L = 1.35; hinged(e ? 27.32 : 24.58, 39.32, e ? PI : 0, e ? -PI / 2 : PI / 2, 25.95, 39.6, () => { box('glass', .1, .6, -.02, L - .1, 6.6, .02); for (const [a, b, c, d] of [[-.07, .12, .04, 6.76], [L - .19, L, .04, 6.76], [-.07, L, .04, .8], [-.07, L, 3.2, 3.4], [-.07, L, 6.5, 6.76]]) box('walnut', a, c, -.06, b, d, .06); for (const q of [-1, 1]) cyl('brass', L - .1, 2.8, q * .15, 4, .03, .03, 10); }); }
    // rooms, the same as below
    masterRoom('taupe'); masterBath(); yogaRoom(); yogaBath(); liftUnit();
    // stair hall
    at(30.22, 46.2, -PI / 2, () => sofa(3)); flat('rugB', 21.4, 42.2, 27.2, 50.4, .03); at(24.2, 46.2, 0, () => { cyl('walnut', 0, 1.2, 0, 1.38, 1.45, 1.45, 36); cyl('walnut', 0, .04, 0, 1.2, .8, .8, 30); books(-.9, 1.38, -.5, 3, 0); vase('ceramic', .45, 1.38, .3, .55); sprig(.45, 1.95, .3, .5, 9); blk(-1.4, -1.4, 1.4, 1.4); });
    at(21.75, 40, 0, () => { flutes(4.6, 10.9); box('walnut', -1.7, 5, .1, 1.7, 7.2, .18); pic('art', 0, 6.1, .19, 3.2, 2); }); curtain('z', 42.6, 47.6, 30.25, -1, .3, 7.9);
    at(17.2, 58, PI, () => { box('walnut', -2.4, 2.3, 0, 2.4, 2.75, 1.2); for (const x of [-2.2, 2.08]) box('walnut', x, 0, .1, x + .12, 2.3, 1.1); rrect('brass', -1.42, 3.7, 1.42, 7.4, .7, .02); rrect('mirror', -1.36, 3.76, 1.36, 7.34, .66, .035); vase('bronze', -1.7, 2.75, .6, .7); books(.9, 2.75, .3, 3, 0); vase('black', 1.9, 2.75, .6, .6); sprig(1.9, 3.35, .6, .5, 9); blk(-2.4, 0, 2.4, 1.2); }); pot(29.4, 0, 41, .55, 1.1, 'potW'); plant('snake', 29.4, .95, 41, .8);
    cove(19.8, 40.6, 29.7, 51.4); for (const [x, z] of [[22, 43.5], [27.3, 43.5], [22, 48.5], [27.3, 48.5]]) light(x, z, 16); light(15.5, 55, 15); light(20.5, 55, 15); light(10, 41, 7, 9.6, 0); for (const [x, r] of [[23.98, 0], [27.95, 0]]) sconce(x, 6, 40, r, 2);
    const q = (ax, a, b, f, d) => box2('skirt', ax, a, b, d > 0 ? f : f - .05, d > 0 ? f + .05 : f, 0, .33); q('x', 7.16, 19.4, 40, 1); q('x', 27.6, 30.25, 40, 1); q('z', 40, 52, 30.25, -1); q('x', 12.5, 20, 58, -1); q('z', 52, 58, 23.5, -1); q('z', 56.2, 58, 12.5, 1); q('x', 23.5, 25.8, 52, -1); q('x', 28.8, 30.25, 52, -1); q('z', 56.2, 58.8, 11.75, -1); q('x', 12.5, 20, 58.75, 1); q('z', 58.75, 63.9, 23.5, -1); q('z', 66.4, 69.75, 23.5, -1); q('x', 12.5, 23.5, 69.75, -1);
    // terrace side: shade beams on pillars, small table with chairs, pots
    for (const [a, c] of [[.4, 1.4], [11.6, 12.8], [29.9, 31]]) { box('wallOut', a, 0, 34.25, c, 9.1, 35); box('walnut', a - .04, 0, 34.21, c + .04, .9, 35.04); blk(a, 34.25, c, 35, 0, 9); }
    for (const [x, z, k] of [[2.6, 0, 'palm'], [2.6, 12, 'flower'], [2.6, 24, 'broad'], [45.4, 3, 'flower'], [45.4, 14, 'palm'], [45.4, 30, 'bush'], [38.9, 67.4, 'palm'], [38.9, 54, 'flower'], [15, -3.4, 'flower'], [31, -3.4, 'broad']]) { pot(x, 0, z, .85, 1.5, 'potW'); plant(k, x, 1.3, z, k === 'palm' ? 1.05 : .95); blk(x - .8, z - .8, x + .8, z + .8); }
    at(18, 36.9, 0, () => { cyl('walnut', 0, 2.2, 0, 2.38, 1.5, 1.5, 32); cyl('black', 0, .05, 0, 2.2, .1, .1, 12); cyl('black', 0, 0, 0, .08, .9, .9, 24); vase('ceramic', 0, 2.38, 0, .45); sprig(0, 2.8, 0, .4, 8); at(-2.9, 0, PI / 2, chair); at(2.9, 0, -PI / 2, chair); blk(-2.9, -1, 2.9, 1); });
    for (const x of [23.2, 28.7]) sconce(x, 6.2, 39.25, PI, 4); sconce(31, 6.2, 41.2, PI / 2, 4); sconce(31, 6.2, 60, PI / 2, 4); lights.push([18, 8.4, 36.8, 12], [6, 8.4, 36.8, 8]);
    // sun shades over the outside windows
    for (const [a, b, c, d] of [[-1.5, 45.8, 0, 50.6], [-1.5, 53, 0, 57.8], [18.8, 70.5, 23.6, 72], [24.8, 70.5, 29.2, 72], [33, 70.5, 39, 72], [31, 42.2, 32.6, 48]]) { box('wallOut', a, 7.35, b, c, 7.6, d); box('accent', a - .03, 7.6, b - .03, c + .03, 7.68, d + .03); }
    // roof with a glass top over the stair
    roof = 1; for (const [a, b, c, d] of [[0, 39.25, 7.16, 70.5], [7.16, 52, 31, 70.5], [19.15, 39.25, 31, 52], [7.16, 39.25, 19.15, 40]]) { ceilP('ceil', a, b, c, d, H); flat('terr', a, b, c, d, 11.5); }
    for (let x = 8; x < 19; x += 1.55) box('walnut', x, 10.4, 40, x + .22, H, 52); box('glass', 7.16, 11.5, 40, 19.15, 11.56, 52); for (const [a, b, c, d] of [[7.06, 40, 7.16, 52], [19.15, 40, 19.25, 52], [7.16, 39.9, 19.15, 40], [7.16, 52, 19.15, 52.1]]) box('wall', a, H, b, c, 11.75, d);
    for (const [a, b, c, d] of [[0, 39.25, 31, 39.65], [0, 70.1, 31, 70.5], [0, 39.65, .4, 70.1], [30.6, 39.65, 31, 70.1]]) edge(a, b, c, d, 13.2);
    box('wallOut', .4, 9.1, 34.25, 31, 9.8, 35); for (let x = 1; x < 30.6; x += 1.5) box('walnut', x, 9.8, 34, x + .4, 10.2, 39.25); box('walnut', .4, 9.4, 39, 31, 9.8, 39.25); roof = 0;
  });
  for (const [x, z, r] of [[35.25, 24.2, PI / 2], [47.4, 17.25, 0], [47.4, 34.2, PI]]) sconce(x, 6, z, r, 4); for (const [x, z] of [[13, -5], [30.2, -5]]) sconce(x + .6, 5.4, z, 0, 4);

  // ================= KITCHEN 10 x 17 =================
  // two parallel runs, 17 ft each. Handleless gloss cupboards, white quartz tops, light line under the top
  const run = (x0, x1, f, z0, z1) => { const b = f > 0 ? x0 : x1, q = f > 0 ? x1 : x0, X = (m, u, y0, v, y1, c, d) => box(m, Math.min(u, v), y0, c, Math.max(u, v), y1, d); X('black', b, .3, q - f * .08, 2.6, z0, z1); X('black', b, 0, q - f * .3, .3, z0, z1); X('black', b, 2.6, q - f * .15, 2.76, z0, z1); X('led', q - f * .15, 2.63, q - f * .08, 2.7, z0, z1); X('marbleW', b, 2.76, q + f * .08, 2.92, z0, z1); };
  const fronts = (x, f, z0, z1, n, rows) => { const w = (z1 - z0) / n; for (let i = 0; i < n; i++) for (const [a, b] of rows(i)) box('gloss', Math.min(x - f * .08, x), a, z0 + i * w + .006, Math.max(x - f * .08, x), b, z0 + (i + 1) * w - .006); }, tall = [[.33, 2.58]], two = [[.33, 1.4], [1.5, 2.58]], three = [[.33, 1.14], [1.24, 1.82], [1.92, 2.58]];
  // wall tiles
  { const T = 'marbleW', e = (a, b, y0, y1) => box(T, 40.96, y0, a, 41, y1, b), w = (a, b, y0, y1) => box(T, a, y0, 69.71, b, y1, 69.75); e(52.75, 55.5, 2.92, H); e(55.5, 58.5, 2.92, 3.5); e(55.5, 58.5, 7, H); e(58.5, 69.75, 2.92, H); w(31, 33.4, 2.92, H); w(33.4, 38.6, 7, H); w(38.6, 41, 2.92, H); box(T, 31, 2.92, 52.75, 31.04, H, 69.75); for (const y of [7.02, 9]) { box('skirt', 40.95, y, 58.5, 41, y + .012, 69.7); box('skirt', 31, y, 69.7, 41, y + .012, 69.75); box('skirt', 31.03, y, 52.8, 31.05, y + .012, 69.7); } }
  // ---- east side, left to right: vessel rack over a draining top, sink under the window, wall units, hob and chimney
  run(39, 41, -1, 52.76, 69.75); fronts(39, -1, 52.8, 55.7, 2, () => tall); fronts(39, -1, 55.7, 58.3, 2, () => tall); fronts(39, -1, 58.3, 63.9, 3, i => i === 1 ? three : two); fronts(39, -1, 63.9, 67.1, 2, () => two); fronts(39, -1, 67.1, 69.7, 1, () => tall);
  lights.push([39.4, 4.4, 60.8, 2.5], [39.4, 4.6, 65.5, 2.5], [39.6, 4.4, 54, 1.5]);
  box('steel', 39.3, 2.92, 52.95, 40.8, 2.955, 55.72); for (let i = 0; i < 11; i++) box('steel', 39.42 + i * .125, 2.955, 53.05, 39.45 + i * .125, 2.985, 55.72); for (const [a, b, c, d] of [[39.26, 52.92, 39.32, 55.72], [40.78, 52.92, 40.84, 55.72], [39.26, 52.92, 40.84, 52.98]]) box('steel', a, 2.92, b, c, 3.02, d); // ribbed draining top, falls to the sink
  for (const y of [4.3, 5.75]) { for (const x of [39.95, 40.9]) rod('steel', [x, y, 52.98], [x, y, 55.32], .03, 6); for (let i = 0; i < 17; i++) rod('steel', [39.95, y, 53.02 + i * .142], [40.9, y, 53.02 + i * .142], .014, 4); rod('steel', [39.95, y + .3, 52.98], [39.95, y + .3, 55.32], .02, 5); } for (const z of [52.98, 55.32]) for (const x of [39.95, 40.9]) rod('steel', [x, 4.2, z], [x, 6.9, z], .03, 6); // two-level wall rack
  for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(.42, .42, .035, 24); g.rotateX(PI / 2 - .12); g.translate(40.42, 6.2, 53.25 + i * .17); add(i % 3 ? 'steel' : 'ceramic', g); } for (let i = 0; i < 3; i++) lathe('steel', 40.4, 5.77, 54.98 - 0 * i, [[0, 0], [.2 - i * .04, 0], [.22 - i * .04, .5 + i * .06], [.19 - i * .04, .5 + i * .06], [0, .05]], 18); for (let i = 0; i < 3; i++) { const g = new THREE.SphereGeometry(.34 - i * .03, 20, 10, 0, PI * 2, 0, PI / 2); g.translate(40.42, 4.33, 53.45 + i * .72); add('steel', g); }
  box('iron', 39.35, 2.9, 55.75, 40.6, 2.935, 58.25); box('black', 39.43, 2.936, 55.83, 40.52, 2.942, 58.17); rod('black', [40.78, 2.92, 57], [40.78, 4, 57], .05, 10); rod('black', [40.78, 3.98, 57], [39.95, 3.98, 57], .045, 10); rod('black', [39.97, 3.98, 57], [39.97, 3.75, 57], .045, 10);
  // wall units: water purifier hidden in the first one, tap below it; storage above, open shelf for daily things below
  const glassUnit = (x, f, z0, z1, n, y0, y1) => { // smoked glass doors in thin black frames, shelves and warm light strips inside. x = wall face, f = into the room
    const X = (m, u, a, v, b, c, d) => box(m, Math.min(x + f * u, x + f * v), a, c, Math.max(x + f * u, x + f * v), b, d); X('amber', 0, y0, .05, y1, z0, z1); for (const y of [y0, (y0 + y1) / 2 - .02, y1 - .05]) X('black', 0, y, 1.14, y + .05, z0, z1); for (const z of [z0, z1 - .05]) X('black', 0, y0, 1.14, y1, z, z + .05);
    const w = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + i * w, b = a + w; X('smoke', 1.16, y0 + .06, 1.18, y1 - .06, a + .06, b - .06); for (const [p, t] of [[a + .005, a + .07], [b - .07, b - .005]]) X('black', 1.14, y0, 1.22, y1, p, t); for (const y of [y0, y1 - .07]) X('black', 1.14, y, 1.22, y + .07, a + .005, b - .005);
      X('warm', .06, y0 + .06, .1, y1 - .06, a + .2, a + .29); for (let j = 0; j < 4; j++) { const z = a + .52 + (j % 2) * .55, y = j < 2 ? y0 + .05 : (y0 + y1) / 2 + .03; lathe(['ceramic', 'brass', 'steel', 'ceramic'][(i + j) % 4], x + f * .6, y, z, j % 2 ? [[0, 0], [.17, 0], [.2, .4], [.17, .4], [0, .05]] : [[0, 0], [.14, 0], [.16, .42], [.1, .5], [0, .52]], 14); } }
    lights.push([x + f * .8, (y0 + y1) / 2, (z0 + z1) / 2, 1]); };
  glassUnit(40.96, -1, 60.45, 64.05, 2, 5.4, 7.1); box('gloss', 39.78, 7.12, 58.65, 41, 9.3, 64.05); for (let i = 0; i < 3; i++) box('gloss', 39.7, 7.14, 58.656 + i * 1.8, 39.78, 9.28, 60.444 + i * 1.8); box('gloss', 39.78, 4.5, 58.65, 41, 7.12, 60.43); box('gloss', 39.7, 4.5, 58.656, 39.78, 7.08, 60.425);
  box('black', 39.78, 4.5, 60.43, 41, 4.56, 64.05); box('black', 39.78, 4.5, 63.99, 41, 5.4, 64.05); box('led', 40.7, 5.35, 60.6, 40.78, 5.4, 63.9); box('warm', 39.9, 4.46, 58.8, 39.98, 4.5, 63.9);
  rod('steel', [40.5, 4.5, 59.55], [40.5, 4.1, 59.55], .05, 10); rod('steel', [40.5, 4.12, 59.55], [40.15, 4.12, 59.55], .035, 8); rod('steel', [40.16, 4.13, 59.55], [40.16, 3.98, 59.55], .035, 8); cyl('indigo', 40.5, 4.3, 59.55, 4.36, .075); lathe('glassF', 40.16, 2.92, 59.55, [[0, 0], [.13, 0], [.16, .5], [.14, .5], [.12, .04], [0, .04]], 18);
  for (let i = 0; i < 8; i++) lathe(['steel', 'brass', 'ceramic'][i % 3], 40.35, 4.57, 60.85 + i * .41, [[0, 0], [.15, 0], [.16, .42], [.1, .5], [.1, .56], [0, .58]], 14);
  box('glassDark', 39.4, 2.92, 64.35, 40.7, 2.98, 66.85); for (const [x, z] of [[40.05, 64.9], [39.8, 65.6], [40.05, 66.3]]) { cyl('black', x, 2.98, z, 3.06, .3); cyl('brass', x, 3.06, z, 3.09, .12); } lathe('steel', 40.05, 3.1, 64.9, [[0, 0], [.4, 0], [.43, .5], [.46, .5]]);
  box('black', 39.45, 5.75, 64.25, 40.95, 5.95, 66.95); box('black', 40.2, 5.95, 65.1, 40.95, 9.2, 66.1); box('led', 39.95, 5.735, 64.7, 40.01, 5.75, 66.5);
  for (let i = 0; i < 3; i++) lathe('steel', 40.3, 2.92, 67.65 + i * .62, [[0, 0], [.26, 0], [.26, .66 - i * .08], [.18, .7 - i * .08], [0, .74 - i * .08]]);
  // ---- west side: counter, oven tower, large double-door fridge in the middle, counter with a cutting board
  run(31, 33, 1, 52.76, 57.3); run(31, 33, 1, 63, 69.75); fronts(33.08 - .08, 1, 52.8, 57.3, 3, () => two); fronts(33, 1, 63, 69.7, 4, i => i ? tall : three); lights.push([32.8, 4.6, 55, 2], [32.8, 4.6, 66.2, 2]);
  box('gloss', 31, .3, 57.3, 32.92, 9.3, 59.6); box('black', 31, 0, 57.3, 32.7, .3, 63); for (const [a, b] of [[.33, 1.42], [1.46, 2.58], [6.62, 9.28]]) box('gloss', 32.92, a, 57.32, 33, b, 59.58); // tower
  for (const [a, b] of [[2.66, 4.62], [4.72, 6.5]]) { box('black', 32.9, a, 57.42, 33.02, b, 59.48); box('glassDark', 33.02, a + .12, 57.6, 33.04, b - .42, 59.3); rod('steel', [33.12, b - .28, 57.7], [33.12, b - .28, 59.2], .035, 8); for (const z of [57.75, 59.15]) box('steel', 33.02, b - .31, z - .03, 33.13, b - .25, z + .03); } box('warm', 33.02, 6.32, 58.25, 33.035, 6.44, 58.65);
  box('gloss', 31, 0, 59.6, 33, 9.3, 59.68); box('gloss', 31, 0, 62.92, 33, 9.3, 63); box('gloss', 31, 6.3, 59.68, 32.92, 9.3, 62.92); for (let i = 0; i < 2; i++) box('gloss', 32.92, 6.4, 59.7 + i * 1.61, 33, 9.28, 61.29 + i * 1.61);
  at(31.02, 61.3, PI / 2, () => { rbox('steel', -1.56, .1, .05, 1.56, 6.1, 2.3, .06); box('black', -.02, .2, 2.28, .02, 6, 2.32); for (const x of [-.2, .13]) box('iron', x, 2.2, 2.3, x + .07, 4.6, 2.42); box('glassDark', -1.1, 3.4, 2.3, -.5, 4.5, 2.32); });
  rbox('oak', 31.35, 2.92, 63.5, 32.75, 3.02, 65.3, .04); rbox('green', 31.7, 3.02, 63.85, 31.95, 3.2, 64.3, .08); for (let i = 0; i < 3; i++) ball('rust', 32.25, 3.16, 63.95 + i * .32, .15, .9, 10); rod('steel', [31.7, 3.05, 64.75], [32.35, 3.05, 64.95], .03, 6); box('black', 31.04, 4.05, 63.5, 31.12, 4.17, 65.3); for (let i = 0; i < 5; i++) { box('steel', 31.12, 3.45, 63.7 + i * .32, 31.15, 4.12, 63.82 + i * .32); }
  for (const y of [4.7, 5.9]) { box('black', 31.04, y, 65.8, 31.9, y + .1, 69.4); box('warm', 31.1, y - .03, 65.9, 31.16, y, 69.3); for (let i = 0; i < 6; i++) lathe(['ceramic', 'brass', 'steel'][(i + (y > 5)) % 3], 31.5, y + .1, 66.15 + i * .58, [[0, 0], [.17, 0], [.19, .45], [.12, .55], [.12, .62], [0, .64]], 14); }
  glassUnit(31.04, 1, 52.8, 57.28, 3, 5, 7.1); box('gloss', 31.04, 7.12, 52.8, 32.2, 9.3, 57.3); for (let i = 0; i < 3; i++) box('gloss', 32.2, 7.14, 52.806 + i * 1.5, 32.28, 9.28, 54.294 + i * 1.5); box('warm', 31.9, 4.96, 52.95, 31.98, 5, 57.2);
  lathe('steel', 31.8, 2.92, 53.7, [[0, 0], [.3, 0], [.3, .25], [.2, .3], [.24, .95], [.2, 1], [0, 1.02]], 20); box('black', 31.4, 2.92, 54.7, 32.3, 3.6, 55.9); box('steel', 31.55, 3.6, 54.85, 32.15, 3.62, 55.2); box('steel', 31.55, 3.6, 55.4, 32.15, 3.62, 55.75); pot(31.7, 2.92, 69.1, .25, .45, 'potW'); plant('bush', 31.7, 3.32, 69.1, .42);
  roof = 1; at(36, 60.6, 0, () => { cyl('black', 0, 9.75, 0, H, .05); cyl('black', 0, 9.45, 0, 9.75, .3, .22, 20); for (let i = 0; i < 3; i++) tilt(0, 9.6, 0, 0, i * PI * 2 / 3 + .5, 0, () => tilt(0, 0, 0, .14, 0, .03, () => rbox('black', .2, -.03, -.26, 2.5, .03, .26, .03))); }); roof = 0;
  blk(39, 52.8, 41, 69.75); blk(31, 52.8, 33, 69.75); blk(31, 59.6, 33.35, 63); light(35, 56, 13); light(37.6, 56, 11); light(35, 64, 13); light(37.6, 64, 11);

  // ================= OUTSIDE BUILDING: store, dining, outer kitchen =================
  const o = -1; { const wl = (...a) => wall(...a); const Hb = 9;
    flat('sitTile', 46.8, 39.25, 59.25, 70.5, o); floors.push([46.8, 39.25, 59.25, 70.5, o]); box('accent', 46.78, -1.5, 39.23, 59.27, -1.01, 70.52);
    // open thinnai dining (north, opposite the house's dining door), kitchen (middle), store (south)
    wl('z', 51, 69.75, 46.8, 47.5, [[55, 58.5, 2.4, 6], [65.4, 68, 3.2, 6]], o, 'wallOut', Hb); wl('z', 51, 69.75, 58.5, 59.25, [[55, 59, 2.2, 6]], o, 'wallOut', Hb); wl('x', 46.8, 59.25, 39.25, 40, [[47.7, 58.1, 2, 6.5]], o, 'wallOut', Hb);
    wl('x', 46.8, 59.25, 69.75, 70.5, [], o, 'wallOut', Hb); wl('x', 47.5, 58.5, 51, 51.75, [[51, 55, o, 6.3]], o, 'wallOut', Hb); wl('x', 47.5, 58.5, 62.75, 63.5, [[51.5, 54.5, o, 6.3]], o, 'wallOut', Hb);
    win('z', 55, 59, 58.5, 59.25, 2.2, 6); win('z', 55, 58.5, 46.8, 47.5, 2.4, 6); win('z', 65.4, 68, 46.8, 47.5, 3.2, 6); box('wallOut', 46.8, 7.9, 40, 47.5, Hb, 51); box('wallOut', 58.5, 7.9, 40, 59.25, Hb, 51);
    // white uPVC folding door, 4 ft, standing folded into the kitchen
    for (const x of [51, 54.88]) box('upvc', x, o, 51.1, x + .12, 6.3, 51.65); box('upvc', 51, 6.18, 51.1, 55, 6.3, 51.65);
    [[51.15, 51.37, -1.3], [51.41, 52.31, 1.3], [54.85, 51.37, Math.PI + 1.3], [54.59, 52.31, Math.PI - 1.3]].forEach(([x, z, a]) => at(x, z, a, () => { box('upvc', 0, .03, -.05, .98, 7.12, .05); box('glassF', .13, 3.2, -.06, .85, 6.95, .06); }, o));
    // thinnai: 1.5 ft high and 1.5 ft wide. West side leaves the way in opposite the dining door, east side has a sloping back rest
    const seat = (x0, z0, x1, z1) => { box('wallOut', x0 + .06, o, z0, x1 - .06, o + 1.38, z1); rbox('redOxide', x0, o + 1.36, z0, x1, o + 1.5, z1 + .03, .04); blk(x0, z0, x1, z1, o, 2); };
    seat(46.8, 40, 48.3, 47.4); seat(57.75, 40, 59.25, 51);
    for (let i = 0; i < 9; i++) { const z = 40.6 + i * 1.22; tilt(58.95, .45, z, 0, 0, -.17, () => box('walnut', -.05, 0, -.07, .05, 1.75, .07)); } tilt(59.2, 2.05, 45.5, 0, 0, -.17, () => box('walnut', -.09, 0, -5.45, .09, .24, 5.45)); tilt(59.04, 1.2, 45.5, 0, 0, -.17, () => box('walnut', -.06, 0, -5.45, .06, .22, 5.45)); blk(58.8, 40, 59.25, 51, o, 6);
    cyl('walnut', 47.15, o + 1.5, 47, 7.9, .26, .22, 16); cyl('granite', 47.15, o + 1.5, 47, .85, .36, .32, 16); box('walnut', 46.8, 7.65, 46.65, 47.5, 7.9, 47.35);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) { const x = 47.7 + i * .743, y = 2 + j * .75, s = (i + j) % 2; tilt(x + .37, y + .375, 39.62, 0, 0, s ? .785 : -.785, () => box('clay', -.52, -.06, -.12, .52, .06, .12)); }
    roof = 1; ceilP('ceil', 46.8, 39.25, 59.25, 70.5, Hb); flat('cream', 46.8, 38.7, 59.8, 71, Hb + .5); box('wallOut', 46.8, Hb, 38.7, 59.8, Hb + .02, 39.25); for (const [a, b, c, d] of [[46.8, 38.7, 59.8, 38.9], [41.75, 70.8, 59.8, 71], [46.8, 35, 47, 38.7], [59.6, 38.9, 59.8, 70.8]]) box('accent', a, Hb, b, c, Hb + .8, d);
    litBox(59.2, 59.86, 61.4, 50.9, 71.05, 1, 11.4, 62.2, { hole: [55, 59, 2.2, 6], cuts: [[51.4, 6.5, 62.2, 6.5], [54, 6.5, 58.4, 10.9]], rays: [[62, 7.4, 58.5, 10.9]], spots: [53.4, 60.6] });
    // concrete roof over the path between the house and this building
    ceilP('ceil', 41.75, 35, 46.8, 70.8, Hb); flat('cream', 41.75, 35, 46.8, 70.8, Hb + .5); box('wallOut', 41.75, Hb, 34.2, 47.2, 9.7, 35); box('wallOut', 41, Hb, 35, 41.75, H, 52);
    for (const z of [38.5, 45, 52, 59, 66]) { lights.push([44.3, 8.6, z, 13]); cyl('white', 44.3, Hb - .07, z, Hb, .36, .36, 20); const g = new THREE.CircleGeometry(.29, 20); g.rotateX(PI / 2); g.translate(44.3, Hb - .08, z); add('glow', g); }
    // small creeper hanging from the ceiling edge over the design wall
    for (const [c, w, n, L] of [[49.7, 1.1, 7, 3.6], [53.4, .8, 5, 2.7], [56.7, 1, 6, 3.9]]) {
      box('walnut', c - w, 8.35, 38.84, c + w, 8.8, 39.2); for (const x of [c - w + .1, c + w - .14]) box('iron', x, 8.8, 39, x + .04, Hb, 39.04);
      for (let i = 0; i < n; i++) { let x = c - w + .15 + i * (2 * w - .3) / (n - 1), y = 8.8, z = 38.86; const len = L * rnd(.5, 1), q = Math.ceil(len / .2); for (let k = 0; k < q; k++) { const x2 = x + rnd(-.05, .05), y2 = y - .2, z2 = k < 2 ? 38.8 : 38.82 + rnd(.06); rod('leaf3', [x, y, z], [x2, y2, z2], .014, 3); leafy(k % 3 ? 'leaf' : 'leaf2', x2, y2, z2, rnd(.24, .4), .2, -PI / 2 + (k % 2 ? 1 : -1) * rnd(.4, 1.3), -.1, 1); x = x2; y = y2; z = z2; } }
      for (let i = 0; i < 12; i++) leafy(i % 2 ? 'leaf' : 'leaf3', c - w + rnd(2 * w), 8.8, 39, rnd(.3, .5), .2, i * 2.4, .6, .8);
    } roof = 0;
    at(0, 0, 0, () => { // left (east): sink under the window, then the stove. Right (west): plain counter with storage below
      for (const [a, b, f] of [[56.5, 58.5, -1], [47.5, 49.5, 1]]) { const q = f > 0 ? b : a, n = 6, w = 10.9 / n; box('oak', a, .3, 51.8, b, 2.7, 62.7); box('black', a + .2, 0, 51.8, b - .2, .3, 62.7); box('granite', f > 0 ? a : a - .1, 2.7, 51.75, f > 0 ? b + .1 : b, 2.85, 62.75); for (let i = 0; i < n; i++) { const z = 51.82 + i * w; box('cream', Math.min(q, q + f * .06), .4, z + .02, Math.max(q, q + f * .06), 2.6, z + w - .02); box('brass', Math.min(q + f * .06, q + f * .12), 2.3, z + w / 2 - .27, Math.max(q + f * .06, q + f * .12), 2.37, z + w / 2 + .27); } }
      box('steel', 56.85, 2.83, 55.7, 58.05, 2.87, 58.1); box('iron', 56.97, 2.87, 55.82, 57.93, 2.875, 57.98); rod('steel', [58.25, 2.85, 56.9], [58.25, 3.9, 56.9], .045); rod('steel', [58.25, 3.88, 56.9], [57.5, 3.88, 56.9], .04); rod('steel', [57.52, 3.88, 56.9], [57.52, 3.68, 56.9], .04);
      box('glassDark', 56.85, 2.85, 59.7, 58.1, 2.93, 62.1); for (const z of [60.35, 61.45]) cyl('black', 57.5, 2.93, z, 3.02, .33); lathe('steel', 57.5, 3.02, 60.35, [[0, 0], [.55, 0], [.6, .8], [.63, .8]]); for (let i = 0; i < 3; i++) lathe(i ? 'steel' : 'pot', 48.2, 2.85, 60 + i * .85, [[0, 0], [.32, 0], [.36, .6], [.22, .75], [0, .8]]); for (let i = 0; i < 3; i++) box('steel', 57, 2.85 + i * .03, 52.4, 58.1, 2.87 + i * .03, 53.9); }, o);
    blk(56.4, 51.75, 58.5, 62.75, o, 2); blk(47.5, 51.75, 49.6, 62.75, o, 2);
    at(53, 44.4, 0, () => { rbox('walnut', -1.5, 2.3, -2.6, 1.5, 2.5, 2.6, .06); for (const x of [-1.3, 1.3]) for (const z of [-2.3, 2.3]) box('walnut', x - .1, 0, z - .1, x + .1, 2.3, z + .1); for (const s of [-1, 1]) { box('walnut', s * 2.2 - .5, 1.35, -2.4, s * 2.2 + .5, 1.5, 2.4); for (const z of [-2, 2]) box('walnut', s * 2.2 - .4, 0, z - .08, s * 2.2 + .4, 1.35, z + .08); } blk(-2.7, -2.6, 2.7, 2.6, o, 2); }, o);
    at(58.48, 66.65, -PI / 2, () => { for (let y = 0; y < 7; y += 1.7) box('oak', -3, y + .2, 0, 3, y + .3, 1.5); for (const x of [-3, 0, 2.9]) box('oak', x, 0, 0, x + .1, 7, 1.5); for (let i = 0; i < 9; i++) lathe(i % 3 ? 'steel' : 'pot', -2.5 + (i % 3) * .85 + (i > 5 ? 2.9 : 0), .3 + (i % 4) * 1.7, .75, [[0, 0], [.32, 0], [.34, .8], [.2, .95], [0, 1]]); blk(-3, 0, 3, 1.5, o, 2); }, o);
    for (const [x, z, p] of [[53, 42.5, 12], [53, 48.5, 14], [52.5, 57, 20], [52, 66.6, 14]]) lights.push([x, 8.6, z, p]); }

  // ---------- rooms for the menu ----------  view: x, z, look at x, y, z
  const rooms = [
    { id: 'gate', n: 'Road and gates', d: 'Car gate at the north-east corner, small gate facing the main door', v: [78.5, 16, 40, 4.6, 16.5], b: [60, -40, 120, 110] },
    { id: 'elev', n: 'Front elevation', d: 'One long white box over the sit-out and car parking, walnut and dark stone inside with hidden light; the outer kitchen wall has the same design', v: [94, 31, 48, 7, 33], b: [0, 0, 0, 0] },
    { id: 'parking', n: 'Car parking', d: "35'6\" x 22'3\", Honda City and Tata Curvv EV at true size", v: [45, 5.3, 33, 1.5, 5.3], b: [12.5, -6, 60, 16.5] },
    { id: 'sitout', n: 'Sit-out', d: "17' x 8', two old-style chairs, window 4' x 6', white floor with black granite steps", v: [51.6, 27.4, 38, 2, 24.2], b: [35.25, 16.5, 48, 35] },
    { id: 'front', n: 'Front yard', d: 'Open to the sky, from the gates to the pillars', v: [63.4, 14.6, 49, 4, 33], b: [48, 16.5, 60, 38] },
    { id: 'hall', n: 'Hall', d: "22' x 17', three walnut wood sofas, marble TV wall with lit shelves", v: [32.3, 19.4, 18, 2.6, 30.5], b: [12.5, 17.25, 35.2, 34.6] },
    { id: 'wwall', n: 'Hall west wall', d: 'White flowing lines with light at the sides, walnut panels', v: [24.5, 24.4, 12.6, 4.7, 26.8], b: [0, 0, 0, 0] },
    { id: 'basin', n: 'Dining wash', d: 'Black bowl on black marble, fluted wood unit, lit mirror', v: [35, 47.5, 38, 3.8, 44.6], b: [35.4, 42.4, 38.1, 47.8] },
    { id: 'dining', n: 'Dining', d: "20' x 17', 10-seat table, walnut ceiling panel, fan and amber glass lamps", v: [36.4, 36.4, 24, 4.9, 46.5], b: [18.1, 34.6, 38.1, 52] },
    { id: 'pooja', n: 'Pooja', d: "5'3\" x 4'3\", Murugan picture glass in the south wall, seven Tanjore paintings, wooden ceiling", v: [17.1, 35.9, 13, 3.9, 38.3], b: [12.5, 35, 21, 39.3] },
    { id: 'pdoor', n: 'Pooja door', d: 'Walnut double door with rounded top, clear glass, cow and lotus panels, cane, brass lotus handle', v: [24.6, 37.5, 17.9, 3.9, 37.1], b: [0, 0, 0, 0] },
    { id: 'garden', n: 'Stair garden', d: 'Second step becomes a thinnai with the plants, clear walkway to bedroom 3', v: [21.4, 43.4, 11, 3.6, 46.6], b: [7.16, 40, 19.15, 52] },
    { id: 'bed3', n: 'Bedroom 3', d: "17' x 11', bed and steel bureau face east", v: [10.6, 37.9, 2, 2.5, 28], b: [.75, 22.27, 11.75, 39.25] },
    { id: 'dress', n: 'Dressing room', d: "11' x 8', green 4-door cupboards on both sides, sit-down dressing table, full mirror on the opposite wall", v: [1.7, 17.9, 11.5, 4.3, 17.7], b: [.75, 13.85, 11.75, 22.2] },
    { id: 'dressw', n: 'Dressing room full mirror', d: 'Full mirror in the centre of the west wall, seen from the dressing table', v: [8.7, 17.9, 1, 3.7, 17.9], b: [0, 0, 0, 0] },
    { id: 'bath3', n: 'Bedroom 3 washroom', d: "Wet area 4' x 6', dry area 7' x 6'", v: [8.4, 12, 3.6, 2.4, 8], b: [.75, 7.1, 11.75, 13.8] },
    { id: 'master', n: 'Master bedroom', d: "11' x 17', full cupboard on the left wall", v: [10.7, 54, 3, 2.5, 65], b: [.75, 52.75, 12.4, 69.75] },
    { id: 'mbath', n: 'Master washroom', d: "Wet area 6' x 4', dry area 6' x 8'", v: [5.6, 51.2, 2.2, 2.8, 43.5], b: [.75, 40, 6.77, 52.7] },
    { id: 'small', n: 'Small bedroom', d: "11' x 11', bed faces east", v: [22.2, 61.6, 14, 2.6, 66.4], b: [12.5, 58.4, 23.9, 69.75] },
    { id: 'sbath', n: 'Small bedroom bathroom', d: "Wet area 6' x 4', dry area 6' x 7'", v: [26, 60.8, 28.4, 2.8, 68.5], b: [23.9, 58.75, 30.25, 69.75] },
    { id: 'lift', n: 'Lift', d: "6' x 5'3\", opens to the dining side", v: [23.4, 47.6, 27.6, 4, 52.4], b: [24, 50, 31, 52.6] },
    { id: 'kitchen', n: 'Kitchen', d: "10' x 17', sink, wall units and hob on the left; 5' window from 1' height", v: [35.7, 53.3, 37.6, 3.5, 66], b: [31, 52.3, 41, 69.75] },
    { id: 'kitchen2', n: 'Kitchen, fridge side', d: 'Counter with storage, oven, double-door fridge and cutting board', v: [37.9, 67.6, 32.2, 3.4, 59.5], b: [0, 0, 0, 0] },
    { id: 'wash', n: 'Washing stone', d: 'Beside the outer toilet, with the compound gap left open', v: [9, -1.6, 1.6, .6, -3], b: [-3, -6.5, 12.4, 6.8] },
    { id: 'otoilet', n: 'Outer toilet', d: 'Wet area on the far side, dry area at the door', v: [5.9, 2.6, 11, 2.8, 4.2], b: [4.87, 0, 12, 6.75] },
    { id: 'path', n: 'Covered path', d: 'Concrete roof between the house and the outer building', v: [44.4, 36.6, 44.6, 3, 60], b: [41.75, 35, 46.8, 70.5] },
    { id: 'thinnai', n: 'Thinnai dining', d: "Straight opposite the dining door, open with thinnai on both sides", v: [44.2, 50.7, 55, 1, 43.5], b: [46.8, 39, 60, 51.2] },
    { id: 'outer', n: 'Outer kitchen', d: "Centre entrance, sink and stove on the left, counter with storage on the right", v: [53, 52.9, 54, 1.4, 62], b: [47, 51.2, 59.3, 63] },
    { id: 'store', n: 'Outer store', d: "At the south end, centre entrance from the outer kitchen", v: [52.2, 64.2, 57, 2.2, 67.6], b: [47, 63, 59.3, 70.5] },
    // first floor (f: floor height)
    { id: 'fmaster', f: 11.5, n: 'First floor master bedroom', d: "11' x 17', same as the ground floor master, right above it", v: [10.7, 54, 3, 14, 65, 11.5], b: [.75, 52.75, 12.4, 69.75] },
    { id: 'fmbath', f: 11.5, n: 'First floor master washroom', d: "Wet area 6' x 4', dry area 6' x 8'", v: [5.6, 51.2, 2.2, 14.3, 43.5, 11.5], b: [.75, 40, 6.77, 52.7] },
    { id: 'fsmall', f: 11.5, n: 'Yoga room', d: "11' x 11', empty floor, mat rack, dumbbells and small exercise equipment", v: [22.6, 62.4, 14.6, 14.2, 64, 11.5], b: [12.5, 58.4, 23.9, 69.75] },
    { id: 'fsbath', f: 11.5, n: 'Yoga room bathroom', d: "6' x 6'5\", wash basin, toilet and shower, window outside", v: [25, 63.9, 29.2, 14.1, 67.6, 11.5], b: [23.9, 63.1, 30.25, 69.75] },
    { id: 'fsteam', f: 11.5, n: 'Steam bath', d: "6' x 4'2\", wooden bench, steam outlet, glass door from the bathroom", v: [25.6, 62.6, 28.4, 14.5, 59.2, 11.5], b: [23.9, 58.75, 30.25, 63.1] },
    { id: 'fhall', f: 11.5, n: 'First floor hall', d: "11' x 12', stair, lift, and door to the terrace", v: [20.3, 51.2, 25.6, 14.2, 42.6, 11.5], b: [7.16, 39.6, 31, 58.4] },
    { id: 'terrace', f: 11.5, n: 'Open terrace', d: 'Open to the sky, shade beams near the hall door', v: [33.5, 26, 20, 15, 40, 11.5], b: [0, -6, 48, 70.5] }
  ];
  // guided tour: legs are separated by a short fade. Each stop: x, z, look x,y,z, seconds to stay, room id
  const tour = [
    [[80, 14, 40, 5, 16.5, 3, 'gate'], [68, 19.2, 40, 4, 17, 1, 'gate'], [63.6, 18.9, 50, 4, 36, 3.5, 'front'], [56, 18.6, 30, 1.5, 3, 3, 'parking'], [49.5, 19.2, 38, 3.4, 21, .5, 'sitout'], [44.2, 20, 38.5, 2.6, 30, 3.5, 'sitout'], [37.4, 19.3, 30, 4, 20, 0, 'sitout'], [32.4, 19.7, 18, 2.6, 28, 4, 'hall'], [31.6, 26, 20, 3, 33, 3.5, 'hall'], [32.3, 34.6, 30, 3.4, 44, 0, 'hall'], [35.2, 40.6, 38.1, 3.9, 45.4, 3.5, 'basin'], [34, 37.2, 24, 2.6, 46, 4, 'dining'], [25, 37.1, 12, 3.9, 37.1, 3.5, 'pdoor'], [16.4, 36.7, 15, 3.2, 41, 4, 'pooja'], [20.4, 37, 15, 4, 42, 0, 'pooja'], [21.6, 42.6, 11, 4, 46, 4, 'garden'], [18.4, 42.9, 12.5, 14, 45.5, 3, 'garden'], [12.2, 42.9, 9.8, 4.5, 39, 0, 'garden'], [9.75, 42.4, 9, 4, 34, 0, 'garden'], [9.4, 37.7, 3, 2.6, 28, 4, 'bed3'], [9.4, 27.4, 10.2, 3.6, 14, 0, 'bed3'], [8.5, 24, 8.5, 3.6, 12, .5, 'dress'], [8.5, 18, 5, 3.8, 17.9, 0, 'dress'], [3, 17.9, 11.5, 4, 17.8, 5, 'dress'], [8.2, 17.9, 1, 3.8, 17.9, 3, 'dressw'], [8.5, 17.2, 8.5, 3.8, 10, 0, 'dress'], [8.5, 14.4, 8, 3.6, 8, 0, 'dress'], [8.4, 11.8, 3, 3.2, 9.2, 4, 'bath3']],
    [[21.4, 49.6, 20.5, 4, 58, .5, 'dining'], [21, 55.2, 14, 4, 54.8, 0, 'dining'], [13.8, 54.8, 6, 3.4, 57, 0, 'dining'], [10.2, 54.5, 2.6, 2.5, 63, 4, 'master'], [9.6, 58.6, 5, 4, 69, 3, 'master'], [9.6, 55, 5.4, 4, 50, 0, 'master'], [5.4, 54, 4.6, 4, 48, 0, 'master'], [5.4, 51, 2.4, 3, 43.6, 3.5, 'mbath']],
    [[21.4, 55, 21.4, 4, 64, 0, 'small'], [21.6, 60.4, 14, 2.6, 65.8, 4, 'small'], [22.2, 63.2, 28, 3.6, 63.2, 0, 'small'], [25.7, 63.1, 28.8, 2.8, 61, 2, 'sbath'], [26, 61.6, 28, 3, 69, 4, 'sbath']],
    [[23.2, 47.8, 27.6, 4, 52.4, 3.5, 'lift']],
    [[35.2, 49.6, 35.6, 4, 60, 0, 'dining'], [35.2, 54.4, 39.5, 3.4, 60.5, 4, 'kitchen'], [36, 60.6, 40, 4, 66.6, 3, 'kitchen'], [37.4, 66.6, 32, 3.4, 59.5, 4, 'kitchen2']],
    [[33.4, 50.2, 41, 3.6, 50.2, 0, 'dining'], [40.2, 50.2, 50, 3, 50, 0, 'outer'], [44.3, 50, 55, 1, 44, 3.5, 'thinnai'], [49.4, 49.2, 58.5, 1.4, 43, 4, 'thinnai'], [53, 49.4, 53, 2, 60, 0, 'thinnai'], [53, 53.7, 57.5, 1.8, 58.5, 4, 'outer'], [53, 57, 48, 1.8, 60.5, 2, 'outer'], [53, 61, 53, 3, 68, 0, 'outer'], [53, 64.8, 57, 2.2, 67, 2.5, 'store']],
    [[11.5, -1.4, 1.6, .6, -3, 4, 'wash']],
    // up the stair to the first floor. The last number is the height the stop stands on
    [[21.4, 50.2, 13, 4.5, 50, 1, 'garden'], [18.6, 50.2, 11, 6, 50, 0, 'garden', .5], [11.6, 50.2, 8, 9, 48, 0, 'garden', 4], [9.1, 48, 9, 12, 40, 0, 'garden', 5.5], [9.1, 43.9, 11, 14, 40.5, 0, 'garden', 7.5], [9.5, 41.8, 18, 15, 41.6, 0, 'fhall', 8.5], [11.8, 41.8, 22, 15.6, 42, 0, 'fhall', 9], [15.6, 41.8, 24, 15.6, 44, 0, 'fhall', 11], [21, 41.9, 28, 14, 48, 3.5, 'fhall', 11.5], [20.9, 50.6, 27, 15, 52.4, 3, 'fhall', 11.5], [21, 55, 14, 15.5, 54.8, 0, 'fhall', 11.5], [13.8, 54.8, 6, 14.9, 57, 0, 'fhall', 11.5], [10.2, 54.5, 2.6, 14, 63, 4, 'fmaster', 11.5], [9.6, 58.6, 5, 15.5, 69, 2.5, 'fmaster', 11.5], [9.6, 55, 5.4, 15.5, 50, 0, 'fmaster', 11.5], [5.4, 54, 4.6, 15.5, 48, 0, 'fmaster', 11.5], [5.4, 51, 2.4, 14.5, 43.6, 3.5, 'fmbath', 11.5]],
    [[21.4, 55, 21.4, 15.5, 64, 0, 'fsmall', 11.5], [21.6, 61.6, 14, 14.1, 60, 3, 'fsmall', 11.5], [21.2, 63.4, 13.4, 14.3, 67.6, 4, 'fsmall', 11.5], [22.2, 65.1, 28, 15.1, 65.1, 0, 'fsmall', 11.5], [25.8, 65.1, 29.2, 14.1, 67, 2, 'fsbath', 11.5], [26, 64.4, 27, 14.2, 59.5, 0, 'fsbath', 11.5], [26, 61.9, 28.6, 13.9, 59.2, 4, 'fsteam', 11.5]],
    [[21, 43, 26, 15.5, 38, .5, 'fhall', 11.5], [25.9, 41.6, 26, 15.5, 30, 0, 'fhall', 11.5], [25.9, 36.4, 30, 15, 10, 1, 'terrace', 11.5], [33.5, 26, 20, 15, 40, 4, 'terrace', 11.5], [40, 14, 80, 9, 16, 3, 'terrace', 11.5]]
  ];
  return { parts, doors, plan, fresh: ['elev', 'pdoor'], MAT, wave, blocks, floors, lights, rooms, tour, sun: [.62, .62, .3], eastX };
})();
