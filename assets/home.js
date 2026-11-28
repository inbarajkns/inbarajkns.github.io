/* Home page: builds hero art, ranges, categories, featured, new arrivals and best sellers from live products. */
(function () {
  'use strict';
  const IF = window.IF, $ = IF.$, esc = IF.esc, C = window.IF_CONFIG;

  // Optional curated lists saved by the admin in site_settings: featured / bestsellers (arrays of product ids).
  async function curated() {
    try {
      const r = await fetch(C.supabaseUrl + '/rest/v1/site_settings?select=key,value&key=in.(featured,bestsellers)', { headers: { apikey: C.supabaseKey, Authorization: 'Bearer ' + C.supabaseKey } });
      if (!r.ok) return {};
      const out = {};
      (await r.json()).forEach((row) => { let v = row.value; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = []; } } if (Array.isArray(v)) out[row.key] = v; else if (v && Array.isArray(v.ids)) out[row.key] = v.ids; });
      return out;
    } catch (e) { return {}; }
  }

  const withImg = (l) => l.filter((p) => p._img);
  const rich = (a, b) => b._imgs.length - a._imgs.length || (b._price || 0) - (a._price || 0) || b._t - a._t;
  function onePerCat(list, n, sort) {
    const seen = new Set(), out = [];
    list.slice().sort(sort).forEach((p) => { if (out.length < n && !seen.has(p._cat)) { seen.add(p._cat); out.push(p); } });
    return out;
  }

  function render(all, cur) {
    const imgd = withImg(all);
    $('#stat-products').textContent = all.length >= 50 ? Math.floor(all.length / 10) * 10 + '+' : all.length;

    // hero mosaic: three strong photos from different categories
    const heroPick = onePerCat(imgd.filter((p) => /Cots|Sofas|Wardrobes|Rolling|Dining|Steel/.test(p._cat)), 3, rich);
    $('#hero-art').innerHTML = heroPick.map((p, i) => '<a class="ha ha' + (i + 1) + '" href="' + IF.productUrl(p) + '" tabindex="-1">' + IF.imgTag(p._img, p.name, i === 0 ? 640 : 420, '', true) + '<span class="ha-cap">' + esc(p._cat) + '</span></a>').join('');

    // ranges
    $('#dept-grid').innerHTML = IF.DEPTS.map((d) => {
      const items = imgd.filter((p) => p._dept === d.id).sort(rich);
      const n = all.filter((p) => p._dept === d.id).length;
      if (!n) return '';
      return '<a class="dept-card" href="/catalogue/?dept=' + d.id + '"><div class="dept-img">' + (items[0] ? IF.imgTag(items[0]._img, d.label, 480) : '') + '</div><div class="dept-txt"><b>' + esc(d.label) + '</b><span>' + esc(d.blurb) + '</span><small>' + n + ' designs →</small></div></a>';
    }).join('');

    // categories
    const counts = new Map(); all.forEach((p) => counts.set(p._cat, (counts.get(p._cat) || 0) + 1));
    const cats = Array.from(counts.keys()).filter((c) => imgd.some((p) => p._cat === c)).sort((a, b) => counts.get(b) - counts.get(a)).slice(0, 8);
    $('#cat-tiles').innerHTML = cats.map((c) => {
      const p = imgd.filter((x) => x._cat === c).sort(rich)[0];
      return '<a class="cat-tile" href="/catalogue/?cat=' + encodeURIComponent(c) + '"><div class="ct-img">' + IF.imgTag(p._img, c, 320) + '</div><b>' + esc(c) + '</b><span>' + counts.get(c) + ' designs</span></a>';
    }).join('');

    const byIds = (ids) => (ids || []).map((id) => all.find((p) => p.id === id)).filter(Boolean);
    // featured
    let featured = byIds(cur.featured);
    if (featured.length < 4) featured = onePerCat(imgd.filter((p) => p._price), 10, rich);
    $('#featured').innerHTML = featured.map((p, i) => IF.card(p, 10 + i)).join('');
    // new arrivals
    $('#new').innerHTML = imgd.slice().sort((a, b) => b._t - a._t).slice(0, 8).map((p, i) => IF.card(p, 20 + i)).join('');
    // best sellers: curated list, otherwise the product lines stocked in the most variants
    let best = byIds(cur.bestsellers);
    if (best.length < 4) {
      const fam = new Map();
      imgd.forEach((p) => { const k = p._cat + '|' + String(p.name).toLowerCase().replace(/[^a-z]/g, ''); fam.set(k, (fam.get(k) || []).concat(p)); });
      const fams = Array.from(fam.values()).sort((a, b) => b.length - a.length);
      const used = new Set(featured.map((p) => p.id)), seenCat = new Set();
      best = [];
      fams.forEach((f) => { const p = f.slice().sort(rich)[0]; if (best.length < 10 && !used.has(p.id) && !seenCat.has(p._cat)) { seenCat.add(p._cat); best.push(p); } });
    }
    $('#best').innerHTML = best.map((p, i) => IF.card(p, 30 + i)).join('');
  }

  function showrooms() {
    $('#showrooms').innerHTML = (C.showrooms || []).map((s) => '<div class="sr"><b>' + esc(s.name) + '</b><span>' + esc(s.area) + '</span>' + (s.hours ? '<small>' + esc(s.hours) + '</small>' : '') + '<small>' + esc(s.size) + (s.since ? ' · since ' + s.since : '') + '</small>' +
      (s.map ? '<a class="link-arrow" href="' + esc(s.map) + '" target="_blank" rel="noopener">Directions</a>' : '') + '</div>').join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    showrooms();
    ['#featured', '#best'].forEach((s) => { $(s).innerHTML = IF.skeletons(5); });
    $('#new').innerHTML = IF.skeletons(4);
    let ALL = [];
    IF.initCompare(() => ALL);
    const cur = curated();
    IF.loadProducts(async (list) => { ALL = list; render(list, await cur); IF.emit('if_compare'); })
      .catch(() => { ['#featured', '#best', '#new'].forEach((s) => { $(s).innerHTML = '<p class="muted">Products could not be loaded right now. <a class="u" href="/catalogue/">Open the catalogue</a></p>'; }); });
  });
})();
