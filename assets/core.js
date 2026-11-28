/* Indira Furnish — shared catalogue engine: data, categories, search, wishlist, compare, recent, WhatsApp. */
(function () {
  'use strict';
  const C = window.IF_CONFIG;
  const IF = (window.IF = {});
  const CACHE_KEY = 'if_products_v2';
  const FRESH_MS = 5 * 60 * 1000;      // use cache without refresh
  const MAX_AGE_MS = 24 * 3600 * 1000; // show stale cache instantly, refresh in background
  const COLS = 'id,name,cat,sub,model,size,material,color,price,description,image_url,image_path,images,created_at';

  /* ---------------- helpers ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  IF.esc = esc;
  IF.$ = (s, r) => (r || document).querySelector(s);
  IF.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  IF.store = store;

  const titleCase = (s) => s.toLowerCase().replace(/(^|[\s\/(+-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  function tidy(s) {
    s = String(s || '').trim().replace(/\s+/g, ' ');
    if (!s) return '';
    if (s === s.toUpperCase() || s === s.toLowerCase()) s = titleCase(s);
    return s;
  }

  /* ---------------- categories (display clean-up only; database is untouched) ---------------- */
  const CAT_FIX = {
    'mattares': 'Mattress', 'mattress': 'Mattress', 'vistors': 'Visitor Chairs', 'visitors': 'Visitor Chairs',
    'rolling chair': 'Rolling Chairs', 'geeks': 'Rolling Chairs', 'pooja rack': 'Pooja Rack', 'tea table': 'Tea Table',
    'side tables': 'Side Tables', 'study table': 'Study Table', 'shoe rack': 'Shoe Rack', 'divan': 'Divan', 'interior': 'Interior',
    'trolley': 'Trolley', 'rack': 'Racks', 'cot / bed': 'Cots & Beds', 'wardrobe': 'Wardrobes', 'sofa': 'Sofas', 'chair': 'Chairs',
    'dining table': 'Dining Tables', 'dressing table': 'Dressing Tables', 'tv unit': 'TV Units', 'bookshelf': 'Bookshelves',
    'office furniture': 'Office Furniture', 'steel furniture': 'Steel Furniture', 'steel table': 'Steel Tables'
  };
  const SUB_FIX = {
    'platic table': 'Plastic Table', 'cupborad': 'Cupboard', 'geeks': 'Geeks Comfort', '3+1+1 seater': '3+1+1', 'steel bero': 'Steel Bero',
    'carving modal': 'Carving Model', 'glass modal': 'Glass Model', 'bell modal': 'Bell Model', 'kalasam modal': 'Kalasam Model', 'aarch model': 'Arch Model',
    'shoaron': 'Showroom Model', 'tv unit': 'TV Unit'
  };
  const catName = (c) => CAT_FIX[String(c || '').trim().toLowerCase()] || tidy(c) || 'Other';
  const subName = (s) => SUB_FIX[String(s || '').trim().toLowerCase()] || tidy(s);
  IF.catName = catName; IF.subName = subName;

  IF.DEPTS = [
    { id: 'steel', label: 'Steel Furniture', blurb: 'Beros, steel cots, racks & lockers' },
    { id: 'home', label: 'Home & Wooden', blurb: 'Cots, wardrobes, sofas & dining' },
    { id: 'office', label: 'Office & Seating', blurb: 'Rolling chairs, tables & workstations' },
    { id: 'interior', label: 'Interiors', blurb: 'Pooja units, TV units & cupboards' }
  ];
  function deptOf(cat, sub, material) {
    const c = String(cat || '').toLowerCase(), s = String(sub || '').toLowerCase(), m = String(material || '').toLowerCase();
    if (/steel/.test(c) || /steel/.test(s) || (/steel/.test(m) && /wardrobe|rack|cot|bed|table|locker/.test(c))) return 'steel';
    if (/office|rolling|vistor|visitor|geeks/.test(c) || /geeks/.test(s)) return 'office';
    if (/interior/.test(c)) return 'interior';
    return 'home';
  }
  IF.deptLabel = (id) => (IF.DEPTS.find((d) => d.id === id) || {}).label || '';

  const EMOJI = { 'Sofas': '🛋️', 'Cots & Beds': '🛏️', 'Wardrobes': '🚪', 'Chairs': '💺', 'Rolling Chairs': '💺', 'Dining Tables': '🍽️', 'Dressing Tables': '🪞', 'TV Units': '📺', 'Steel Furniture': '🗄️', 'Office Furniture': '🗂️', 'Pooja Rack': '🪔', 'Mattress': '🛏️' };
  IF.emoji = (cat) => EMOJI[cat] || '🪑';

  /* ---------------- brand (derived, not stored) ---------------- */
  function brandOf(p) {
    const t = (p.cat + ' ' + p.sub + ' ' + p.name).toLowerCase();
    if (/geeks/.test(t)) return 'Geeks Comfort';
    if (/wakefit/.test(t)) return 'Wakefit';
    return 'Indira';
  }

  /* ---------------- images ---------------- */
  function imagesOf(p) {
    let list = [];
    if (Array.isArray(p.images) && p.images.length) list = p.images.map((i) => (typeof i === 'string' ? { url: i } : i)).filter((i) => i && i.url);
    if (!list.length && p.image_url) list = [{ url: p.image_url, path: p.image_path || '' }];
    return list;
  }
  // Supabase on-the-fly resize. Falls back to the original file if the resize service fails.
  IF.img = function (url, w) {
    if (!url) return '';
    const marker = '/storage/v1/object/public/';
    if (url.indexOf(marker) < 0) return url;
    return url.replace(marker, '/storage/v1/render/image/public/') + (url.indexOf('?') < 0 ? '?' : '&') + 'width=' + w + '&quality=72&resize=contain';
  };
  IF.imgTag = function (url, alt, w, cls, eager) {
    if (!url) return '';
    const s = (x) => IF.img(url, x);
    return '<img class="' + (cls || '') + '" src="' + s(w) + '" srcset="' + s(Math.round(w * 0.66)) + ' ' + Math.round(w * 0.66) + 'w, ' + s(w) + ' ' + w + 'w, ' + s(w * 2) + ' ' + (w * 2) + 'w" sizes="(max-width:600px) 50vw, ' + w + 'px" alt="' + esc(alt) + '" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" onerror="this.onerror=null;this.removeAttribute(\'srcset\');this.src=\'' + esc(url) + '\'">';
  };

  /* ---------------- price / size ---------------- */
  IF.priceNum = (p) => { const n = parseFloat(String(p == null ? '' : p).replace(/[^\d.]/g, '')); return isFinite(n) && n > 0 ? n : null; };
  IF.money = (n) => (n == null ? '' : '₹' + Math.round(n).toLocaleString('en-IN'));
  // "78X36X18", "6x3x3", "78 X 72" -> numbers in inches. Values all <= 12 are taken as feet.
  function dimsOf(size) {
    if (!/\d\s*["'”″]?\s*(x|×|\*|by)\s*\d/i.test(String(size || ''))) return null;
    const nums = (String(size || '').match(/\d+(\.\d+)?/g) || []).map(Number);
    if (!nums.length) return null;
    const feet = Math.max.apply(null, nums) <= 12;
    return { raw: nums, inches: nums.map((n) => (feet ? n * 12 : n)), feet };
  }
  IF.dimsOf = dimsOf;
  IF.sizeText = function (size) {
    const d = dimsOf(size);
    if (!d) return tidy(size);
    const inch = d.inches.map((n) => Math.round(n)).join(' × ') + ' in';
    const ft = d.inches.map((n) => +(n / 12).toFixed(1)).join(' × ') + ' ft';
    return d.feet ? ft + '  (' + inch + ')' : inch + '  (' + ft + ')';
  };

  /* ---------------- search index ---------------- */
  const SYN = [
    ['bero', 'beero', 'biro', 'almirah', 'almari', 'almira', 'wardrobe', 'cupboard', 'locker'],
    ['cot', 'bed', 'khat', 'cots', 'beds'],
    ['sofa', 'couch', 'sofas', 'settee'],
    ['rolling', 'revolving', 'office chair', 'geeks', 'executive'],
    ['tv', 'television', 'tvunit'],
    ['pooja', 'puja', 'mandir', 'temple'],
    ['dining', 'dinning', 'dinner'],
    ['mattress', 'mattares', 'matress', 'wakefit'],
    ['visitor', 'vistors', 'visitors'],
    ['rack', 'shelf', 'racks', 'stand'],
    ['plastic', 'platic', 'pvc'],
    ['table', 'desk', 'tables'],
    ['steel', 'metal', 'iron'],
    ['wood', 'wooden', 'teak', 'ply', 'plywood'],
    ['dressing', 'dresser', 'mirror'],
    ['chair', 'chairs', 'seat'],
    ['king', 'kingsize'], ['queen', 'queensize'],
    ['door', 'doors']
  ];
  const SYN_MAP = {};
  SYN.forEach((g) => g.forEach((w) => { SYN_MAP[w] = g; }));
  const STOP = new Set(['with', 'for', 'and', 'the', 'of', 'size', 'price', 'rs', 'inr', 'model', 'type', 'a', 'an', 'to', 'me', 'show', 'want', 'need']);

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/["'”“″′]/g, ' ')
      .replace(/[×*]/g, 'x')
      .replace(/(\d)\s*(x|by)\s*(?=\d)/g, '$1x')
      .replace(/[₹,]/g, '')
      .replace(/(\d)\s*-\s*(?=\d)/g, '$1-')
      .replace(/[^a-z0-9.+x\s-]/g, ' ')
      .replace(/(^|\s)-+|-+(\s|$)/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function prep(p) {
    const cat = catName(p.cat), sub = subName(p.sub);
    const price = IF.priceNum(p.price);
    const imgs = imagesOf(p);
    const fields = {
      name: norm(p.name), model: norm(p.model), cat: norm(cat + ' ' + p.cat), sub: norm(sub + ' ' + p.sub),
      material: norm(p.material), color: norm(p.color), desc: norm(p.description), size: norm(p.size)
    };
    fields.compact = Object.values(fields).join(' ').replace(/\s+/g, '');
    const words = new Set(Object.values(fields).join(' ').split(' ').filter(Boolean));
    return Object.assign({}, p, {
      _cat: cat, _sub: sub, _dept: deptOf(p.cat, p.sub, p.material), _price: price, _imgs: imgs,
      _img: imgs[0] ? imgs[0].url : '', _dims: dimsOf(p.size), _brand: brandOf({ cat: cat, sub: sub, name: p.name || '' }),
      _f: fields, _words: Array.from(words), _t: Date.parse(p.created_at) || 0
    });
  }

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  /* Parse a customer query into text words, dimensions and price conditions. */
  function parseQuery(q) {
    let s = norm(q);
    const out = { words: [], dims: [], priceNear: null, priceMin: null, priceMax: null, raw: s };
    const unitFeet = /\b(ft|feet|foot)\b/.test(s), unitInch = /\b(in|inch|inches)\b/.test(s);
    s = s.replace(/\b(\d{1,2})\s*(doors?|seaters?|seats?|drawers?|shelf|shelves|tiers?|steps?|layers?)\b/g, (m, a, b) => a + b.replace(/s$/, ''));
    s = s.replace(/\b(ft|feet|foot|inch|inches|in)\b/g, ' ');
    // price ranges
    s = s.replace(/\b(\d{3,7})\s*(?:-|to)\s*(\d{3,7})\b/, (m, a, b) => { out.priceMin = +a; out.priceMax = +b; return ' '; });
    s = s.replace(/\b(?:under|below|less than|within|upto|up to|max)\s*(\d{3,7})\b/, (m, a) => { out.priceMax = +a; return ' '; });
    s = s.replace(/\b(?:above|over|more than|min|from)\s*(\d{3,7})\b/, (m, a) => { out.priceMin = +a; return ' '; });
    s.split(' ').filter(Boolean).forEach((tok) => {
      if (/^\d+(\.\d+)?(x\d+(\.\d+)?)+$/.test(tok)) {
        const nums = tok.split('x').map(Number);
        const feet = unitFeet || (!unitInch && Math.max.apply(null, nums) <= 12);
        out.dims.push(nums.map((n) => (feet ? n * 12 : n)));
      } else if (/^\d+(\.\d+)?$/.test(tok)) {
        const n = +tok;
        if (n >= 400) out.priceNear = n;                       // 15000 -> price
        else if (unitFeet) out.dims.push([n * 12]);            // 6 ft
        else if (n > 12) out.dims.push([n]);                   // 78 -> 78 inches
        // bare small numbers ("2", "3") are too ambiguous to require
      } else if (!STOP.has(tok) && tok.length > 1) {
        out.words.push(tok);
      }
    });
    return out;
  }
  IF.parseQuery = parseQuery;

  function wordScore(p, w) {
    const f = p._f;
    const variants = SYN_MAP[w] ? SYN_MAP[w] : [w];
    let best = 0;
    for (const v of variants) {
      const exact = v === w;
      const k = exact ? 1 : 0.8;
      if (f.name.indexOf(v) >= 0) best = Math.max(best, 10 * k);
      else if (f.model.indexOf(v) >= 0) best = Math.max(best, 9 * k);
      else if (f.cat.indexOf(v) >= 0 || f.sub.indexOf(v) >= 0) best = Math.max(best, 7 * k);
      else if (f.material.indexOf(v) >= 0 || f.color.indexOf(v) >= 0) best = Math.max(best, 5 * k);
      else if (f.desc.indexOf(v) >= 0 || f.size.indexOf(v) >= 0) best = Math.max(best, 3 * k);
      else if (/\d/.test(v) && f.compact.indexOf(v) >= 0) best = Math.max(best, 6 * k);
    }
    if (best) return best;
    if (w.length >= 4) { // typo tolerance: "wardorbe", "sofaa"
      const max = w.length >= 7 ? 2 : 1;
      for (const pw of p._words) if (pw.length >= 3 && lev(w, pw, max) <= max) return 4;
    }
    return 0;
  }
  function dimScore(p, qd) {
    if (!p._dims) return 0;
    const have = p._dims.inches;
    // every query number must be found among the product's dimensions (±2 in), in any order
    const used = new Set();
    for (const n of qd) {
      const i = have.findIndex((h, idx) => !used.has(idx) && Math.abs(h - n) <= 2);
      if (i < 0) return 0;
      used.add(i);
    }
    return 8;
  }
  function priceScore(p, q) {
    const pr = p._price;
    if (q.priceMin != null || q.priceMax != null) {
      if (pr == null) return -1;
      if (q.priceMin != null && pr < q.priceMin) return -1;
      if (q.priceMax != null && pr > q.priceMax) return -1;
    }
    if (q.priceNear != null) {
      if (pr == null) return 0;
      const d = Math.abs(pr - q.priceNear) / q.priceNear;
      if (d <= 0.02) return 10;
      if (d <= 0.15) return 6 - d * 20;
      return 0;
    }
    return 1;
  }

  /* Returns {list, mode}. mode: 'all' | 'exact' | 'close' | 'none' */
  IF.search = function (products, query) {
    const q = parseQuery(query || '');
    const crit = q.words.length + q.dims.length + (q.priceNear != null ? 1 : 0);
    const hasRange = q.priceMin != null || q.priceMax != null;
    if (!crit && !hasRange) return { list: products.slice(), mode: 'all', q: q };
    const scored = [];
    for (const p of products) {
      const ps = priceScore(p, q);
      if (ps < 0) continue;
      let hits = 0, score = 0;
      for (const w of q.words) { const s = wordScore(p, w); if (s) { hits++; score += s; } }
      for (const d of q.dims) { const s = dimScore(p, d); if (s) { hits++; score += s; } }
      if (q.priceNear != null) { if (ps > 0) { hits++; score += ps; } }
      scored.push({ p: p, hits: hits, score: score });
    }
    if (!crit) return { list: scored.map((x) => x.p), mode: 'exact', q: q };
    const rank = (a, b) => b.score - a.score || b.p._t - a.p._t;
    const exact = scored.filter((x) => x.hits === crit).sort(rank);
    if (exact.length) return { list: exact.map((x) => x.p), mode: 'exact', q: q };
    const need = Math.max(1, Math.ceil(crit / 2));
    const close = scored.filter((x) => x.hits >= need).sort((a, b) => b.hits - a.hits || rank(a, b));
    if (close.length) return { list: close.map((x) => x.p), mode: 'close', q: q };
    return { list: [], mode: 'none', q: q };
  };

  /* ---------------- data loading ---------------- */
  let mem = null;
  async function fetchAll() {
    const r = await fetch(C.supabaseUrl + '/rest/v1/products?select=' + COLS + '&order=created_at.desc', {
      headers: { apikey: C.supabaseKey, Authorization: 'Bearer ' + C.supabaseKey }
    });
    if (!r.ok) throw new Error('Could not load products (' + r.status + ')');
    const rows = await r.json();
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), rows: rows })); } catch (e) {}
    return rows;
  }
  // Calls onData(products) once from cache (instant) and again if the network copy differs.
  IF.loadProducts = function (onData) {
    if (mem) { onData(mem, 'mem'); return Promise.resolve(mem); }
    const cached = store.get(CACHE_KEY, null);
    let usedCache = false;
    if (cached && cached.rows && Date.now() - cached.t < MAX_AGE_MS) {
      mem = cached.rows.map(prep); usedCache = true; onData(mem, 'cache');
      if (Date.now() - cached.t < FRESH_MS) return Promise.resolve(mem);
    }
    return fetchAll().then((rows) => {
      const sig = (a) => a.length + '|' + a.map((r) => r.id + (r.price || '') + (r.name || '') + JSON.stringify(r.images || '').length).join(',');
      if (usedCache && sig(rows) === sig(cached.rows)) return mem;
      mem = rows.map(prep); onData(mem, 'net'); return mem;
    }).catch((e) => { if (!usedCache) throw e; return mem; });
  };
  IF.resetCache = () => { mem = null; };
  IF.getProduct = async function (id) {
    const cached = store.get(CACHE_KEY, null);
    if (cached && cached.rows) { const f = cached.rows.find((r) => r.id === id); if (f) return prep(f); }
    const r = await fetch(C.supabaseUrl + '/rest/v1/products?select=' + COLS + '&id=eq.' + encodeURIComponent(id), { headers: { apikey: C.supabaseKey, Authorization: 'Bearer ' + C.supabaseKey } });
    const rows = r.ok ? await r.json() : [];
    return rows[0] ? prep(rows[0]) : null;
  };

  /* ---------------- wishlist / recent / compare ---------------- */
  function listStore(key, max) {
    return {
      all: () => store.get(key, []),
      has: (id) => store.get(key, []).indexOf(id) >= 0,
      toggle(id) { let a = store.get(key, []); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else { a.unshift(id); if (max) a = a.slice(0, max); } store.set(key, a); IF.emit(key); return i < 0; },
      add(id) { let a = store.get(key, []).filter((x) => x !== id); a.unshift(id); if (max) a = a.slice(0, max); store.set(key, a); IF.emit(key); },
      remove(id) { store.set(key, store.get(key, []).filter((x) => x !== id)); IF.emit(key); },
      clear() { store.set(key, []); IF.emit(key); }
    };
  }
  IF.wish = listStore('if_wish', 0);
  IF.recent = listStore('if_recent', 12);
  IF.compare = listStore('if_compare', 3);
  const subs = {};
  IF.on = (k, fn) => { (subs[k] = subs[k] || []).push(fn); };
  IF.emit = (k) => (subs[k] || []).forEach((fn) => fn());

  /* ---------------- links & WhatsApp ---------------- */
  IF.productUrl = (p) => '/product/?id=' + encodeURIComponent(p.id);
  IF.absUrl = (path) => location.origin + path;
  IF.waLink = function (text) {
    const n = String(C.whatsapp || '').replace(/\D/g, '');
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
  };
  IF.waShareLink = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);
  IF.enquiryText = function (p) {
    const bits = [p.name, p.model ? 'Model ' + p.model : '', p.size ? 'Size ' + p.size : '', p._price ? IF.money(p._price) : ''].filter(Boolean).join(' · ');
    return 'Hello Indira Furnish, I am interested in: ' + bits + '\n' + IF.absUrl(IF.productUrl(p));
  };

  /* ---------------- toast ---------------- */
  IF.toast = function (msg) {
    let t = IF.$('#if-toast');
    if (!t) { t = document.createElement('div'); t.id = 'if-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
  };

  /* ---------------- shared UI: header, wishlist badge, compare bar ---------------- */
  IF.ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.4 5 5.1-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.5 2.5 0 0 0 1.7-1.2 2 2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3z"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16a3 3 0 0 0-2.3 1.1l-6.9-3.5a3 3 0 0 0 0-1.2l6.9-3.5A3 3 0 1 0 15 7l-6.9 3.5a3 3 0 1 0 0 3L15 17a3 3 0 1 0 3-1z"/></svg>',
    compare: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5v2h2V1h-2v2zm0 15H5l5-6v6zm9-15h-5v2h5v13l-5-6v9h5a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z"/></svg>'
  };

  function updateBadges() {
    const n = IF.wish.all().length;
    IF.$$('[data-wish-count]').forEach((el) => { el.textContent = n; el.hidden = !n; });
  }
  IF.on('if_wish', updateBadges);

  /* Compare bar + modal (needs product list to resolve ids) */
  IF.initCompare = function (getProducts) {
    let bar = IF.$('#cmp-bar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'cmp-bar'; bar.className = 'cmp-bar'; bar.hidden = true;
      bar.innerHTML = '<div class="cmp-thumbs"></div><div class="cmp-txt"></div><button class="btn btn-dark btn-sm" data-cmp-open>Compare</button><button class="icon-btn" data-cmp-clear aria-label="Clear compare">' + IF.ICON.close + '</button>';
      document.body.appendChild(bar);
      bar.addEventListener('click', (e) => {
        if (e.target.closest('[data-cmp-clear]')) IF.compare.clear();
        if (e.target.closest('[data-cmp-open]')) openCompare(getProducts());
      });
    }
    const render = () => {
      const ids = IF.compare.all(); const all = getProducts() || [];
      const items = ids.map((id) => all.find((p) => p.id === id)).filter(Boolean);
      bar.hidden = !items.length;
      document.body.classList.toggle('has-cmp', !!items.length);
      bar.querySelector('.cmp-thumbs').innerHTML = items.map((p) => '<span class="cmp-th">' + (p._img ? '<img src="' + IF.img(p._img, 96) + '" alt="">' : '') + '</span>').join('');
      bar.querySelector('.cmp-txt').textContent = items.length === 1 ? '1 product — add 1 or 2 more' : items.length + ' products selected';
      IF.$$('[data-compare]').forEach((b) => b.classList.toggle('on', IF.compare.has(b.dataset.compare)));
    };
    IF.on('if_compare', render); render();
    return render;
  };
  function openCompare(all) {
    const items = IF.compare.all().map((id) => (all || []).find((p) => p.id === id)).filter(Boolean);
    if (!items.length) return;
    const rows = [
      ['Price', (p) => (p._price ? IF.money(p._price) : 'On request')],
      ['Category', (p) => esc(p._cat + (p._sub ? ' · ' + p._sub : ''))],
      ['Model', (p) => esc(p.model || '—')],
      ['Size', (p) => esc(p.size ? IF.sizeText(p.size) : '—')],
      ['Material', (p) => esc(tidy(p.material) || '—')],
      ['Colour', (p) => esc(tidy(p.color) || '—')],
      ['Brand', (p) => esc(p._brand)]
    ];
    const html = '<div class="cmp-grid" style="--n:' + items.length + '"><div></div>' +
      items.map((p) => '<a class="cmp-head" href="' + IF.productUrl(p) + '">' + (p._img ? IF.imgTag(p._img, p.name, 300, 'cmp-img') : '<div class="ph">' + IF.emoji(p._cat) + '</div>') + '<strong>' + esc(p.name) + '</strong></a>').join('') +
      rows.map((r) => '<div class="cmp-lbl">' + r[0] + '</div>' + items.map((p) => '<div class="cmp-val">' + r[1](p) + '</div>').join('')).join('') +
      '<div></div>' + items.map((p) => '<div class="cmp-val"><a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + IF.waLink(IF.enquiryText(p)) + '">' + IF.ICON.wa + ' Enquire</a></div>').join('') + '</div>';
    IF.modal('Compare products', html, 'wide');
  }

  IF.modal = function (title, html, size) {
    const m = document.createElement('div');
    m.className = 'modal-ovl';
    m.innerHTML = '<div class="modal ' + (size || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="modal-hd"><h3>' + esc(title) + '</h3><button class="icon-btn" data-close aria-label="Close">' + IF.ICON.close + '</button></div><div class="modal-bd">' + html + '</div></div>';
    const close = () => { m.classList.remove('open'); document.body.classList.remove('no-scroll'); setTimeout(() => m.remove(), 200); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(m); document.body.classList.add('no-scroll');
    requestAnimationFrame(() => m.classList.add('open'));
    return { el: m, close: close };
  };

  /* Quick enquiry form -> WhatsApp */
  IF.enquiryForm = function (p) {
    const html = '<form class="enq" novalidate>' +
      (p ? '<div class="enq-prod">' + (p._img ? '<img src="' + IF.img(p._img, 120) + '" alt="">' : '') + '<div><strong>' + esc(p.name) + '</strong><span>' + esc([p.model, p._price ? IF.money(p._price) : ''].filter(Boolean).join(' · ')) + '</span></div></div>' : '') +
      '<label>Your name<input name="n" required autocomplete="name"></label>' +
      '<label>Phone<input name="ph" type="tel" inputmode="tel" autocomplete="tel" required></label>' +
      '<label>Town / area<input name="t" autocomplete="address-level2"></label>' +
      '<label>Message<textarea name="m" rows="3">' + (p ? 'Please share price, sizes and availability.' : '') + '</textarea></label>' +
      '<button class="btn btn-wa" type="submit">' + IF.ICON.wa + ' Send on WhatsApp</button><p class="muted small">Opens WhatsApp with your details filled in.</p></form>';
    const md = IF.modal(p ? 'Quick enquiry' : 'Send us an enquiry', html);
    md.el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      if (!f.n.value.trim() || !f.ph.value.trim()) { IF.toast('Please enter your name and phone'); return; }
      const txt = (p ? IF.enquiryText(p) : 'Hello Indira Furnish,') + '\n\nName: ' + f.n.value.trim() + '\nPhone: ' + f.ph.value.trim() + (f.t.value.trim() ? '\nArea: ' + f.t.value.trim() : '') + (f.m.value.trim() ? '\n' + f.m.value.trim() : '');
      window.open(IF.waLink(txt), '_blank', 'noopener');
      md.close();
    });
  };

  /* Share */
  IF.share = async function (p) {
    const url = IF.absUrl(IF.productUrl(p));
    const text = p.name + (p._price ? ' — ' + IF.money(p._price) : '') + ' | Indira Furnish';
    if (navigator.share) { try { await navigator.share({ title: p.name, text: text, url: url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    IF.modal('Share this product', '<div class="share-opts"><a class="btn btn-wa" target="_blank" rel="noopener" href="' + IF.waShareLink(text + '\n' + url) + '">' + IF.ICON.wa + ' Share on WhatsApp</a><button class="btn btn-line" data-copy>Copy link</button></div><p class="muted small share-url">' + esc(url) + '</p>')
      .el.querySelector('[data-copy]').addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(url).then(() => IF.toast('Link copied')); });
  };

  /* Header behaviour: mobile drawer, scroll shadow, active link, wish badge */
  IF.initHeader = function () {
    const hdr = IF.$('.site-hdr');
    if (!hdr) return;
    const burger = IF.$('[data-menu]'), drawer = IF.$('.drawer');
    if (burger && drawer) {
      const set = (o) => { drawer.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); document.body.classList.toggle('no-scroll', o); };
      burger.addEventListener('click', () => set(!drawer.classList.contains('open')));
      drawer.addEventListener('click', (e) => { if (e.target === drawer || e.target.closest('a')) set(false); });
    }
    const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    IF.$$('[data-dd]').forEach((dd) => {
      const btn = dd.querySelector('button');
      btn.addEventListener('click', (e) => { e.stopPropagation(); dd.classList.toggle('open'); btn.setAttribute('aria-expanded', dd.classList.contains('open')); });
      document.addEventListener('click', () => { dd.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); });
    });
    const pg = document.body.dataset.page; IF.$$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === pg));
    const yr = IF.$('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
    IF.$$('[data-wa-general]').forEach((a) => { a.href = IF.waLink('Hello Indira Furnish, I would like to know more about your furniture.'); });
    updateBadges();
  };


  /* ---------------- product card ---------------- */
  IF.card = function (p, i) {
    const url = IF.productUrl(p), wish = IF.wish.has(p.id), cmp = IF.compare.has(p.id);
    const alt = p._imgs[1] ? p._imgs[1].url : '';
    const media = p._img
      ? IF.imgTag(p._img, p.name, 420, 'main', i < 4) + (alt ? IF.imgTag(alt, '', 420, 'alt') : '')
      : '<div class="ph">' + IF.emoji(p._cat) + '</div>';
    const desc = p.description ? esc(p.description) : esc([p._sub, tidy(p.material), p.size ? IF.sizeText(p.size).split('  ')[0] : ''].filter(Boolean).join(' · '));
    return '<article class="card">' +
      '<a class="card-media' + (alt ? ' has-alt' : '') + '" href="' + url + '" aria-label="' + esc(p.name) + '">' + media +
      (p._imgs.length > 1 ? '<span class="card-tag">' + p._imgs.length + ' photos</span>' : '') + '</a>' +
      '<div class="card-acts"><button data-wish="' + p.id + '" class="' + (wish ? 'on' : '') + '" aria-label="Save to wishlist" aria-pressed="' + wish + '">' + IF.ICON.heart + '</button>' +
      '<button data-compare="' + p.id + '" class="' + (cmp ? 'on' : '') + '" aria-label="Add to compare" title="Compare">' + IF.ICON.compare + '</button></div>' +
      '<div class="card-body"><div class="card-cat">' + esc(p._cat) + '</div>' +
      '<h3 class="card-name"><a href="' + url + '">' + esc(p.name || 'Untitled') + '</a></h3>' +
      '<p class="card-desc">' + desc + '</p>' +
      '<div class="card-foot">' + (p._price ? '<span class="price">' + IF.money(p._price) + '</span>' : '<span class="price na">Price on request</span>') +
      '<div class="card-btns"><a class="v" href="' + url + '">View details</a><a class="w" href="' + IF.waLink(IF.enquiryText(p)) + '" target="_blank" rel="noopener" aria-label="Enquire on WhatsApp">' + IF.ICON.wa + '</a></div></div></div></article>';
  };
  IF.skeletons = (n) => Array.from({ length: n }, () => '<div class="card skel-card"><div class="card-media skel"></div><div class="skel skel-line s"></div><div class="skel skel-line"></div></div>').join('');
  /* Delegated wishlist / compare buttons */
  document.addEventListener('click', function (e) {
    const w = e.target.closest('[data-wish]');
    if (w) { e.preventDefault(); const on = IF.wish.toggle(w.dataset.wish); IF.$$('[data-wish="' + w.dataset.wish + '"]').forEach((b) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); IF.toast(on ? 'Saved to wishlist' : 'Removed from wishlist'); return; }
    const c = e.target.closest('[data-compare]');
    if (c) { e.preventDefault(); const id = c.dataset.compare; if (!IF.compare.has(id) && IF.compare.all().length >= 3) { IF.toast('You can compare up to 3 products'); return; } const on = IF.compare.toggle(id); IF.toast(on ? 'Added to compare' : 'Removed from compare'); }
  });

  document.addEventListener('DOMContentLoaded', IF.initHeader);
})();
