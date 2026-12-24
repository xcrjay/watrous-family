// Finding your way in a big tree: a map of all of it,
// and a walk from one person to another.
const Nav = (() => {
  const NEAR = .92;                          // a comfortable reading size
  const $ = s => document.querySelector(s), el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const phone = () => innerWidth < 900, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let app, wrap, map, art, pane, bar, walk = null, playing = 0, showing = 0;
  let zoomed = null, nodes = [], byId = {}, box = null, W = 0, H = 0, T = { x: 0, y: 0, k: 1 }, frame = 0, fit = null;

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
    size(); drawMap(); drawRoute(); place();
  }
  function size() { W = wrap.clientWidth; H = wrap.clientHeight; }
  function moved() { frame = 0; place(); }

  // ---------- the white box on the map: what is on screen now ----------
  function place() {
    if (!zoomed || !box) return;
    if (fit) { const x0 = clamp((-T.x / T.k - box.x) * fit.x, 0, fit.w), y0 = clamp((-T.y / T.k - box.y) * fit.y, 0, fit.h), x1 = clamp(((W - T.x) / T.k - box.x) * fit.x, 0, fit.w), y1 = clamp(((H - (phone() ? 92 : 0) - T.y) / T.k - box.y) * fit.y, 0, fit.h);
      pane.style.transform = `translate(${x0}px,${y0}px)`; pane.style.width = Math.max(8, x1 - x0) + 'px'; pane.style.height = Math.max(8, y1 - y0) + 'px'; }
  }

  // ---------- the map ----------
  function drawMap() {
    const w = art.clientWidth, h = art.clientHeight; if (!w || !box) { fit = null; return; }
    const d = Math.min(2, devicePixelRatio || 1), c = art.getContext('2d'); if (art.width !== w * d) { art.width = w * d; art.height = h * d; } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const plain = document.documentElement.classList.contains('plain');
    fit = { x: w / box.w, y: h / box.h, w, h }; const X = n => (n.x - box.x) * fit.x, Y = n => (n.y - box.y) * fit.y;
    c.lineWidth = .7; c.strokeStyle = plain ? '#5b4a2c66' : '#ffe9c255'; c.beginPath();
    for (const n of nodes) if (n.is_ancestry && n.parent) { const p = n.parent, my = (Y(n) + Y(p)) / 2; c.moveTo(X(p), Y(p)); c.lineTo(X(p), my); c.lineTo(X(n), my); c.lineTo(X(n), Y(n)); } c.stroke();
    const cw = clamp(200 * fit.x, 2, 16), ch = clamp(76 * fit.y, 2, 9), hue = plain ? { blue: '#2f6fd0', purple: '#8a4fd0', yellow: '#b67a12' } : { blue: '#7fb4ff', purple: '#d3b0ff', yellow: '#f2bd5c' };
    const dot = n => { const p = app.person(n.data.id), g = p.color === 'purple' ? 1 : 0; c.fillStyle = hue[p.color] || '#8d9a98'; c.fillRect(X(n) - cw / 2 - g / 2, Y(n) - ch / 2 - g / 2, cw + g, ch + g); };
    nodes.forEach(n => app.person(n.data.id).color !== 'purple' && dot(n)); nodes.forEach(n => app.person(n.data.id).color === 'purple' && dot(n));
    const pin = (n, r, fill) => { if (!n) return; c.beginPath(); c.arc(clamp(X(n), r + 1, w - r - 1), clamp(Y(n), r + 1, h - r - 1), r, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 1.5; c.strokeStyle = plain ? '#fff' : '#0b1114'; c.stroke(); };
    if (walk) { c.lineWidth = 2.2; c.strokeStyle = (plain ? '#b67a12' : '#f2bd5c'); c.beginPath(); walk.shown().forEach((n, i) => i ? c.lineTo(X(n), Y(n)) : c.moveTo(X(n), Y(n))); c.stroke(); pin(byId[walk.legEnd()], 5, plain ? '#1b2326' : '#fff'); pin(byId[walk.steps[walk.i].id], 4.5, '#f2bd5c'); }
    else { pin(byId[app.main()], 4.5, '#f2bd5c'); if (app.picked() !== app.main()) pin(byId[app.picked()], 4.5, plain ? '#1b2326' : '#fff'); }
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
    document.querySelectorAll('#FamilyChart .card_cont').forEach(e => { const id = e.__data__?.data?.id, t = e.querySelector('.tc'); if (t) { t.classList.toggle('way', on.has(id)); t.classList.toggle('here', id === now); t.classList.toggle('pick', !walk && id === app.picked()); } });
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
    size(); drawMap(); drawRoute(); place();
    app.scene(i <= walk.gen ? i : Math.max(1, walk.gen - (i - walk.gen)), s.id);
    clearTimeout(showing); showing = setTimeout(() => app.show(s.id), 280);           // the panel follows once you settle
  }
  function stop() { clearTimeout(playing); playing = 0; const b = bar.querySelector('.play'); b.textContent = 'Play'; b.setAttribute('aria-pressed', false); }
  function play() { if (playing) return stop(); if (walk.i === walk.steps.length - 1) step(0); const b = bar.querySelector('.play'); b.textContent = 'Pause'; b.setAttribute('aria-pressed', true); const on = () => { step(walk.i + 1); if (walk && walk.i < walk.steps.length - 1) playing = setTimeout(on, 2100); else stop(); }; playing = setTimeout(on, 350); }
  function end(quiet) { if (!walk) return; stop(); clearTimeout(showing); walk = null; bar.hidden = true; document.body.classList.remove('walking'); size(); drawRoute(); drawMap(); place(); if (!quiet) app.scene(null); }

  function init(a) {
    app = a; wrap = $('.treewrap');
    map = el('div', 'map', '<canvas></canvas><div class="pane"></div><button class="fold"></button>'); map.setAttribute('role', 'group'); map.setAttribute('aria-label', 'Map of the whole tree'); art = map.querySelector('canvas'); pane = map.querySelector('.pane');
    bar = el('div', 'walk', `<div class="wt"></div><button class="stop" aria-label="End the walk">✕</button><div class="wr"><button class="prev" aria-label="Previous person">‹ Back</button><div class="rail"><div class="marks"></div><input type="range" min="0" value="0" step="1" aria-label="Where you are on the walk"></div><button class="next" aria-label="Next person">Next ›</button><button class="play">Play</button></div>`); bar.hidden = true;
    wrap.append(map, bar);
    let on = true; try { on = localStorage.map !== 'off'; } catch (e) {} mapOn(on);
    map.querySelector('.fold').onclick = () => { const o = map.classList.contains('off'); mapOn(o); try { localStorage.map = o ? 'on' : 'off'; } catch (e) {} size(); drawMap(); place(); };
    let drag = false; art.addEventListener('pointerdown', e => { if (!fit) return; drag = true; art.setPointerCapture(e.pointerId); steer(e); }); art.addEventListener('pointermove', e => drag && steer(e)); for (const n of ['pointerup', 'pointercancel']) art.addEventListener(n, () => drag = false);
    bar.querySelector('.prev').onclick = () => { stop(); step(walk.i - 1); }; bar.querySelector('.next').onclick = () => { stop(); step(walk.i + 1); }; bar.querySelector('.play').onclick = play; bar.querySelector('.stop').onclick = () => end();
    bar.querySelector('input').addEventListener('input', e => { stop(); step(+e.target.value); });
    $('#FamilyChart').addEventListener('pointerdown', () => playing && stop());
    addEventListener('keydown', e => { if (!walk || e.target.closest('input,textarea,select,dialog')) return; const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); stop(); step(walk.i + d); } else if (e.key === 'Escape') end(); });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!box) return; size(); drawMap(); place(); }, 150); });
  }
  // go and look at someone already on show, without redrawing the tree around them
  function visit(id) { if (walk && walk.at[id] !== undefined) { stop(); return step(walk.at[id]); } look(byId[id], readable()); app.show(id); }
  const mark = () => { if (zoomed) { drawRoute(); drawMap(); } };                      // whose details are open
  return { init, tree, start, mark, sees: id => !!byId[id], focus: id => look(byId[id], .78, 0), end: () => end(true), visit, on: () => !!walk, missing: () => walk ? walk.legs[walk.leg].filter(id => !byId[id]) : [] };
})();
