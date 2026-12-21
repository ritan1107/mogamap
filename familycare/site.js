// ファミリーケア翔HP：編集ページで直した内容の反映／アクセス計測／アンケート
(() => {
  const URL_ = 'https://lgidhjxowpueglduphzp.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_beqwleruXXNe93qNA6UNzg_K9fSd5ft';
  const rpc = (fn, body, keepalive) => fetch(URL_ + fn, { method: 'POST', keepalive: !!keepalive, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.status === 204 ? null : r.json(); });
  const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
  const SS = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const k in a) k === 'style' ? e.style.cssText = a[k] : e.setAttribute(k, a[k]); e.append(...c); return e; };
  let framed = false; try { framed = parent !== window && parent.location.origin === location.origin; } catch { }
  const EDIT = framed && new URLSearchParams(location.search).has('edit');

  /* ---------- 文章：太字は **ここ** 、改行はそのまま ---------- */
  const COL = ['#f2879c', '#f6c22c', '#3fb8bc', '#f2879c', '#8cc63f'];
  const ser = e => {
    if (e.id === 'h1') return $$('.l1,.l2', e).map(l => [...l.childNodes].map(n => n.nodeType === 3 ? n.data : '**' + n.textContent + '**').join('').replace(/\*\*\*\*/g, '')).join('\n');
    return [...e.childNodes].map(n => n.nodeType === 3 ? n.data.replace(/\s*\n\s*/g, '') : n.nodeName === 'BR' ? '\n' : n.nodeName === 'B' ? '**' + ser(n) + '**' : n.textContent).join('').trim();
  };
  const build = (e, text) => {
    const put = (box, line, color) => line.split(/\*\*(.+?)\*\*/).forEach((x, i) => {
      if (!x) return;
      if (i % 2 === 0) box.append(x);
      else if (color) [...x].forEach((ch, j) => box.append(el('span', { style: 'color:' + COL[j % COL.length] }, ch)));
      else box.append(el('b', {}, x));
    });
    e.textContent = '';
    if (e.id === 'h1') text.split('\n').slice(0, 2).forEach((l, i) => { const s = el('span', { class: 'l' + (i + 1) }); put(s, l, true); e.append(s); });
    else text.split('\n').forEach((l, i) => { if (i) e.append(el('br')); put(e, l); });
  };
  const TE = $$('[data-e]'), IM = $$('[data-i]');
  const defT = new Map(TE.map(e => [e, ser(e)])), defI = new Map(IM.map(e => [e, e.getAttribute('src')])), touched = new Set();

  const okImg = u => /^img\/[\w.-]+$/.test(u) || u.startsWith('https://lgidhjxowpueglduphzp.supabase.co/storage/v1/object/public/familycare-media/');
  const okLink = u => /^(https?:\/\/|#)/.test(u || '');
  const STAT = { '◎': ['いつでもOK', '#e6f4d7'], '〇': ['特定の曜日に空きあり', 'var(--teal2)'], '△': ['時間に制限あり', '#fff3d1'], '✖': ['空きなし', '#f3f0ec'] };
  const CONTACT = [['tel1', '011-299-5284'], ['tel2', '090-7647-4325'], ['mail1', 'familycare_syo@outlook.jp'], ['mail2', 'itsudemodoor@outlook.com']];
  const origText = new WeakMap(), origHref = new WeakMap();

  const apply = d => {
    TE.forEach(e => {
      const v = (d.texts || {})[e.dataset.e];
      if (typeof v === 'string') { build(e, v); touched.add(e); } else if (touched.has(e)) build(e, defT.get(e));
    });
    IM.forEach(e => { const v = (d.images || {})[e.dataset.i]; const u = typeof v === 'string' && okImg(v) ? v : defI.get(e); if (e.getAttribute('src') !== u) e.src = u; });
    if (d.vacancy) {
      $$('.vbox').forEach(b => { const v = d.vacancy[b.dataset.k], s = v && STAT[v.m]; if (!s) return; $('b', b).textContent = v.m; $('em', b).textContent = v.t || s[0]; b.style.setProperty('--bg', s[1]); });
      if (d.vacancy.updated) { const u = $('#vupd'); u.textContent = '最終更新：' + d.vacancy.updated; u.hidden = false; }
    }
    if (Array.isArray(d.news)) $('#newslist').replaceChildren(...d.news.slice(0, 5).map(n => {
      const li = el('li', {}, el('time', {}, n.d || '')); if (n.tag) li.append(el('span', { class: 'tag' }, n.tag));
      const a = okLink(n.link) ? el('a', { href: n.link }, n.t || '') : el('span', { style: 'display:block;font-weight:700' }, n.t || '');
      if (/^https?:/.test(n.link || '')) { a.target = '_blank'; a.rel = 'noopener'; }
      li.append(a); return li;
    }));
    if (d.staff) ['s1', 's2'].forEach(k => {
      if (!Array.isArray(d.staff[k])) return;
      $('#' + k).replaceChildren(...d.staff[k].map(m => el('li', {}, (() => {
        const b = el('button', { class: 'sf', type: 'button', 'data-msg': m.m || '' });
        b.append(m.p && okImg(m.p) ? el('img', { src: m.p, alt: '' }) : el('span', { class: 'ph' }, (m.n || '').slice(0, 3)), el('span', { class: 'role' }, m.r || ''), el('b', {}, m.n || ''), el('i', {}, 'メッセージ ›')); return b;
      })())));
    });
    if (Array.isArray(d.faq)) {
      const f = $('.faq'); $$('details', f).forEach(x => x.remove());
      const more = $('.faqmore', f);
      d.faq.forEach(q => { const a = el('div', { class: 'ans' }); build(a, q.a || ''); more.before(el('details', {}, el('summary', {}, q.q || ''), a)); });
    }
    // 電話番号・メールアドレスは、ページ中の全部の場所をまとめて差し替える
    const c = d.contact || {}, pairs = CONTACT.map(([k, o]) => [o, c[k] || o]);
    window.FC_MAIL = pairs[2][1];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; n = w.nextNode();) {
      if (n.parentNode.nodeName === 'SCRIPT' || n.parentNode.nodeName === 'STYLE') continue;
      const o = origText.get(n) ?? n.data; if (!pairs.some(p => o.includes(p[0]))) continue;
      origText.set(n, o); const v = pairs.reduce((s, [a, b]) => s.split(a).join(b), o); if (n.data !== v) n.data = v;
    }
    $$('a[href^="tel:"]').forEach(a => { const o = origHref.get(a) ?? a.getAttribute('href'); origHref.set(a, o); const p = pairs.find(x => 'tel:' + x[0].replace(/\D/g, '') === o); if (p) a.href = 'tel:' + p[1].replace(/\D/g, ''); });
  };

  let data = {}; const safeApply = d => { try { apply(d); } catch (e) { console.warn(e); } };
  const cached = LS.get('fc_site'); if (cached) { try { data = JSON.parse(cached); safeApply(data); } catch { } }
  const ready = rpc('fc_site').then(d => { const j = JSON.stringify(d); if (j !== JSON.stringify(data)) { data = d; safeApply(d); } LS.set('fc_site', j); }).catch(() => { });

  /* ---------- 編集モード（編集ページの中で開いたときだけ） ---------- */
  if (EDIT) {
    document.head.append(el('style', {}, `[data-e],[data-i]{cursor:pointer!important;outline:2px dashed rgba(196,74,6,.45);outline-offset:3px;border-radius:4px}[data-e]:hover,[data-i]:hover{outline:3px solid #c44a06;background:rgba(255,240,190,.6)}[data-changed]{outline-color:#17797d;outline-style:solid}.fold{display:block!important;max-height:none!important}.foldbtn{display:none!important}`));
    ready.then(() => {
      TE.forEach(e => { if ((data.texts || {})[e.dataset.e] != null) e.dataset.changed = 1; }); IM.forEach(e => { if ((data.images || {})[e.dataset.i]) e.dataset.changed = 1; });
      $$('.two details,#notice').forEach(d => d.open = true);
      const st = JSON.parse(SS.get('fc_edit') || 'null'); if (st) { if (st.nurse) $('.dtabs [data-p=nurse]').click(); scrollTo({ top: st.y, behavior: 'instant' }); }
    });
    addEventListener('click', ev => {
      const t = ev.target.closest('[data-e],[data-i]');
      if (t) {
        ev.preventDefault(); ev.stopPropagation(); SS.set('fc_edit', JSON.stringify({ y: scrollY, nurse: !$('#nurse').hidden }));
        const m = t.dataset.e ? { kind: 'text', key: t.dataset.e, value: (data.texts || {})[t.dataset.e] ?? defT.get(t), def: defT.get(t) } : { kind: 'image', key: t.dataset.i, value: t.src, def: defI.get(t) };
        parent.postMessage({ fc: 1, ...m }, location.origin);
      } else if (ev.target.closest('a[href]')) {
        const h = ev.target.closest('a').getAttribute('href'); if (!h.startsWith('#')) { ev.preventDefault(); ev.stopPropagation(); }
      } else if (ev.target.closest('form')) { ev.preventDefault(); }
    }, true);
    return;
  }
  if (framed) return;

  /* ---------- アクセス計測（名前・IPアドレスなど、個人がわかるものは保存しない） ---------- */
  const ua = navigator.userAgent;
  if (LS.get('fc_skip') === '1' || /bot|crawl|spider|slurp|lighthouse|headless|preview|externalhit/i.test(ua) || navigator.webdriver && !window.FC_TEST || !/^https:$/.test(location.protocol) && !window.FC_TEST) return;
  const uid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  let vid = LS.get('fc_vid'); if (!vid) { vid = uid(); LS.set('fc_vid', vid); }
  const q = new URLSearchParams(location.search);
  let refHost = ''; try { refHost = document.referrer ? new URL(document.referrer).host : ''; } catch { } if (refHost === location.host) refHost = '';
  const ipad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const info = {
    vid, ref: refHost, from: q.get('from') || q.get('utm_source') || '', camp: q.get('utm_campaign') || '',
    app: /\bLine\//i.test(ua) ? 'line' : /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV/.test(ua) ? 'facebook' : '',
    dev: ipad || /iPad|Tablet/i.test(ua) || /Android/.test(ua) && !/Mobile/.test(ua) ? 'タブレット' : /iPhone|Android|Mobile/i.test(ua) ? 'スマホ' : 'パソコン',
    os: ipad || /iPhone|iPad/.test(ua) ? 'iPhone・iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'その他',
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  };
  let last = null; try { last = JSON.parse(SS.get('fc_visit')); } catch { }
  const cont = last && Date.now() - last.t < 18e5;   // 30分以内の読み直しは同じ訪問として数える
  let visit = cont ? last.id : null, secs = cont ? last.s : 0, deep = 0, ev = []; const seen = new Set(), timers = {};
  const started = visit ? Promise.resolve() : rpc('fc_track', { p: info }).then(id => { visit = id; }).catch(() => { });
  const flush = () => { if (!visit) return; SS.set('fc_visit', JSON.stringify({ id: visit, t: Date.now(), s: secs })); const e = ev; ev = []; rpc('fc_ping', { p_visit: visit, p: { secs: String(secs), scroll: String(deep), seen: [...seen], ev: e } }, true).catch(() => { }); };
  const hit = (t, l) => { ev.push({ t, l: (l || '').trim().slice(0, 80) }); if (visit) flush(); };
  started.then(flush);
  setInterval(() => { if (document.visibilityState === 'visible' && secs < 3600) { secs++; if (secs === 15 || secs % 60 === 0) flush(); } }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('scroll', () => { deep = Math.max(deep, Math.min(100, Math.round((scrollY + innerHeight) / document.documentElement.scrollHeight * 100))); }, { passive: true });
  const io = new IntersectionObserver(es => es.forEach(x => { const id = x.target.id || 'recruit'; if (x.isIntersecting) timers[id] ??= setTimeout(() => seen.add(id), 2000); else { clearTimeout(timers[id]); delete timers[id]; } }), { rootMargin: '-35% 0px -35% 0px' });
  ['about', 'service', 'vacancy', 'message', 'detail', 'staff', 'faq', 'recruit', 'contact', 'company'].forEach(i => { const e = i === 'recruit' ? $('#recruit .cd') : document.getElementById(i); if (e) io.observe(e); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a,.sf,.faq summary,summary'); if (!a) return; const h = a.getAttribute('href') || '';
    if (h.startsWith('tel:')) hit('tel', h.slice(4)); else if (h.startsWith('mailto:')) hit('mail', h.slice(7)); else if (/line/.test(h) && /^http/.test(h)) hit('line', 'LINEで相談');
    else if (a.matches('.sf')) hit('staff', $('b', a).textContent); else if (a.matches('.faq summary')) { if (!a.parentNode.open) hit('faq', a.textContent); }
    else if (a.matches('summary') || a.matches('.hb,.pbtn,.obtn,.more')) { if (!a.matches('details[open]>summary')) hit('button', a.textContent); }
  });
  $('#ctform').addEventListener('submit', () => hit('form', 'メールフォーム'));

  /* ---------- アンケート（任意・匿名） ---------- */
  const Q = [
    ['who', 'どなたがご覧になっていますか？', ['ご本人', 'ご家族', 'ケアマネ・相談員・病院', 'お仕事を探している', 'その他']],
    ['gender', '性別を教えてください', ['女性', '男性', '答えない']],
    ['age', '年代を教えてください', ['20代以下', '30代', '40代', '50代', '60代', '70代以上']],
    ['area', 'お住まいはどちらですか？', ['中央区', '北区', '東区', '白石区', '厚別区', '豊平区', '清田区', '南区', '西区', '手稲区', '石狩市', 'その他の北海道', '北海道の外']]];
  const survey = () => {
    document.head.append(el('style', {}, `.fcq{position:fixed;right:16px;bottom:16px;z-index:60;width:min(380px,calc(100vw - 32px));background:#fff;border:3px solid #fde4a5;border-radius:24px;box-shadow:0 12px 34px rgba(74,47,24,.2);padding:16px 18px 14px;font-size:.95rem;line-height:1.6}.fcq h2{font-size:1.05rem;padding-right:44px}.fcq p{font-size:.78rem;color:var(--brown2)}.fcq .o{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.fcq button{font:inherit;color:inherit;cursor:pointer}.fcq .o button{background:var(--teal2);border:2px solid transparent;border-radius:99px;padding:8px 15px;font-weight:700;min-height:44px}.fcq .o button:hover{border-color:var(--teal-d)}.fcq .x{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;background:none;font-size:1.5rem;line-height:1}.fcq .s{border:0;background:none;text-decoration:underline;font-size:.82rem;padding:8px 0}`));
    const box = el('section', { class: 'fcq', 'aria-label': 'かんたんアンケート' }); const close = () => { LS.set('fc_q', String(Date.now())); box.remove(); };
    let i = 0; const ans = {};
    const draw = () => {
      const x = el('button', { class: 'x', type: 'button', 'aria-label': 'アンケートを閉じる' }, '×'); x.onclick = close;
      if (i >= Q.length) { LS.set('fc_q', 'done'); box.replaceChildren(x, el('h2', {}, 'ありがとうございました'), el('p', {}, 'よりよいホームページづくりに役立てます。')); setTimeout(() => box.remove(), 4000); return; }
      const [k, t, o] = Q[i], opts = el('div', { class: 'o' });
      o.forEach(v => { const b = el('button', { type: 'button' }, v); b.onclick = () => { ans[k] = v; rpc('fc_survey', { p_visit: visit, p: ans }).catch(() => { }); i++; draw(); }; opts.append(b); });
      const s = el('button', { class: 's', type: 'button' }, 'この質問をとばす'); s.onclick = () => { i++; draw(); };
      box.replaceChildren(x, el('h2', {}, t), el('p', {}, `かんたんアンケート（${i + 1}／${Q.length}）　お名前などは一切わかりません`), opts, s);
    };
    draw(); document.body.append(box);
  };
  const lastQ = LS.get('fc_q');
  if (lastQ !== 'done' && !(lastQ && Date.now() - +lastQ < 60 * 864e5)) {
    const wait = window.FC_TEST ? 1 : 25;
    const t = setInterval(() => {
      if (secs < wait || deep < 35 || !visit || $('dialog[open]') || document.body.style.overflow === 'hidden' || document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.nodeName)) return;
      clearInterval(t); if ((data.settings || {}).survey !== false) survey();
    }, 1000);
  }
})();
