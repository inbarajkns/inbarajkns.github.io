/* Catalogue admin: Supabase Auth login, product add/edit/delete, photo upload with compression, home page picks. */
(function () {
  'use strict';
  const IF = window.IF, $ = IF.$, esc = IF.esc, C = window.IF_CONFIG;
  const BUCKET = C.imageBucket || 'product-images';
  let sb, ALL = [], picks = { featured: [], bestsellers: [] };

  const show = (id) => { $('#login').hidden = id !== 'login'; $('#app').hidden = id !== 'app'; };
  const clearPublicCache = () => { try { localStorage.removeItem('if_products_v2'); } catch (e) {} };

  async function boot() {
    sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { persistSession: true, storageKey: 'if-admin-auth' } });
    $('#lf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target; $('#lerr').textContent = '';
      const { data, error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
      if (error) { $('#lerr').textContent = error.message; return; }
      enter(data.session);
    });
    const { data } = await sb.auth.getSession();
    if (data.session) enter(data.session); else show('login');
  }

  async function enter(session) {
    const { data: me } = await sb.from('catalogue_admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
    if (!me) { await sb.auth.signOut(); show('login'); $('#lerr').textContent = 'This account is not a catalogue admin. Add it with the SQL in catalogue_security_v1.sql, step 5.'; return; }
    show('app');
    $('#who').textContent = 'Signed in as ' + session.user.email;
    $('#logout').onclick = async () => { await sb.auth.signOut(); location.reload(); };
    $('#add').onclick = () => editor(null);
    let t; $('#aq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(list, 150); });
    $('#rows').addEventListener('click', onRow);
    await load();
  }

  async function load() {
    $('#rows').innerHTML = '<tr><td colspan="6" class="muted">Loading…</td></tr>';
    const [p, s] = await Promise.all([
      sb.from('products').select('*').order('created_at', { ascending: false }),
      sb.from('site_settings').select('key,value').in('key', ['featured', 'bestsellers', 'categories'])
    ]);
    if (p.error) { $('#rows').innerHTML = '<tr><td colspan="6" class="err">' + esc(p.error.message) + '</td></tr>'; return; }
    clearPublicCache();
    // reuse the public search engine by preparing rows the same way
    try { localStorage.setItem('if_products_v2', JSON.stringify({ t: Date.now(), rows: p.data })); } catch (e) {}
    IF.resetCache(); ALL = []; await new Promise((res) => IF.loadProducts((l) => { ALL = l; res(); }));
    (s.data || []).forEach((r) => { let v = r.value; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) {} } if (r.key in picks) picks[r.key] = Array.isArray(v) ? v : []; if (r.key === 'categories') picks.categories = v; });
    list();
  }

  function list() {
    const q = $('#aq').value.trim();
    const res = IF.search(ALL, q).list;
    $('#rows').innerHTML = res.map((p) => '<tr data-id="' + p.id + '">' +
      '<td>' + (p._img ? '<img class="adm-th" src="' + IF.img(p._img, 120) + '" alt="" loading="lazy">' : '<div class="adm-th"></div>') + '</td>' +
      '<td class="adm-name"><b>' + esc(p.name) + '</b><span>' + esc([p.model, p.size].filter(Boolean).join(' · ')) + ' · ' + p._imgs.length + ' photo' + (p._imgs.length === 1 ? '' : 's') + '</span></td>' +
      '<td class="hide-m">' + esc(p._cat) + (p._sub ? '<br><span class="muted small">' + esc(p._sub) + '</span>' : '') + '</td>' +
      '<td>' + (p._price ? IF.money(p._price) : '<span class="muted">—</span>') + '</td>' +
      '<td class="hide-m"><button class="tg' + (picks.featured.indexOf(p.id) >= 0 ? ' on' : '') + '" data-pick="featured">Featured</button> <button class="tg' + (picks.bestsellers.indexOf(p.id) >= 0 ? ' on' : '') + '" data-pick="bestsellers">Best seller</button></td>' +
      '<td><div class="adm-acts"><a class="btn btn-ghost btn-sm" href="' + IF.productUrl(p) + '" target="_blank" rel="noopener">View</a><button class="btn btn-dark btn-sm" data-edit>Edit</button></div></td></tr>').join('') ||
      '<tr><td colspan="6" class="muted">No products match.</td></tr>';
  }

  async function onRow(e) {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    const p = ALL.find((x) => x.id === tr.dataset.id);
    if (e.target.closest('[data-edit]')) return editor(p);
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      const key = pk.dataset.pick, arr = picks[key].slice(), i = arr.indexOf(p.id);
      if (i >= 0) arr.splice(i, 1); else arr.push(p.id);
      const { error } = await sb.from('site_settings').upsert({ key: key, value: arr });
      if (error) return IF.toast(error.message);
      picks[key] = arr; pk.classList.toggle('on', i < 0); IF.toast(i < 0 ? 'Added to home page' : 'Removed from home page');
    }
  }

  /* ---------- image compression: max 1600px, WebP ~85% (falls back to JPEG) ---------- */
  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const max = 1600, k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => {
          if (b && b.type === 'image/webp') return resolve(b);
          c.toBlob((j) => (j ? resolve(j) : reject(new Error('Could not process image'))), 'image/jpeg', 0.85);
        }, 'image/webp', 0.85);
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Not an image: ' + file.name)); };
      im.src = url;
    });
  }
  const slug = (s) => String(s || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'product';

  /* ---------- editor ---------- */
  function editor(p) {
    const raw = p || { name: '', model: '', cat: '', sub: '', size: '', material: '', color: '', price: '', description: '' };
    let imgs = p ? p._imgs.map((i) => ({ url: i.url, path: i.path || '' })) : [];
    const removed = [];
    const cats = Array.from(new Set(ALL.map((x) => x.cat).filter(Boolean))).sort();
    const subs = Array.from(new Set(ALL.map((x) => x.sub).filter(Boolean))).sort();
    const fld = (k, label, attrs) => '<label' + (attrs && attrs.full ? ' class="full"' : '') + '>' + label + (attrs && attrs.area ? '<textarea name="' + k + '" rows="3">' + esc(raw[k]) + '</textarea>' : '<input name="' + k + '" value="' + esc(raw[k]) + '"' + (attrs && attrs.list ? ' list="' + attrs.list + '"' : '') + (attrs && attrs.ph ? ' placeholder="' + attrs.ph + '"' : '') + ' autocomplete="off">') + '</label>';
    const html = '<form class="ed" novalidate>' +
      fld('name', 'Product name *', { full: true }) + fld('model', 'Model / code') + fld('price', 'Price (₹)', { ph: '15850' }) +
      fld('cat', 'Category *', { list: 'dl-cat' }) + fld('sub', 'Sub-category', { list: 'dl-sub' }) +
      fld('size', 'Size', { ph: '78 x 36 x 18' }) + fld('material', 'Material') + fld('color', 'Colour / laminate', { full: true }) +
      fld('description', 'Description', { full: true, area: true }) +
      '<datalist id="dl-cat">' + cats.map((c) => '<option value="' + esc(c) + '">').join('') + '</datalist><datalist id="dl-sub">' + subs.map((c) => '<option value="' + esc(c) + '">').join('') + '</datalist>' +
      '<div class="full"><div style="font-size:.78rem;color:var(--muted);font-weight:600;margin-bottom:6px">Photos — the first one is the main photo. Large photos are resized automatically.</div><div class="imgs" id="ed-imgs"></div><input type="file" id="ed-file" accept="image/*" multiple hidden></div>' +
      '<div class="full ed-foot"><div>' + (p ? '<button type="button" class="btn btn-ghost" data-del style="color:var(--danger)">Delete product</button>' : '') + '</div><div style="display:flex;gap:8px;align-items:center"><span class="prog" id="ed-prog"></span><button type="submit" class="btn btn-dark">' + (p ? 'Save changes' : 'Add product') + '</button></div></div><div class="full err" id="ed-err"></div></form>';
    const md = IF.modal(p ? 'Edit product' : 'Add product', html, 'wide');
    const form = md.el.querySelector('form'), box = md.el.querySelector('#ed-imgs'), fileIn = md.el.querySelector('#ed-file');

    const drawImgs = () => {
      box.innerHTML = imgs.map((im, i) => '<div class="im' + (im.file ? ' new' : '') + '">' + '<img src="' + (im.file ? im.preview : IF.img(im.url, 200)) + '" alt="">' + (i === 0 ? '<span class="main-tag">MAIN</span>' : '') +
        '<div class="ctl"><button type="button" data-mv="-1" data-i="' + i + '" aria-label="Move left">‹</button><button type="button" data-rmimg="' + i + '" aria-label="Remove">✕</button><button type="button" data-mv="1" data-i="' + i + '" aria-label="Move right">›</button></div></div>').join('') +
        '<label class="add-img" for="ed-file">+ Add photos</label>';
    };
    drawImgs();
    box.addEventListener('click', (e) => {
      const mv = e.target.closest('[data-mv]');
      if (mv) { const i = +mv.dataset.i, j = i + +mv.dataset.mv; if (j >= 0 && j < imgs.length) { [imgs[i], imgs[j]] = [imgs[j], imgs[i]]; drawImgs(); } return; }
      const rm = e.target.closest('[data-rmimg]');
      if (rm) { const [x] = imgs.splice(+rm.dataset.rmimg, 1); if (!x.file && x.path) removed.push(x.path); drawImgs(); }
    });
    fileIn.addEventListener('change', () => {
      Array.from(fileIn.files).forEach((f) => imgs.push({ file: f, preview: URL.createObjectURL(f) }));
      fileIn.value = ''; drawImgs();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = md.el.querySelector('#ed-err'), prog = md.el.querySelector('#ed-prog'), btn = form.querySelector('[type=submit]');
      err.textContent = '';
      const v = {}; ['name', 'model', 'cat', 'sub', 'size', 'material', 'color', 'price', 'description'].forEach((k) => { v[k] = form[k].value.trim(); });
      if (!v.name || !v.cat) { err.textContent = 'Name and category are required.'; return; }
      btn.disabled = true;
      try {
        const out = [];
        for (let i = 0; i < imgs.length; i++) {
          const im = imgs[i];
          if (!im.file) { out.push({ url: im.url, path: im.path }); continue; }
          prog.textContent = 'Uploading photo ' + (i + 1) + ' of ' + imgs.length + '…';
          const blob = await compress(im.file);
          const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
          const path = Date.now() + '_' + slug(v.model || v.name) + '_' + i + '.' + ext;
          const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
          if (up.error) throw up.error;
          out.push({ url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, path: path });
        }
        prog.textContent = 'Saving…';
        const row = Object.assign(v, { images: out, image_url: out[0] ? out[0].url : null, image_path: out[0] ? out[0].path : null });
        if (!p) row.emoji = IF.emoji(IF.catName(v.cat));
        const r = p ? await sb.from('products').update(row).eq('id', p.id).select() : await sb.from('products').insert(row).select();
        if (r.error) throw r.error;
        if (!r.data || !r.data.length) throw new Error('Not saved — this account may not have admin rights.');
        if (removed.length) await sb.storage.from(BUCKET).remove(removed);
        md.close(); IF.toast(p ? 'Product updated' : 'Product added'); await load();
      } catch (ex) { err.textContent = ex.message || String(ex); prog.textContent = ''; btn.disabled = false; }
    });

    const del = form.querySelector('[data-del]');
    if (del) del.addEventListener('click', async () => {
      const ok = await confirmBox('Delete “' + p.name + '”?', 'The product and its ' + imgs.length + ' photo(s) will be removed from the website. This cannot be undone (a backup copy of the table was made on 28 Nov 2026).');
      if (!ok) return;
      const r = await sb.from('products').delete().eq('id', p.id).select();
      if (r.error || !r.data || !r.data.length) { md.el.querySelector('#ed-err').textContent = (r.error && r.error.message) || 'Not deleted.'; return; }
      const paths = p._imgs.map((i) => i.path).filter(Boolean);
      if (paths.length) await sb.storage.from(BUCKET).remove(paths);
      for (const key of ['featured', 'bestsellers']) if (picks[key].indexOf(p.id) >= 0) { picks[key] = picks[key].filter((x) => x !== p.id); await sb.from('site_settings').upsert({ key: key, value: picks[key] }); }
      md.close(); IF.toast('Product deleted'); await load();
    });
  }

  function confirmBox(title, text) {
    return new Promise((res) => {
      const m = IF.modal(title, '<p>' + esc(text) + '</p><div class="hero-ctas" style="justify-content:flex-end"><button class="btn btn-ghost" data-no>Cancel</button><button class="btn btn-dark" data-yes style="background:var(--danger)">Delete</button></div>');
      m.el.addEventListener('click', (e) => { if (e.target.closest('[data-yes]')) { m.close(); res(true); } else if (e.target.closest('[data-no]') || e.target === m.el || e.target.closest('[data-close]')) { m.close(); res(false); } });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!window.supabase) { $('#main').innerHTML = '<div class="empty"><h3>Could not load the admin tools</h3><p>Check your internet connection and reload.</p></div>'; return; }
    boot();
  });
})();
