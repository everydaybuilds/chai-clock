(() => {
  const { countries: C } = globalThis.CHAI_DATA, K = globalThis.ChaiClock;
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const RUN_MS = 7000;
  const S = { job: '9', item: 'tea', a: 'IND', b: 'GBR', pa: null, pb: null };
  const FALLBACK = ['IND', 'GBR', 'USA', 'BRA', 'PHL'];
  let raf = 0, showAll = false;

  // ---- drawing -------------------------------------------------------------
  // Each item is a shape that fills from the bottom while the person works.
  const SHAPES = { // x, y, w, h describe the area that fills
    tea: { d: 'M0 0H46L39 62H7Z', h: 62, w: 46, extra: '' },
    bigmac: { d: 'M2 22C2 4 52 4 52 22ZM0 27H54V34H0ZM3 39H51V46Q51 52 45 52H9Q3 52 3 46Z', h: 52, w: 54, extra: '' },
    food: { d: 'M0 26H60Q58 52 30 52T0 26ZM8 21Q12 4 26 12Q36 -2 46 11Q54 12 53 21Z', h: 52, w: 60, extra: '' },
    iphone: { d: 'M6 0H30Q36 0 36 6V62Q36 68 30 68H6Q0 68 0 62V6Q0 0 6 0Z', h: 68, w: 36, extra: '<path class="ol" d="M13 7H23"/>' },
    own: { d: 'M0 14H50V54H0Z', h: 54, w: 50, extra: '<path class="ol" d="M14 14V9Q14 0 25 0T36 9V14"/>' },
  };
  const TOOLS = { // what is in the worker's hand, drawn from the hand outwards
    1: '<path class="tool" d="M-4 2H30V26H-4Z"/><path class="ol" d="M7 2V-4H19V2M-4 2H30V26H-4Z"/>',
    2: '<path class="tool" d="M0 -20H24V12H0Z"/><path class="ol" d="M0 -20H24V12H0ZM6 -11H18M6 -4H18M6 3H13"/>',
    3: '<path class="fill" d="M4 -2H20L24 10H0Z"/><path class="ol" d="M8 -22V-8L0 10H24L16 -8V-22M5 -22H19"/>',
    4: '<path class="tool" d="M-8 2H34V10H-8Z"/><path class="ol" d="M-8 2H34V10H-8Z"/>',
    5: '<path class="stick" d="M0 0L26 4"/><path class="tool" d="M22 -2H50V6Q50 18 36 18T22 6Z"/><path class="ol" d="M22 -2H50V6Q50 18 36 18T22 6Z"/>',
    6: '<path class="stick" d="M-10 -20L22 42"/><path class="tool" d="M16 38L38 30L36 44Z"/><path class="ol" d="M16 38L38 30L36 44Z"/>',
    7: '<path class="stick" d="M0 4L16 -20"/><path class="tool" d="M4 -28L16 -34L30 -20L22 -12Z"/><path class="ol" d="M4 -28L16 -34L30 -20L22 -12Z"/>',
    8: '<circle class="ol" cx="16" cy="0" r="18" style="stroke-width:6"/><path class="ol" d="M-2 0H34M16 0V18"/>',
    9: '<path class="stick" d="M-10 -34L22 40"/><path class="tool" d="M10 42L32 34L44 56H12Z"/><path class="ol" d="M10 42L32 34L44 56H12Z"/>',
  };
  const shape = (item, side) => {
    const s = SHAPES[item], x = 232 - s.w / 2, y = 128 - s.h;
    return `<g transform="translate(${x} ${y})"><clipPath id="clip${side}"><rect id="level${side}" x="-4" y="${s.h}" width="${s.w + 8}" height="${s.h + 4}"/></clipPath>
      <path class="fill" d="${s.d}" clip-path="url(#clip${side})"/><path class="ol" d="${s.d}"/>${s.extra}</g>`;
  };
  const scene = side => `<svg class="scene" viewBox="0 0 280 170" role="img" aria-label="${K.JOBS[S.job].one} at work, and ${K.ITEMS[S.item].list} filling up as they earn it">
    <path class="wood" d="M184 128H280V136H184ZM194 136H202V168H194ZM262 136H270V168H262Z"/>
    ${shape(S.item, side)}
    <path class="legs" d="M67 122L60 163M87 122L94 163"/>
    <path class="shirt" d="M56 72Q56 58 77 58T98 72V126H56Z"/>
    <circle class="skin" cx="77" cy="37" r="17"/><path class="hair" d="M59 36Q58 16 78 16T96 33Q86 34 82 27Q74 36 59 36Z"/>
    <g id="arm${side}"><path class="limb" d="M80 74L104 96L128 92"/><g transform="translate(130 90)">${TOOLS[S.job]}</g></g></svg>`;
  const mini = () => `<svg viewBox="-3 -3 ${SHAPES[S.item].w + 6} ${SHAPES[S.item].h + 6}" aria-hidden="true"><path style="fill:var(--earned)" d="${SHAPES[S.item].d}"/></svg>`;

  // ---- choices -------------------------------------------------------------
  const options = (el, list, value) => { el.innerHTML = list.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); el.value = value; };
  const mins = side => K.minutesFor(C[S[side]], S.job, S.item, S['p' + side]);
  const lower = s => s[0].toLowerCase() + s.slice(1);
  const place = id => /^(United|Netherlands|Philippines|Bahamas|Maldives|Gambia)/.test(C[id].name) ? 'the ' + C[id].name : C[id].name;

  function lanes() {
    const ok = K.available(C, S.job, S.item).sort((x, y) => C[x].name.localeCompare(C[y].name));
    for (const side of ['a', 'b']) {
      const other = S[side === 'a' ? 'b' : 'a'];
      if (!ok.includes(S[side])) S[side] = FALLBACK.find(id => ok.includes(id) && id !== other) ?? ok.find(id => id !== other) ?? ok[0];
    }
    if (S.a === S.b) S.b = FALLBACK.find(id => ok.includes(id) && id !== S.a);
    for (const side of ['a', 'b']) {
      const U = side.toUpperCase();
      $('lane' + U).innerHTML = `<select id="c${U}" aria-label="${side === 'a' ? 'First' : 'Second'} country"></select>${scene(U)}<p class="need" id="need${U}"></p><div class="got" id="got${U}"></div>`;
      options($('c' + U), ok.map(id => [id, C[id].name]), S[side]);
      $('c' + U).onchange = e => { S[side] = e.target.value; S['p' + side] = null; update(); $('c' + U)?.focus(); };
    }
  }

  function sentence() {
    const a = mins('a'), b = mins('b'), k = K.compare(a, b), J = K.JOBS[S.job], I = K.ITEMS[S.item];
    if (!k) return S.item === 'own' ? 'Type both prices to start.' : 'There is no figure for this choice.';
    const thing = S.item === 'own' ? 'to pay for it' : 'for ' + I.list;
    let s = `${J.one} in ${place(S.a)} works ${K.duration(a)} ${thing}. In ${place(S.b)} it takes ${K.duration(b)}.`;
    if (k.ratio >= 1.05) s += ` That is ${K.times(k.ratio)} as long in ${place(k.faster === 'a' ? S.b : S.a)}.`;
    else s += ' That is about the same.';
    return s;
  }

  // ---- the race ------------------------------------------------------------
  function draw(p) { // p goes from 0 to 1, where 1 is when the slower person has earned it
    const k = K.compare(mins('a'), mins('b'));
    for (const side of ['a', 'b']) {
      const U = side.toUpperCase(), m = mins(side), h = SHAPES[S.item].h;
      const done = k && m ? (k.slow * p) / m + 1e-9 : 0, whole = Math.floor(done);
      // Many fills a second would flicker, so a very fast worker simply shows a full one.
      const fast = k && m && k.slow / m > 12;
      const level = p >= 1 || (fast && whole) ? 1 : done - whole;
      $('level' + U).setAttribute('y', h * (1 - level));
      const n = Math.min(whole, 12);
      const key = n + '|' + whole; if ($('got' + U).dataset.k !== key) { $('got' + U).dataset.k = key; $('got' + U).innerHTML = whole ? mini().repeat(whole > 12 ? 1 : n) + (whole > 12 ? `<span>× ${whole.toLocaleString('en')}</span>` : '') : ''; }
      const swing = p > 0 && p < 1 ? Math.sin(p * RUN_MS / 130) * 7 : 0;
      $('arm' + U).setAttribute('transform', `rotate(${swing.toFixed(2)} 80 74)`);
    }
    $('hand').setAttribute('transform', `rotate(${(p * 360).toFixed(1)} 60 60)`);
    $('elapsed').textContent = k ? (p > 0 ? K.duration(k.slow * p) : '0 min') : '–';
  }
  function run(asked) { // asked is true when someone presses the button, even if their device prefers less motion
    cancelAnimationFrame(raf);
    const k = K.compare(mins('a'), mins('b'));
    if (!k) return draw(0);
    if (still.matches && !asked) return draw(1);
    let t0; draw(0);
    raf = requestAnimationFrame(function step(t) { t0 ??= t; const p = Math.min(1, (t - t0) / RUN_MS); draw(p); if (p < 1) raf = requestAnimationFrame(step); });
  }

  // ---- everything below the race -------------------------------------------
  function rank() {
    const r = S.item === 'own' ? [] : K.ranking(C, S.job, S.item);
    $('rankWrap').hidden = !r.length; if (!r.length) return;
    const max = r.at(-1).min, short = r.length <= 14, all = showAll || short;
    $('rankTitle').textContent = `${K.ITEMS[S.item].list[0].toUpperCase() + K.ITEMS[S.item].list.slice(1)} around the world`;
    $('rankNote').textContent = `Work time for ${lower(K.JOBS[S.job].one)}, shortest first. ` + (S.item === 'tea' ? `Only ${r.length} countries have a tea price with a source I could check. For anywhere else, choose “something else” above and type the price.` : 'Choose a country to put it in the race.');
    const keep = (x, i) => all || i < 5 || i >= r.length - 5 || x.id === S.a || x.id === S.b;
    let html = '', skipped = 0;
    r.forEach((x, i) => {
      if (!keep(x, i)) { skipped++; return; }
      if (skipped) { html += `<li class="gap">${skipped} more</li>`; skipped = 0; }
      const cls = x.id === S.a ? 'isa' : x.id === S.b ? 'isb' : '';
      html += `<li class="${cls}"><button type="button" data-id="${x.id}" title="${x.name}, ${x.year} pay"><span class="who">${x.name}</span><span class="barbox"><span class="bar" style="width:calc((100% - 8.5rem) * ${(x.min / max).toFixed(4)})"></span><span class="val">${K.duration(x.min)}</span></span></button></li>`;
    });
    $('rank').innerHTML = html;
    $('more').hidden = short; $('more').textContent = showAll ? 'Show fewer' : `Show all ${r.length} countries`;
  }
  const money = (v, cur) => `${v.toLocaleString('en', { maximumFractionDigits: 2 })} ${cur}`;
  const MONTHS = 'January February March April May June July August September October November December'.split(' ');
  const when = d => { const [y, m] = d.split('-'); return m ? `${MONTHS[m - 1]} ${y}` : y; };
  function sources() {
    const cell = (side, f) => `<td>${f(C[S[side]], S[side], side)}</td>`;
    const row = (t, f) => `<tr><th scope="row">${t}</th>${cell('a', f)}${cell('b', f)}</tr>`;
    $('srcA').textContent = C[S.a].name; $('srcB').textContent = C[S.b].name;
    const names = { bigmac: 'The Economist', food: 'World Bank', iphone: 'Apple online store' };
    $('src').innerHTML = row('Pay per hour', c => `${money(c.pay[S.job], c.cur)}<small>${c.year}, ${c.survey.replace(/^[A-Z-]+ - /, '')}${c.flags?.[S.job] ? '. The survey method changed that year' : ''}</small>`)
      + row('Price', (c, id, side) => {
        if (S.item === 'own') return S['p' + side] ? `${money(S['p' + side], c.cur)}<small>Typed by you</small>` : 'Not typed yet';
        const i = c.items[S.item], src = i.url ? `<a href="${i.url}">${i.source}</a>` : names[S.item];
        return `${money(i.price, c.cur)}<small>${when(i.date)}, ${src}${i.note ? '. ' + i.note : ''}</small>`;
      })
      + row('Work time', (c, id, side) => K.duration(mins(side)) || 'Not known yet');
  }

  function texts() {
    for (const side of ['a', 'b']) { const m = mins(side); $('need' + side.toUpperCase()).innerHTML = m ? `${K.duration(m)}<small>for ${S.item === 'own' ? 'one' : K.ITEMS[S.item].list}</small>` : ''; }
    $('result').textContent = sentence();
    const ya = C[S.a].year, yb = C[S.b].year;
    $('years').hidden = Math.abs(ya - yb) < 3; $('years').textContent = `These figures are years apart: ${C[S.a].name} ${ya}, ${C[S.b].name} ${yb}. Each country’s pay and price do match in time.`;
    sources();
    const q = new URLSearchParams({ job: S.job, item: S.item, a: S.a, b: S.b }); if (S.item === 'own') { if (S.pa) q.set('pa', S.pa); if (S.pb) q.set('pb', S.pb); }
    try { history.replaceState(null, '', '#' + q); } catch { /* fine when opened as a file */ }
  }
  function update() {
    lanes();
    $('eg').textContent = `This group: ${lower(K.JOBS[S.job].eg)}.`;
    $('own').hidden = S.item !== 'own';
    for (const U of ['A', 'B']) { const id = S[U.toLowerCase()]; $('ownName' + U).textContent = place(id); $('ownCur' + U).textContent = C[id].cur; $('own' + U).value = S['p' + U.toLowerCase()] ?? ''; }
    texts(); rank(); run();
  }

  // ---- picture to share ----------------------------------------------------
  function picture() {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d');
    const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim(), font = (w, s) => `${w} ${s}px ${v('--sign')}`;
    g.fillStyle = v('--ground'); g.fillRect(0, 0, 1200, 630);
    const wrap = (t, x, y, w, lh) => { let l = ''; for (const word of t.split(' ')) { if (g.measureText(l + word).width > w && l) { g.fillText(l.trim(), x, y); y += lh; l = ''; } l += word + ' '; } g.fillText(l.trim(), x, y); return y; };
    g.fillStyle = v('--ink'); g.font = font(700, 50);
    const thing = S.item === 'own' ? 'the same thing' : K.ITEMS[S.item].list;
    let y = wrap(`${K.JOBS[S.job].one} works this long for ${thing}`, 70, 105, 1060, 60) + 85;
    const k = K.compare(mins('a'), mins('b'));
    for (const side of ['a', 'b']) {
      const m = mins(side); g.fillStyle = v('--ink'); g.font = font(600, 34); g.fillText(C[S[side]].name, 70, y);
      g.fillStyle = v('--' + side); g.fillRect(70, y + 18, Math.max(4, 700 * m / k.slow), 56);
      g.fillStyle = v('--ink'); g.font = font(700, 46); g.fillText(K.duration(m), 90 + Math.max(4, 700 * m / k.slow), y + 62); y += 145;
    }
    g.fillStyle = v('--soft'); g.font = font(400, 24); g.fillText(`Chai Clock. Average pay from ILOSTAT, ${C[S.a].year} and ${C[S.b].year}.`, 70, 590);
    return c;
  }
  let sayTimer; const say = t => { $('said').textContent = t; clearTimeout(sayTimer); sayTimer = setTimeout(() => $('said').textContent = '', 4000); };

  // ---- start ---------------------------------------------------------------
  function readLink() {
    const q = new URLSearchParams(location.hash.slice(1));
    if (Object.hasOwn(K.JOBS, q.get('job') ?? '')) S.job = q.get('job');
    if (Object.hasOwn(K.ITEMS, q.get('item') ?? '')) S.item = q.get('item');
    for (const s of ['a', 'b']) { if (Object.hasOwn(C, q.get(s) ?? '')) S[s] = q.get(s); const p = +q.get('p' + s); S['p' + s] = p > 0 && isFinite(p) ? p : null; }
  }
  readLink();
  options($('job'), [9, 5, 8, 7, 6, 4, 3, 2, 1].map(j => [j, K.JOBS[j].list]), S.job);
  options($('item'), Object.entries(K.ITEMS).map(([i, x]) => [i, x.list]), S.item);
  $('ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<line x1="60" y1="11" x2="60" y2="${i % 3 ? 15 : 19}" transform="rotate(${i * 30} 60 60)"/>`).join('');
  $('job').onchange = e => { S.job = e.target.value; update(); };
  $('item').onchange = e => { S.item = e.target.value; showAll = false; update(); };
  $('own').onsubmit = e => e.preventDefault();
  for (const U of ['A', 'B']) $('own' + U).oninput = e => { const v = +e.target.value; S['p' + U.toLowerCase()] = v > 0 ? v : null; texts(); run(); };
  document.querySelector('.top a').onclick = e => { e.preventDefault(); $('data').scrollIntoView(); };
  $('again').onclick = () => { // on a small screen the race sits above the button, so bring it into view first
    const box = document.querySelector('.stage'), r = box.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) box.scrollIntoView({ block: r.height > innerHeight ? 'start' : 'center' });
    run(true);
  };
  $('more').onclick = () => { showAll = !showAll; rank(); };
  $('rank').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (!id || id === S.a || id === S.b) return; S.b = id; update(); document.querySelector('.stage').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' }); };
  $('link').onclick = async () => { if (!location.protocol.startsWith('http')) return say('Links work once this page is online'); try { await navigator.clipboard.writeText(location.href); say('Link copied'); } catch { say('Copy the address from the top of your browser'); } };
  $('picture').onclick = () => { if (!K.compare(mins('a'), mins('b'))) return say('Type both prices first'); picture().toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'chai-clock.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Picture saved to your downloads'); }); };
  addEventListener('hashchange', () => { const before = JSON.stringify(S); readLink(); if (JSON.stringify(S) !== before) { $('job').value = S.job; $('item').value = S.item; update(); } });
  update();
  globalThis.__chai = { state: S, draw, picture }; // used by the browser checks
})();
