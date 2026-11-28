/* Catalogue page: filters, search, sort, paged rendering. State lives in the URL so links can be shared. */
(function () {
  'use strict';
  const IF = window.IF, $ = IF.$, $$ = IF.$$, esc = IF.esc;
  const PAGE = (window.IF_CONFIG && window.IF_CONFIG.pageSize) || 24;
  let ALL = [], RESULT = [], shown = 0, mode = 'all';
  const st = { q: '', dept: '', cat: '', sub: '', min: '', max: '', mat: '', sort: 'rel', view: '' };

  function readUrl() {
    const u = new URLSearchParams(location.search);
    Object.keys(st).forEach((k) => { st[k] = u.get(k) || (k === 'sort' ? 'rel' : ''); });
  }
  function writeUrl(push) {
    const u = new URLSearchParams();
    Object.keys(st).forEach((k) => { if (st[k] && !(k === 'sort' && st[k] === 'rel')) u.set(k, st[k]); });
    const url = location.pathname + (u.toString() ? '?' + u : '');
    history[push ? 'pushState' : 'replaceState'](null, '', url);
  }

  const MATS = [['steel', 'Steel'], ['wood|teak|ply|mdf|veneer|rose|sheesham', 'Wood'], ['plastic|platic|pvc', 'Plastic'], ['foam|fabric|leather|rexine|cushion', 'Upholstered'], ['glass', 'Glass'], ['mesh', 'Mesh']];
  const matOf = (p) => MATS.filter((m) => new RegExp(m[0]).test((p.material + ' ' + p.name + ' ' + p.sub).toLowerCase())).map((m) => m[1]);

  function base() {
    let list = ALL;
    if (st.view === 'wishlist') { const ids = IF.wish.all(); list = ids.map((id) => ALL.find((p) => p.id === id)).filter(Boolean); }
    return list;
  }
  function apply() {
    let list = base();
    if (st.dept) list = list.filter((p) => p._dept === st.dept);
    if (st.cat) list = list.filter((p) => p._cat === st.cat);
    if (st.sub) list = list.filter((p) => p._sub === st.sub);
    if (st.mat) list = list.filter((p) => matOf(p).indexOf(st.mat) >= 0);
    const mn = parseFloat(st.min), mx = parseFloat(st.max);
    if (isFinite(mn) || isFinite(mx)) list = list.filter((p) => p._price != null && (!isFinite(mn) || p._price >= mn) && (!isFinite(mx) || p._price <= mx));
    const r = IF.search(list, st.q);
    mode = r.mode; list = r.list;
    const s = st.sort;
    if (s === 'new' || (s === 'rel' && mode === 'all')) list = list.slice().sort((a, b) => b._t - a._t);
    else if (s === 'plh') list = list.slice().sort((a, b) => (a._price == null) - (b._price == null) || a._price - b._price);
    else if (s === 'phl') list = list.slice().sort((a, b) => (a._price == null) - (b._price == null) || b._price - a._price);
    else if (s === 'az') list = list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
    RESULT = list;
  }

  /* ---------- side filters ---------- */
  function counts(list, key) { const m = new Map(); list.forEach((p) => m.set(p[key], (m.get(p[key]) || 0) + 1)); return m; }
  function renderFilters() {
    const scope = base().filter((p) => !st.dept || p._dept === st.dept);
    // department chips
    const dc = counts(base(), '_dept');
    $('#dept-chips').innerHTML = '<button class="chip' + (!st.dept ? ' on' : '') + '" data-dept="">All <small>' + base().length + '</small></button>' +
      IF.DEPTS.filter((d) => dc.get(d.id)).map((d) => '<button class="chip' + (st.dept === d.id ? ' on' : '') + '" data-dept="' + d.id + '">' + esc(d.label) + ' <small>' + dc.get(d.id) + '</small></button>').join('') +
      (IF.wish.all().length ? '<button class="chip' + (st.view === 'wishlist' ? ' on' : '') + '" data-view="wishlist">♥ Wishlist <small>' + IF.wish.all().length + '</small></button>' : '');
    // categories with nested subs
    const cc = counts(scope, '_cat');
    const cats = Array.from(cc.keys()).sort((a, b) => cc.get(b) - cc.get(a));
    $('#f-cats').innerHTML = '<button data-cat="" class="' + (!st.cat ? 'on' : '') + '">All categories <small>' + scope.length + '</small></button>' +
      cats.map((c) => {
        let html = '<button data-cat="' + esc(c) + '" class="' + (st.cat === c && !st.sub ? 'on' : '') + '">' + esc(c) + ' <small>' + cc.get(c) + '</small></button>';
        if (st.cat === c) {
          const sc = counts(scope.filter((p) => p._cat === c && p._sub), '_sub');
          if (sc.size > 1) html += '<div class="subs">' + Array.from(sc.keys()).sort().map((s) => '<button data-cat="' + esc(c) + '" data-sub="' + esc(s) + '" class="' + (st.sub === s ? 'on' : '') + '">' + esc(s) + ' <small>' + sc.get(s) + '</small></button>').join('') + '</div>';
        }
        return html;
      }).join('');
    // materials
    const mc = new Map(); scope.forEach((p) => matOf(p).forEach((m) => mc.set(m, (mc.get(m) || 0) + 1)));
    $('#f-mat').innerHTML = '<button data-mat="" class="' + (!st.mat ? 'on' : '') + '">Any material</button>' +
      MATS.map((m) => m[1]).filter((m) => mc.get(m)).map((m) => '<button data-mat="' + m + '" class="' + (st.mat === m ? 'on' : '') + '">' + m + ' <small>' + mc.get(m) + '</small></button>').join('');
    // price presets
    const pre = [['', '5000', 'Under ₹5k'], ['5000', '15000', '₹5k–15k'], ['15000', '30000', '₹15k–30k'], ['30000', '', '₹30k+']];
    $('#p-presets').innerHTML = pre.map((p) => '<button data-pmin="' + p[0] + '" data-pmax="' + p[1] + '" class="' + (st.min === p[0] && st.max === p[1] ? 'on' : '') + '">' + p[2] + '</button>').join('');
    $('#pmin').value = st.min; $('#pmax').value = st.max;
  }

  function renderActive() {
    const tags = [];
    if (st.view === 'wishlist') tags.push(['view', 'Wishlist']);
    if (st.dept) tags.push(['dept', IF.deptLabel(st.dept)]);
    if (st.cat) tags.push(['cat', st.cat + (st.sub ? ' · ' + st.sub : '')]);
    if (st.mat) tags.push(['mat', st.mat]);
    if (st.min || st.max) tags.push(['price', (st.min ? IF.money(+st.min) : '₹0') + ' – ' + (st.max ? IF.money(+st.max) : 'any')]);
    if (st.q) tags.push(['q', '“' + st.q + '”']);
    $('#active-f').innerHTML = tags.map((t) => '<button data-rm="' + t[0] + '">' + esc(t[1]) + IF.ICON.close + '</button>').join('') + (tags.length > 1 ? '<button data-rm="all">Clear all</button>' : '');
  }

  function titleText() {
    if (st.view === 'wishlist') return 'Your Wishlist';
    if (st.sub) return st.sub + ' ' + st.cat;
    if (st.cat) return st.cat;
    if (st.dept) return IF.deptLabel(st.dept);
    return st.q ? 'Search results' : 'All Products';
  }

  /* ---------- grid ---------- */
  function renderGrid() {
    const grid = $('#grid');
    $('#res-title').textContent = titleText();
    const n = RESULT.length;
    $('#res-count').textContent = n + ' product' + (n === 1 ? '' : 's') + (st.q && mode !== 'none' ? ' for “' + st.q + '”' : '');
    const nt = $('#notice');
    nt.innerHTML = mode === 'close' ? '<div class="notice">No product matches every word of “' + esc(st.q) + '”. Showing the closest matches instead.</div>' : '';
    shown = 0; grid.innerHTML = '';
    if (!n) {
      const wish = st.view === 'wishlist' && !IF.wish.all().length;
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>' + (wish ? 'Your wishlist is empty' : 'No products found') + '</h3><p>' +
        (wish ? 'Tap the ♥ on any product to save it here.' : 'Try fewer words, a different size, or browse all categories.') +
        '</p><button class="btn btn-dark" data-rm="all">View all products</button>' +
        (!wish ? ' <button class="btn btn-wa" data-enq-general>' + IF.ICON.wa + ' Ask us on WhatsApp</button>' : '') + '</div>';
      $('#more-wrap').hidden = true; return;
    }
    more();
  }
  function more() {
    const next = RESULT.slice(shown, shown + PAGE);
    if (!next.length) return;
    $('#grid').insertAdjacentHTML('beforeend', next.map((p, i) => IF.card(p, shown + i)).join(''));
    shown += next.length;
    $('#more-wrap').hidden = shown >= RESULT.length;
  }

  function recentStrip() {
    const ids = IF.recent.all().slice(0, 8);
    const items = ids.map((id) => ALL.find((p) => p.id === id)).filter(Boolean);
    const w = $('#recent-wrap');
    if (items.length < 2 || st.q || st.view || st.cat || st.dept) { w.innerHTML = ''; return; }
    w.innerHTML = '<div class="strip" style="margin:0 0 40px"><div class="strip-hd"><h2>Recently viewed</h2><button class="btn btn-ghost btn-sm" data-recent-clear>Clear</button></div><div class="hscroll">' + items.map((p, i) => IF.card(p, 10 + i)).join('') + '</div></div>';
  }

  function refresh(push) {
    apply(); renderFilters(); renderActive(); renderGrid(); recentStrip(); writeUrl(push);
    document.title = titleText() + ' — Indira Furnish';
  }

  /* ---------- events ---------- */
  function bind() {
    const q = $('#q'), box = q.closest('.search');
    // Force the field empty on load (guards against browser form restore/autofill).
    q.value = st.q; box.classList.toggle('has-q', !!st.q);
    let t;
    q.addEventListener('input', () => {
      box.classList.toggle('has-q', !!q.value);
      clearTimeout(t); t = setTimeout(() => { st.q = q.value.trim(); refresh(false); }, 180);
    });
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(t); st.q = q.value.trim(); refresh(true); q.blur(); } });
    box.querySelector('.clr').addEventListener('click', () => { q.value = ''; st.q = ''; box.classList.remove('has-q'); refresh(true); q.focus(); });

    document.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if ('dept' in d) { st.dept = d.dept; st.cat = ''; st.sub = ''; st.view = ''; refresh(true); }
      else if ('view' in d) { st.view = st.view === d.view ? '' : d.view; st.dept = ''; st.cat = ''; st.sub = ''; refresh(true); }
      else if ('cat' in d) { st.cat = d.cat; st.sub = d.sub || ''; refresh(true); if (innerWidth > 980) window.scrollTo({ top: $('.cat-top').offsetTop, behavior: 'smooth' }); }
      else if ('mat' in d) { st.mat = d.mat; refresh(true); }
      else if ('pmin' in d) { const same = st.min === d.pmin && st.max === d.pmax; st.min = same ? '' : d.pmin; st.max = same ? '' : d.pmax; refresh(true); }
      else if ('rm' in d) {
        const k = d.rm;
        if (k === 'all') { Object.assign(st, { q: '', dept: '', cat: '', sub: '', min: '', max: '', mat: '', view: '' }); q.value = ''; box.classList.remove('has-q'); }
        else if (k === 'price') { st.min = ''; st.max = ''; }
        else if (k === 'cat') { st.cat = ''; st.sub = ''; }
        else if (k === 'q') { st.q = ''; q.value = ''; box.classList.remove('has-q'); }
        else st[k] = '';
        refresh(true);
      }
      else if ('recentClear' in d) { IF.recent.clear(); recentStrip(); }
      else if ('enqGeneral' in d) IF.enquiryForm(null);
      else if ('fOpen' in d) { $('#filters').classList.add('open'); $('#scrim').classList.add('show'); }
      else if ('fClose' in d) closeFilters();
    });
    $('#scrim').addEventListener('click', closeFilters);
    const onPrice = () => { st.min = $('#pmin').value; st.max = $('#pmax').value; refresh(false); };
    let pt; ['#pmin', '#pmax'].forEach((s) => $(s).addEventListener('input', () => { clearTimeout(pt); pt = setTimeout(onPrice, 400); }));
    $('#sort').addEventListener('change', (e) => { st.sort = e.target.value; refresh(false); });
    $('#more').addEventListener('click', more);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { if (en[0].isIntersecting && shown && shown < RESULT.length) more(); }, { rootMargin: '900px 0px' }).observe($('#sentinel'));
    }
    window.addEventListener('popstate', () => { readUrl(); q.value = st.q; box.classList.toggle('has-q', !!st.q); $('#sort').value = st.sort; refresh(false); });
    IF.on('if_wish', () => { if (st.view === 'wishlist') refresh(false); else renderFilters(); });
  }
  function closeFilters() { $('#filters').classList.remove('open'); $('#scrim').classList.remove('show'); }

  document.addEventListener('DOMContentLoaded', () => {
    readUrl();
    $('#sort').value = st.sort;
    $('#grid').innerHTML = IF.skeletons(8);
    bind();
    IF.initCompare(() => ALL);
    IF.loadProducts((list) => { ALL = list; refresh(false); IF.emit('if_compare'); })
      .catch((e) => { $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Could not load products</h3><p>' + esc(e.message) + '. Please check your connection and try again.</p><button class="btn btn-dark" onclick="location.reload()">Try again</button></div>'; $('#res-count').textContent = ''; });
  });
})();
