/* Product detail page: gallery with swipe + zoom + lightbox, specs, variants, related, enquiry. */
(function () {
  'use strict';
  const IF = window.IF, $ = IF.$, $$ = IF.$$, esc = IF.esc;
  let P = null, ALL = [];

  const keyName = (s) => String(s || '').toLowerCase().replace(/\d+(\.\d+)?\s*["']?\s*(x|×)\s*\d+(\.\d+)?(\s*["']?\s*(x|×)\s*\d+(\.\d+)?)?\s*["']?/g, ' ').replace(/(\d)\s+(?=[a-z])/g, '$1').replace(/[^a-z0-9+]+/g, ' ').trim();

  function variantsOf(p) {
    const k = keyName(p.name);
    if (!k) return [];
    return ALL.filter((x) => x._cat === p._cat && x._sub === p._sub && keyName(x.name) === k);
  }

  function specRows(p) {
    const rows = [
      ['Category', esc(p._cat) + (p._sub ? ' · ' + esc(p._sub) : '')],
      ['Model / code', esc(p.model || '')],
      ['Dimensions', p.size ? esc(IF.sizeText(p.size)) : ''],
      ['Material', esc(p.material || '')],
      ['Colour', esc(p.color || '')],
      ['Brand', esc(p._brand)],
      ['Range', esc(IF.deptLabel(p._dept))]
    ];
    return rows.filter((r) => r[1]).map((r) => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('');
  }

  function render(p) {
    const imgs = p._imgs.length ? p._imgs : [{ url: '' }];
    const vars = variantsOf(p);
    const sizes = vars.filter((v) => v.size).filter((v, i, a) => a.findIndex((x) => x.size === v.size) === i);
    const colours = vars.filter((v) => v.color).filter((v, i, a) => a.findIndex((x) => String(x.color).toLowerCase() === String(v.color).toLowerCase()) === i);
    const wish = IF.wish.has(p.id), cmp = IF.compare.has(p.id);
    const wa = IF.waLink(IF.enquiryText(p));

    $('#crumbs').innerHTML = '<a href="/">Home</a><span><a href="/catalogue/">Catalogue</a></span><span><a href="/catalogue/?dept=' + p._dept + '">' + esc(IF.deptLabel(p._dept)) + '</a></span><span><a href="/catalogue/?cat=' + encodeURIComponent(p._cat) + '">' + esc(p._cat) + '</a></span>';

    $('#pd').innerHTML = '<div class="pd">' +
      '<div class="gal">' +
        '<div class="gal-main" id="gmain" tabindex="0" aria-label="Product photos, press Enter to enlarge">' +
          '<div class="gal-track" id="gtrack">' + imgs.map((im, i) => '<div class="gal-slide' + (i === 0 ? ' cur' : '') + '">' + (im.url ? IF.imgTag(im.url, p.name + ' — photo ' + (i + 1), 900, '', i === 0) : '<div class="ph">' + IF.emoji(p._cat) + '</div>') + '</div>').join('') + '</div>' +
          (imgs.length > 1 ? '<button class="gal-nav prev" data-g="-1" aria-label="Previous photo"></button><button class="gal-nav next" data-g="1" aria-label="Next photo"></button><span class="gal-count" id="gcount">1 / ' + imgs.length + '</span>' : '') +
          (imgs[0].url ? '<span class="gal-hint">Tap to zoom</span>' : '') +
        '</div>' +
        (imgs.length > 1 ? '<div class="gal-thumbs" id="gthumbs">' + imgs.map((im, i) => '<button class="' + (i === 0 ? 'on' : '') + '" data-gi="' + i + '" aria-label="Photo ' + (i + 1) + '"><img src="' + IF.img(im.url, 160) + '" alt="" loading="lazy"></button>').join('') + '</div>' : '') +
      '</div>' +
      '<div class="pd-info">' +
        '<div class="eyebrow"><a href="/catalogue/?cat=' + encodeURIComponent(p._cat) + '">' + esc(p._cat) + '</a>' + (p._sub ? ' · ' + esc(p._sub) : '') + '</div>' +
        '<h1>' + esc(p.name) + '</h1>' +
        (p.model ? '<div class="pd-model">Model ' + esc(p.model) + '</div>' : '') +
        '<div class="pd-price">' + (p._price ? IF.money(p._price) + '<small>Ask us for current offers</small>' : '<span style="font-size:1.2rem">Price on request</span>') + '</div>' +
        (p.description ? '<p class="pd-desc">' + esc(p.description) + '</p>' : '') +
        (sizes.length > 1 ? '<div class="opts"><h4>Available sizes</h4><div class="opt-row">' + sizes.map((v) => v.id === p.id ? '<span class="opt on">' + esc(v.size) + '</span>' : '<a class="opt" href="' + IF.productUrl(v) + '">' + esc(v.size) + (v._price && v._price !== p._price ? ' · ' + IF.money(v._price) : '') + '</a>').join('') + '</div></div>'
          : (p.size ? '<div class="opts"><h4>Size</h4><div class="opt-row"><span class="opt on">' + esc(IF.sizeText(p.size)) + '</span></div></div>' : '')) +
        (colours.length > 1 ? '<div class="opts"><h4>Colour options</h4><div class="opt-row">' + colours.map((v) => String(v.color).toLowerCase() === String(p.color).toLowerCase() ? '<span class="opt on">' + esc(v.color) + '</span>' : '<a class="opt" href="' + IF.productUrl(v) + '">' + esc(v.color) + '</a>').join('') + '</div></div>'
          : (p.color ? '<div class="opts"><h4>Colour</h4><div class="opt-row"><span class="opt on">' + esc(p.color) + '</span></div></div>' : '')) +
        '<div class="pd-cta"><a class="btn btn-wa full" href="' + wa + '" target="_blank" rel="noopener">' + IF.ICON.wa + ' Enquire on WhatsApp</a>' +
          '<button class="btn btn-line" data-enq>Quick enquiry</button><button class="btn btn-ghost" data-share>' + IF.ICON.share + ' Share</button></div>' +
        '<div class="pd-mini"><button data-wish="' + p.id + '" class="' + (wish ? 'on' : '') + '" aria-pressed="' + wish + '">' + IF.ICON.heart + ' Wishlist</button><button data-compare="' + p.id + '" class="' + (cmp ? 'on' : '') + '">' + IF.ICON.compare + ' Compare</button></div>' +
        '<div class="assure"><div><b>Factory made</b>Built in our own steel &amp; wood units</div><div><b>3 showrooms</b>See it in Perundurai, Vengamedu or Chennimalai</div><div><b>Since 1988</b>35+ years of trusted service</div></div>' +
        '<div class="specs"><h3>Specifications</h3><dl>' + specRows(p) + '</dl></div>' +
      '</div></div>';

    const sc = $('#sticky-cta');
    sc.hidden = false;
    sc.innerHTML = '<button class="btn btn-ghost" data-share>' + IF.ICON.share + ' Share</button><a class="btn btn-wa" href="' + wa + '" target="_blank" rel="noopener">' + IF.ICON.wa + ' Enquire</a>';

    initGallery(imgs);
    seo(p);
  }

  function seo(p) {
    document.title = p.name + (p._price ? ' — ' + IF.money(p._price) : '') + ' | Indira Furnish';
    const d = document.querySelector('meta[name="description"]');
    if (d) d.content = (p.description || p.name + ' ' + p._cat + (p.size ? ', size ' + p.size : '') + (p.material ? ', ' + p.material : '')).slice(0, 155);
    const add = (prop, c) => { const m = document.createElement('meta'); m.setAttribute('property', prop); m.content = c; document.head.appendChild(m); };
    add('og:title', p.name); if (p._img) add('og:image', IF.img(p._img, 1200));
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.model || p.id, category: p._cat, brand: { '@type': 'Brand', name: p._brand }, image: p._imgs.map((i) => i.url), description: p.description || undefined };
    if (p._price) ld.offers = { '@type': 'Offer', priceCurrency: 'INR', price: p._price, availability: 'https://schema.org/InStock', url: location.href };
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(ld); document.head.appendChild(s);
  }

  /* ---------- gallery ---------- */
  function initGallery(imgs) {
    const main = $('#gmain'), track = $('#gtrack'); if (!main) return;
    const n = imgs.length; let cur = 0;
    const go = (i) => {
      cur = (i + n) % n;
      track.style.transform = 'translateX(' + (-100 * cur) + '%)';
      $$('.gal-slide', track).forEach((s, k) => s.classList.toggle('cur', k === cur));
      $$('#gthumbs button').forEach((b, k) => b.classList.toggle('on', k === cur));
      const t = $$('#gthumbs button')[cur]; if (t) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const c = $('#gcount'); if (c) c.textContent = (cur + 1) + ' / ' + n;
      main.classList.remove('zooming');
    };
    main.parentElement.addEventListener('click', (e) => {
      const g = e.target.closest('[data-g]'); if (g) { e.stopPropagation(); go(cur + +g.dataset.g); return; }
      const ti = e.target.closest('[data-gi]'); if (ti) { go(+ti.dataset.gi); return; }
    });
    // desktop hover zoom
    const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (fine && imgs[0].url) {
      main.addEventListener('mousemove', (e) => {
        if (e.target.closest('.gal-nav')) { main.classList.remove('zooming'); return; }
        const r = main.getBoundingClientRect();
        const img = $('.gal-slide.cur img', main); if (!img) return;
        img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
        main.classList.add('zooming');
      });
      main.addEventListener('mouseleave', () => main.classList.remove('zooming'));
    }
    // swipe
    let x0 = null, y0 = null, dx = 0, moved = false;
    main.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; moved = false; track.style.transition = 'none'; }, { passive: true });
    main.addEventListener('touchmove', (e) => {
      if (x0 == null) return;
      dx = e.touches[0].clientX - x0; const dy = e.touches[0].clientY - y0;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) { moved = true; track.style.transform = 'translateX(calc(' + (-100 * cur) + '% + ' + dx + 'px))'; }
    }, { passive: true });
    main.addEventListener('touchend', () => {
      track.style.transition = '';
      if (moved && Math.abs(dx) > 50 && n > 1) go(cur + (dx < 0 ? 1 : -1)); else go(cur);
      x0 = null; setTimeout(() => { moved = false; }, 50);
    });
    main.addEventListener('click', (e) => { if (moved || e.target.closest('.gal-nav')) return; if (imgs[0].url) lightbox(imgs, cur); });
    main.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'Enter') lightbox(imgs, cur); });
  }

  function lightbox(imgs, start) {
    let cur = start;
    const lb = document.createElement('div');
    lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<div class="lb-top"><span class="muted small" id="lbc"></span><button class="icon-btn" data-x aria-label="Close">' + IF.ICON.close + '</button></div><div class="lb-stage" id="lbs"><img alt=""></div>' +
      (imgs.length > 1 ? '<div class="lb-thumbs">' + imgs.map((im, i) => '<button data-i="' + i + '"><img src="' + IF.img(im.url, 120) + '" alt=""></button>').join('') + '</div>' : '');
    document.body.appendChild(lb); document.body.classList.add('no-scroll');
    const stage = $('#lbs', lb), img = stage.querySelector('img');
    const show = (i) => {
      cur = (i + imgs.length) % imgs.length; stage.classList.remove('z');
      img.src = IF.img(imgs[cur].url, 1600); img.onerror = () => { img.onerror = null; img.src = imgs[cur].url; };
      $('#lbc', lb).textContent = (cur + 1) + ' / ' + imgs.length;
      $$('.lb-thumbs button', lb).forEach((b, k) => b.classList.toggle('on', k === cur));
    };
    const close = () => { lb.remove(); document.body.classList.remove('no-scroll'); document.removeEventListener('keydown', key); };
    const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); };
    document.addEventListener('keydown', key);
    lb.addEventListener('click', (e) => {
      if (e.target.closest('[data-x]')) return close();
      const t = e.target.closest('[data-i]'); if (t) return show(+t.dataset.i);
      if (e.target === img) {
        const r = img.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
        stage.classList.toggle('z');
        if (stage.classList.contains('z')) requestAnimationFrame(() => { stage.scrollLeft = img.offsetWidth * fx - stage.clientWidth / 2; stage.scrollTop = img.offsetHeight * fy - stage.clientHeight / 2; });
      }
    });
    let sx = null;
    stage.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && !stage.classList.contains('z')) sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', (e) => { if (sx == null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 60) show(cur + (d < 0 ? 1 : -1)); sx = null; });
    show(cur);
  }

  /* ---------- related & recent ---------- */
  function strips(p) {
    const seen = new Set([p.id]);
    const pick = (fn) => ALL.filter((x) => !seen.has(x.id) && fn(x));
    let rel = pick((x) => x._cat === p._cat && x._sub === p._sub);
    rel.forEach((x) => seen.add(x.id));
    if (rel.length < 8) { const more = pick((x) => x._cat === p._cat); more.forEach((x) => seen.add(x.id)); rel = rel.concat(more); }
    if (rel.length < 8) { const more = pick((x) => x._dept === p._dept); more.forEach((x) => seen.add(x.id)); rel = rel.concat(more); }
    if (p._price) rel.sort((a, b) => (a._cat === p._cat ? 0 : 1) - (b._cat === p._cat ? 0 : 1) || Math.abs((a._price || 1e9) - p._price) - Math.abs((b._price || 1e9) - p._price));
    rel = rel.slice(0, 10);
    $('#related').innerHTML = rel.length ? '<section class="strip"><div class="strip-hd"><h2>You may also like</h2><a class="btn btn-ghost btn-sm" href="/catalogue/?cat=' + encodeURIComponent(p._cat) + '">View all ' + esc(p._cat) + '</a></div><div class="hscroll">' + rel.map((x, i) => IF.card(x, 10 + i)).join('') + '</div></section>' : '';
    const rec = IF.recent.all().filter((id) => id !== p.id).map((id) => ALL.find((x) => x.id === id)).filter(Boolean).slice(0, 8);
    $('#recent').innerHTML = rec.length ? '<section class="strip"><div class="strip-hd"><h2>Recently viewed</h2></div><div class="hscroll">' + rec.map((x, i) => IF.card(x, 20 + i)).join('') + '</div></section>' : '';
  }

  document.addEventListener('click', (e) => {
    if (!P) return;
    if (e.target.closest('[data-enq]')) IF.enquiryForm(P);
    if (e.target.closest('[data-share]')) IF.share(P);
  });

  function notFound() {
    $('#pd').innerHTML = '<div class="empty"><h3>Product not found</h3><p>This product may have been removed or the link is incomplete.</p><a class="btn btn-dark" href="/catalogue/">Browse the catalogue</a></div>';
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) return notFound();
    IF.initCompare(() => ALL);
    try {
      P = await IF.getProduct(id);
      if (!P) return notFound();
      IF.loadProducts((list) => { ALL = list; const fresh = list.find((x) => x.id === id); if (fresh) P = fresh; render(P); strips(P); IF.emit('if_compare'); IF.recent.add(P.id); })
        .catch(() => { render(P); });
      if (!ALL.length) render(P);
    } catch (e) {
      $('#pd').innerHTML = '<div class="empty"><h3>Could not load this product</h3><p>' + esc(e.message) + '</p><button class="btn btn-dark" onclick="location.reload()">Try again</button></div>';
    }
  });
})();
