// Finding your way in a big tree: a map of all of it, names that stay readable from far away,
// and a walk from one person to another that keeps the destination in sight.
const Nav = (() => {
  const FAR = .45, NEAR = .92;               // below FAR a card can't be read, so signs take over; NEAR is a comfortable reading size
  const $ = s => document.querySelector(s), el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const phone = () => innerWidth < 900, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let app, wrap, signs, home, goal, map, art, pane, bar, walk = null, playing = 0, showing = 0;
  let zoomed = null, nodes = [], byId = {}, box = null, W = 0, H = 0, T = { x: 0, y: 0, k: 1 }, up = new Map(), blocks = [], picked = 0, frame = 0, fit = null, base = T, floor = 0;

  // ---------- the camera ----------
  const free = () => ({ x: W / 2, y: phone() ? (H - 92) * .5 : H * .54 });
  function look(n, k, ms = 750) { // bring one person to the middle
    if (!n || !zoomed) return; const c = free(), to = d3.zoomIdentity.translate(c.x - n.x * k, c.y - n.y * k).scale(k), s = d3.select(zoomed);
    if (app.still()) ms = 0;
    s.interrupt(); ms ? s.transition().duration(ms).call(zoomed.__zoomObj.transform, to) : s.call(zoomed.__zoomObj.transform, to);
  }
  const readable = () => clamp(T.k, phone() ? .74 : .8, 1.2);

  // ---------- after the tree is drawn ----------
  function tree(chart) {
    nodes = chart.store.getTree().data.filter(n => app.person(n.data.id)); byId = {};
    for (const n of nodes) { const o = byId[n.data.id]; if (!o || (o._toggle < 0 && !(n._toggle < 0)) || (!o.is_ancestry && n.is_ancestry)) byId[n.data.id] = n; }
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const n of nodes) { a = Math.min(a, n.x); b = Math.max(b, n.x); c = Math.min(c, n.y); d = Math.max(d, n.y); }
    box = { x: a - 130, y: c - 70, w: b - a + 260, h: d - c + 140 };
    const z = [...document.querySelectorAll('#FamilyChart, #FamilyChart *')].find(e => e.__zoomObj);
    if (z && z !== zoomed) { zoomed = z; z.__zoomObj.on('zoom.nav', e => { T = e.transform; if (!frame) frame = requestAnimationFrame(moved); }); }
    if (z) T = d3.zoomTransform(z);
    size(); drawMap(); drawRoute(); pick(); place();
  }
  function size() { W = wrap.clientWidth; H = wrap.clientHeight; const o = wrap.getBoundingClientRect();
    blocks = [map, $('.ctrl'), bar, $('.legend'), $('#place b')].filter(e => e && e.offsetWidth).map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; });
    const under = [$('.ctrl'), bar].find(e => e.offsetWidth); floor = under ? under.getBoundingClientRect().top - o.top : H;
  }
  function moved() { frame = 0; place(); if (performance.now() - picked > 160 && !(base && T.k === base.k)) pick(); else { clearTimeout(moved.t); moved.t = setTimeout(pick, 170); } }

  // ---------- signs: names that stay the same size however far out you are ----------
  let pen = null; const under = id => app.year(app.person(id)) || app.rel(id), wide = id => { pen ||= document.createElement('canvas').getContext('2d'); const of = (font, s) => { pen.font = font; return pen.measureText(s).width; }; return Math.min(172, Math.max(of('600 14px Spectral, Georgia, serif', app.person(id).name), of('12px Inter, sans-serif', under(id))) + 28); };
  function worth(n) { const p = app.person(n.data.id), id = n.data.id, r = walk && walk.at[id] !== undefined;
    return (id === app.main() ? 90 : 0) + (walk && id === walk.end ? 100 : 0) + (r ? 40 : 0) + (p.color === 'purple' ? 50 : p.color === 'blue' ? 18 : 4) + (up.has(id) ? 12 : 0) + (p.hollow ? -3 : 0); }
  function pick() {
    picked = performance.now(); const keep = new Map();
    if (T.k < FAR) {
      const most = phone() ? 9 : 26, taken = blocks.slice(), hit = r => taken.some(t => r[0] < t[2] + 6 && r[2] > t[0] - 6 && r[1] < t[3] + 5 && r[3] > t[1] - 5);
      const seen = Object.values(byId).map(n => ({ n, x: n.x * T.k + T.x, y: n.y * T.k + T.y })).filter(o => o.x > 0 && o.x < W && o.y > 0 && o.y < H - (phone() ? 92 : 0)).map(o => (o.w = worth(o.n), o)).sort((a, b) => b.w - a.w);
      const lift = [0, -54, -104, 54, -154, 104, -204, -254];               // no room on the spot? hang it above or below, on a stem
      for (const o of seen) { if (keep.size >= most) break; const id = o.n.data.id, w = wide(id) / 2, x = clamp(o.x, w + 5, W - w - 5); if (Math.abs(x - o.x) > w - 8) continue;
        const was = up.get(id), dy = (was ? [was.dy, ...lift] : lift).find(d => { const y = o.y + d; return y > 26 && y < H - 26 && !hit([x - w, y - 21, x + w, y + 21]); }); if (dy === undefined) continue;
        taken.push([x - w, o.y + dy - 21, x + w, o.y + dy + 21]); keep.set(id, { n: o.n, dy, dx: x - o.x }); }
    }
    for (const [id, s] of up) if (!keep.has(id)) { s.e.remove(); s.stem.remove(); up.delete(id); }
    for (const [id, { n, dy, dx }] of keep) { let s = up.get(id); const p = app.person(id);
      if (!s) { s = { e: el('button', '', `<b>${app.esc(p.name)}</b><small>${app.esc(under(id))}</small>`) }; s.e.dataset.id = id; s.stem = el('i', 'stem'); signs.prepend(s.stem); signs.append(s.e); up.set(id, s); }
      s.n = n; s.dy = dy; s.dx = dx; s.stem.style.height = Math.abs(dy) + 'px'; s.e.className = `sign ${p.color || ''}${walk && walk.at[id] !== undefined ? ' route' : ''}${id === (walk ? walk.end : app.main()) ? ' key' : ''}`; }
    base = null; place();
  }

  // ---------- beacons: which way to someone who is off the screen ----------
  function beacon(e, id, label) {
    const n = id && byId[id]; if (!n) { e.hidden = true; return; }
    const x = n.x * T.k + T.x, y = n.y * T.k + T.y, low = phone() ? 92 : 0;
    if (x > 20 && x < W - 20 && y > 20 && y < H - low - (walk ? 140 : 20)) { e.hidden = true; return; }
    if (e.dataset.key !== label) { e.dataset.key = label; e.innerHTML = label; e.size = 0; } e.hidden = false; e.dataset.id = id;
    const w = (e.size ||= e.offsetWidth) / 2 + 12, top = phone() ? 118 : 112, end = floor - 32, cx = W / 2, cy = (top + end) / 2, dx = x - cx, dy = y - cy;
    const f = Math.min(dx ? (dx > 0 ? W - w - cx : cx - w) / Math.abs(dx) : 9, dy ? (dy > 0 ? end - cy : cy - top) / Math.abs(dy) : 9, 1);
    let px = cx + dx * f, py = cy + dy * f; const m = blocks[0]; if (m && px + w > m[0] && py + 24 > m[1] && py - 24 < m[3]) py = m[1] > H / 2 ? m[1] - 32 : m[3] + 32;
    e.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`; e.firstElementChild.style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg)`;
  }
  const point = (name, sub) => `<i>▲</i><span><b>${app.esc(name)}</b><small>${app.esc(sub)}</small></span>`;
  function place() {
    if (!zoomed || !box) return;
    if (base && base.k === T.k) signs.style.transform = `translate(${T.x - base.x}px,${T.y - base.y}px)`;      // just sliding: move them all at once
    else { base = T; signs.style.transform = ''; for (const s of up.values()) { const x = s.n.x * T.k + T.x, y = s.n.y * T.k + T.y; s.e.style.transform = `translate(${x + s.dx}px,${y + s.dy}px) translate(-50%,-50%)`; s.stem.style.transform = `translate(${x}px,${y + Math.min(0, s.dy)}px)`; } }
    const m = app.main(), here = walk && walk.steps[walk.i];
    if (walk) { const n = walk.legEnd(), left = walk.steps.length - 1 - walk.i; beacon(goal, n, point(app.person(walk.end).name, n === walk.end ? `${left} step${left === 1 ? '' : 's'} to go` : `through ${app.person(n).name}`)); } else goal.hidden = true;
    beacon(home, walk ? here.leg || phone() ? null : walk.steps[0].id : m, point(app.you(walk ? walk.steps[0].id : m), walk ? 'where you started' : 'back to the middle'));
    if (fit) { const x0 = clamp((-T.x / T.k - box.x) * fit.x, 0, fit.w), y0 = clamp((-T.y / T.k - box.y) * fit.y, 0, fit.h), x1 = clamp(((W - T.x) / T.k - box.x) * fit.x, 0, fit.w), y1 = clamp(((H - (phone() ? 92 : 0) - T.y) / T.k - box.y) * fit.y, 0, fit.h);
      pane.style.transform = `translate(${x0}px,${y0}px)`; pane.style.width = Math.max(8, x1 - x0) + 'px'; pane.style.height = Math.max(8, y1 - y0) + 'px'; }
  }

  // ---------- the map ----------
  function drawMap() {
    const w = art.clientWidth, h = art.clientHeight; if (!w || !box) { fit = null; return; }
    const d = Math.min(2, devicePixelRatio || 1), c = art.getContext('2d'); if (art.width !== w * d) { art.width = w * d; art.height = h * d; } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    fit = { x: w / box.w, y: h / box.h, w, h }; const X = n => (n.x - box.x) * fit.x, Y = n => (n.y - box.y) * fit.y;
    c.lineWidth = .7; c.strokeStyle = '#ffe9c255'; c.beginPath();
    for (const n of nodes) if (n.is_ancestry && n.parent) { const p = n.parent, my = (Y(n) + Y(p)) / 2; c.moveTo(X(p), Y(p)); c.lineTo(X(p), my); c.lineTo(X(n), my); c.lineTo(X(n), Y(n)); } c.stroke();
    const cw = clamp(200 * fit.x, 2, 16), ch = clamp(76 * fit.y, 2, 9), hue = { blue: '#7fb4ff', purple: '#d3b0ff', yellow: '#f2bd5c' };
    const dot = n => { const p = app.person(n.data.id), g = p.color === 'purple' ? 1 : 0; c.fillStyle = hue[p.color] || '#8d9a98'; c.fillRect(X(n) - cw / 2 - g / 2, Y(n) - ch / 2 - g / 2, cw + g, ch + g); };
    nodes.forEach(n => app.person(n.data.id).color !== 'purple' && dot(n)); nodes.forEach(n => app.person(n.data.id).color === 'purple' && dot(n));
    const pin = (n, r, fill) => { if (!n) return; c.beginPath(); c.arc(clamp(X(n), r + 1, w - r - 1), clamp(Y(n), r + 1, h - r - 1), r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0b1114'; c.stroke(); };
    if (walk) { c.lineWidth = 2.2; c.strokeStyle = '#f2bd5c'; c.beginPath(); walk.shown().forEach((n, i) => i ? c.lineTo(X(n), Y(n)) : c.moveTo(X(n), Y(n))); c.stroke(); pin(byId[walk.legEnd()], 5, '#fff'); pin(byId[walk.steps[walk.i].id], 4.5, '#f2bd5c'); }
    else pin(byId[app.main()], 4.5, '#f2bd5c');
  }
  function steer(e) { const r = art.getBoundingClientRect(), n = { x: box.x + (e.clientX - r.left) / fit.x, y: box.y + (e.clientY - r.top) / fit.y }; stop();
    if (e.type !== 'pointerdown') return look(n, T.k, 0);
    const far = p => Math.hypot((p.x - n.x) * fit.x, (p.y - n.y) * fit.y);                      // a press lands on whoever is nearest, never on empty sky
    look(nodes.reduce((a, b) => far(b) < far(a) ? b : a), readable(), 450); }
  const mapOn = on => { map.classList.toggle('off', !on); map.querySelector('.fold').textContent = on ? '✕' : 'Map'; map.querySelector('.fold').setAttribute('aria-label', on ? 'Hide the map' : 'Show the map'); };

  // ---------- the walk ----------
  function drawRoute() {
    const lv = d3.select('#FamilyChart .links_view'); lv.selectAll('path.way').remove();
    const on = new Set(walk ? walk.shown().map(n => n.data.id) : []), now = walk && walk.steps[walk.i].id;
    document.querySelectorAll('#FamilyChart .card_cont').forEach(e => { const id = e.__data__?.data?.id, t = e.querySelector('.tc'); if (t) { t.classList.toggle('way', on.has(id)); t.classList.toggle('here', id === now); } });
    if (!walk) return; const L = walk.shown(); let d = '';
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], my = (a.y + b.y) / 2; d += `M${a.x},${a.y}V${my}H${b.x}V${b.y}`; }
    for (const c of ['way glow', 'way']) lv.append('path').attr('class', c).attr('d', d);
  }
  function start(route) { // route: {up: [viewer … shared ancestor], down: [… the person]}
    end(true); const steps = [...route.up.map(id => ({ id, leg: 0 })), ...route.down.map(id => ({ id, leg: 1 }))], last = steps[steps.length - 1].id;
    // going up, the tree hangs from where we started; coming down, from where we are going. Both hold the shared ancestor.
    const single = route.up.length === 1 && route.down.length; if (single) steps[0].leg = 1;
    walk = { steps, i: 0, leg: -1, end: last, at: {}, gen: route.up.length - 1 };
    steps.forEach((s, i) => walk.at[s.id] = i);
    walk.legs = [route.up, [route.up[route.up.length - 1], ...route.down]];
    walk.shown = () => walk.legs[walk.leg].map(id => byId[id]).filter(Boolean);
    walk.legEnd = () => { const L = walk.legs[walk.leg]; return L[L.length - 1]; };
    document.body.classList.add('walking'); bar.hidden = false;
    const from = app.you(steps[0].id), many = steps.length - 1;
    bar.querySelector('.wt').innerHTML = `<b>${app.esc(from)} <span>to</span> ${app.esc(app.person(last).name)}</b><small></small>`;
    const r = bar.querySelector('input'); r.max = many; r.value = 0;
    bar.querySelector('.marks').innerHTML = steps.map((s, i) => app.person(s.id).color === 'purple' ? `<i style="left:${i / many * 100}%"></i>` : '').join('');
    step(0, true);
  }
  function step(i, first) {
    if (!walk) return; i = clamp(i, 0, walk.steps.length - 1); const s = walk.steps[i], was = walk.steps[walk.i], far = Math.abs(i - walk.i); walk.i = i;
    if (s.leg !== walk.leg) {
      const old = byId[was.id], at = old && walk.leg >= 0 ? [old.x * T.k + T.x, old.y * T.k + T.y] : null, L = walk.legs[walk.leg = s.leg];
      app.hang(s.leg ? L[L.length - 1] : L[0], L.length - 1);                       // draws the other tree, which calls tree()
      const n = byId[was.id]; if (n && at) d3.select(zoomed).interrupt().call(zoomed.__zoomObj.transform, d3.zoomIdentity.translate(at[0] - n.x * T.k, at[1] - n.y * T.k).scale(T.k));
    }
    const left = walk.steps.length - 1 - i, p = app.person(s.id);
    bar.querySelector('.wt small').textContent = i ? left ? `${p.name} · ${left} step${left === 1 ? '' : 's'} to go` : `You’ve arrived` : `${left} step${left === 1 ? '' : 's'} · press Next, or drag the slider`;
    const r = bar.querySelector('input'); r.value = i; r.style.setProperty('--p', i / r.max * 100 + '%'); r.setAttribute('aria-valuetext', `${p.name}, step ${i} of ${r.max}`);
    bar.querySelector('.prev').disabled = !i; bar.querySelector('.next').disabled = !left; if (!left) stop();
    look(byId[s.id], phone() ? .78 : NEAR, first ? 900 : far > 1 ? 420 : 750);
    size(); drawMap(); drawRoute(); pick();
    app.scene(i <= walk.gen ? i : Math.max(1, walk.gen - (i - walk.gen)), s.id);
    clearTimeout(showing); showing = setTimeout(() => app.show(s.id), 280);           // the panel follows once you settle
  }
  function stop() { clearTimeout(playing); playing = 0; const b = bar.querySelector('.play'); b.textContent = 'Play'; b.setAttribute('aria-pressed', false); }
  function play() { if (playing) return stop(); if (walk.i === walk.steps.length - 1) step(0); const b = bar.querySelector('.play'); b.textContent = 'Pause'; b.setAttribute('aria-pressed', true); const on = () => { step(walk.i + 1); if (walk && walk.i < walk.steps.length - 1) playing = setTimeout(on, 2100); else stop(); }; playing = setTimeout(on, 350); }
  function end(quiet) { if (!walk) return; stop(); clearTimeout(showing); walk = null; bar.hidden = true; document.body.classList.remove('walking'); size(); drawRoute(); drawMap(); pick(); if (!quiet) app.scene(null); }

  function init(a) {
    app = a; wrap = $('.treewrap');
    signs = el('div', 'signs'); home = el('button', 'beacon'); goal = el('button', 'beacon goal'); home.hidden = goal.hidden = true;
    map = el('div', 'map', '<canvas></canvas><div class="pane"></div><button class="fold"></button>'); map.setAttribute('role', 'group'); map.setAttribute('aria-label', 'Map of the whole tree'); art = map.querySelector('canvas'); pane = map.querySelector('.pane');
    bar = el('div', 'walk', `<div class="wt"></div><button class="stop" aria-label="End the walk">✕</button><div class="wr"><button class="prev" aria-label="Previous person">‹ Back</button><div class="rail"><div class="marks"></div><input type="range" min="0" value="0" step="1" aria-label="Where you are on the walk"></div><button class="next" aria-label="Next person">Next ›</button><button class="play">Play</button></div>`); bar.hidden = true;
    wrap.append(signs, home, goal, map, bar);
    let on = true; try { on = localStorage.map !== 'off'; } catch (e) {} mapOn(on);
    map.querySelector('.fold').onclick = () => { const o = map.classList.contains('off'); mapOn(o); try { localStorage.map = o ? 'on' : 'off'; } catch (e) {} size(); drawMap(); pick(); };
    let drag = false; art.addEventListener('pointerdown', e => { if (!fit) return; drag = true; art.setPointerCapture(e.pointerId); steer(e); }); art.addEventListener('pointermove', e => drag && steer(e)); for (const n of ['pointerup', 'pointercancel']) art.addEventListener(n, () => drag = false);
    signs.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; visit(b.dataset.id); });
    home.onclick = () => walk ? step(0) : look(byId[home.dataset.id], readable()); goal.onclick = () => walk && step(walk.steps.length - 1);
    bar.querySelector('.prev').onclick = () => { stop(); step(walk.i - 1); }; bar.querySelector('.next').onclick = () => { stop(); step(walk.i + 1); }; bar.querySelector('.play').onclick = play; bar.querySelector('.stop').onclick = () => end();
    bar.querySelector('input').addEventListener('input', e => { stop(); step(+e.target.value); });
    $('#FamilyChart').addEventListener('pointerdown', () => playing && stop());
    addEventListener('keydown', e => { if (!walk || e.target.closest('input,textarea,select,dialog')) return; const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); stop(); step(walk.i + d); } else if (e.key === 'Escape') end(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!box) return; size(); drawMap(); pick(); }, 150); });
  }
  // go and look at someone already on show, without redrawing the tree around them
  function visit(id) { if (walk && walk.at[id] !== undefined) { stop(); return step(walk.at[id]); } look(byId[id], readable()); app.show(id); }
  return { init, tree, start, focus: id => look(byId[id], .78, 0), end: () => end(true), visit, on: () => !!walk, missing: () => walk ? walk.legs[walk.leg].filter(id => !byId[id]) : [] };
})();
