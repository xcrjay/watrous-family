// The paintings behind the tree. Each scene has three silhouettes (far, middle, near) and one detailed
// subject, painted once in code when the page opens. world.js lights them, moves them and joins them up.
// Units: one unit is the height of the view, the middle is 0,0 and y runs down.
const Art = (() => {
  const T = Math.PI * 2, { sin, cos, abs, min, max, floor, pow, hypot } = Math;
  const rnd = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const rgb = (a, b, t) => `rgb(${[0, 1, 2].map(i => mix(a[i], b[i], clamp(t)) | 0).join(',')})`;
  let c, w = .8;                                    // the pen, and half the visible width
  const px = t => t * w;

  // ---- drawing kit ----
  const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const rect = (x, y, a, b, f) => { c.fillStyle = f; c.fillRect(x, y, a, b); };
  const dot = (x, y, r, f, ry = r, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry, a, 0, T); c.fill(); };
  const line = (f, wd, ...p) => { c.strokeStyle = f; c.lineWidth = wd; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const at = (x, y, s, r, fn) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); fn(); c.restore(); };
  const grad = (x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const rise = (x, a, k, p) => a * (sin(x * k + p) + .45 * sin(x * k * 2.3 + p * 1.7) + .16 * sin(x * k * 6.1 + p * 3));
  const land = (f, fn) => { c.fillStyle = f; c.beginPath(); c.moveTo(-3, 2); for (let x = -3; x <= 3; x += .006) c.lineTo(x, fn(x)); c.lineTo(3, 2); c.fill(); };
  const blade = (f, x, y, h, lean, wd) => { c.fillStyle = f; c.beginPath(); c.moveTo(x - wd, y); c.quadraticCurveTo(x - wd * .3 + lean * .25, y - h * .6, x + lean, y - h); c.quadraticCurveTo(x + wd * .8 + lean * .3, y - h * .55, x + wd, y); c.fill(); };
  const grass = (f, fn, n, h, seed) => { for (let i = 0; i < n; i++) { const x = (rnd(seed + i) - .5) * 4; blade(f, x, fn(x) + .01, h * (.35 + rnd(seed + i * 3)), (rnd(seed + i * 7) - .5) * h * .9, h * .035); } };
  const tree = (f, x, y, s, seed) => { rect(x - s * .035, y - s * .4, s * .07, s * .42, f); for (const d of [-1, 0, 1]) poly(f, x - s * .02, y - s * .3, x + s * .02, y - s * .3, x + d * s * .22 + s * .008, y - s * .62, x + d * s * .22 - s * .008, y - s * .62); const n = min(230, 40 + s * 700); for (let i = 0; i < n; i++) { const g = i % 9, ga = g * 2.4 + seed, gr = .27 * Math.sqrt(g / 9), a = rnd(seed + i) * T, r = pow(rnd(seed + i * 5), .5) * .17; dot(x + s * (cos(ga) * gr * 1.15 + cos(a) * r), y - s * (.62 - sin(ga) * gr * .85 - sin(a) * r * .75), s * (.016 + .03 * rnd(seed + i * 9)) * (s < .13 ? 1.9 : 1), f, s * (s < .13 ? .05 : .022), a); } };
  const pine = (f, x, y, s) => { for (let i = 0; i < 7; i++) { const k = i / 7, b = s * (.05 + .19 * k); poly(f, x, y - s * (1 - k * .8), x + b, y - s * (.74 - k * .74), x - b, y - s * (.74 - k * .74)); } };
  const canopy = (f, n, y, seed, s) => { for (let i = 0; i < n; i++) { const x = (rnd(seed + i) - .5) * 4, d = .5 + .5 * sin(x * 5 + seed) * sin(x * 2.3 + 1), t = pow(rnd(seed + i * 3), 1.4); dot(x, -.6 + t * y * (.45 + .75 * d), s * (.5 + rnd(seed + i * 5)), f, s * .42, rnd(seed + i * 7) * 3); } };
  const fern = (f, x, y, s, a) => at(x, y, s, a, () => { c.strokeStyle = f; c.lineCap = 'round'; c.lineWidth = .02; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.05, -.5, .38, -.86); c.stroke();
    for (let i = 1; i < 26; i++) { const t = i / 26, X = .1 * t * (1 - t) + .38 * t * t, Y = -(t * (1 - t) + .86 * t * t), l = .3 * sin(Math.PI * pow(t, .55)) * (1 - t * .5) + .02; for (const d of [-1, 1]) { c.fillStyle = f; c.beginPath(); c.moveTo(X, Y + .012); c.quadraticCurveTo(X + d * l * .5, Y - .06, X + d * l, Y + .015 - .1 * t); c.quadraticCurveTo(X + d * l * .5, Y - .012, X, Y - .02); c.fill(); } } });
  // an oak leaf, one unit long, stem at the bottom
  const leafPath = () => { c.beginPath(); c.moveTo(0, .5); const half = (d, t) => { const v = .5 - t, lobe = .5 + .5 * cos(T * (t * 4.1 - .2)), wd = .3 * pow(sin(Math.PI * pow(t, 1.18)), .62) * (.42 + .58 * pow(lobe, .65)); c.lineTo(d * wd, v - .1 * wd / .3 * lobe * (1 - t * .4)); };
    for (let i = 1; i < 70; i++) half(-1, i / 70); c.quadraticCurveTo(0, -.56, .02, -.5); for (let i = 69; i > 0; i--) half(1, i / 70); c.closePath(); };
  const leaf = (x, y, s, r, dark, lit, vein, squash = 1) => at(x, y, s, r, () => { c.scale(squash, 1); c.fillStyle = grad(-.3, -.4, .3, .4, lit, dark); leafPath(); c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(0, -.7, .5, 1.4); c.restore();
    c.strokeStyle = vein; c.lineCap = 'round'; c.lineWidth = .017; c.beginPath(); c.moveTo(0, .66); c.quadraticCurveTo(.012, 0, 0, -.5); c.stroke(); c.lineWidth = .008;
    for (const [k, l] of [[.33,.07],[.12,.16],[-.1,.19],[-.31,.12]]) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, k); c.quadraticCurveTo(d * l * .5, k - .07, d * l, k - .13); c.stroke(); } });

  // ---- the acorn, lit point by point like a solid object ----
  function acornSprite(N = 560) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N), D = im.data;
    const body = v => v < 0 ? 0 : .285 * pow(clamp(1 - pow(v, 3.1)), .56) * (.93 + .1 * sin(v * 2.6)) + (v > .9 ? .012 * (1 - v) * 10 : 0);
    const cup = v => .345 * pow(clamp(1 - pow(abs(v), 2.3)), .5);
    const l = [-.56, -.62, .55], Lh = [-.35, -.42, .84];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + .5) / N - .5, y = (j + .5) / N - .5; let r, nx, ny, nz, col, sp = 0, edge = 1, o = (j * N + i) * 4;
      const vc = (y + .1) / .28, vb = (y + .12) / .56, cr = vc > -1 && vc < .16 + .02 * cos(x * 60) ? cup(vc) : 0;
      if (cr && abs(x) < cr) {                      // the cup, with overlapping scales
        r = cr; nx = x / r; nz = Math.sqrt(1 - nx * nx); const lon = Math.asin(nx), sl = (cup(vc + .02) - cup(vc - .02)) / (.04 * .28); ny = -sl;
        const row = (vc + 1) * 9.5, rr = floor(row), a = lon * 6.4 + (rr % 2) * .5, fx = a - floor(a) - .5, fy = row - rr, id = rnd(rr * 17 + floor(a) * 3.3);
        const b = clamp(1 - hypot(fx * 1.6, (fy - .45) * 1.25)); nx += fx * 1.15; ny += (fy - .35) * 1.05; col = [mix(74, 142, b), mix(56, 112, b), mix(34, 70, b)].map(q => q * (.72 + .5 * id)); if (vc > .02) col = col.map(q => q * .8);
        edge = clamp((r - abs(x)) * N * .7);
      } else if (vb > 0 && vb < 1.06) {             // the nut, with fine grain and a polished highlight
        r = vb < 1 ? body(vb) : 0; const tip = vb > .93 ? .014 * clamp((1.06 - vb) * 9) : 0; r = max(r, tip); if (abs(x) >= r) continue; nx = x / r; nz = Math.sqrt(1 - nx * nx);
        ny = -(body(min(.99, vb + .015)) - body(vb - .015)) / (.03 * .56); const lon = Math.asin(nx) * 34, gr = rnd(floor(lon)) * (1 - (lon - floor(lon))) + rnd(floor(lon) + 1) * (lon - floor(lon));
        const t = clamp(vb * 1.1); col = [mix(196, 122, t), mix(128, 66, t), mix(52, 24, t)].map(q => q * (.78 + .36 * gr)); sp = 1; if (vb < .32) col = col.map(q => q * mix(.4, 1, clamp((vb - .12) * 5))); edge = clamp((r - abs(x)) * N * .7);
      } else continue;
      const n = hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n; const df = clamp(nx * l[0] + ny * l[1] + nz * l[2]), am = .2 + .13 * -ny, rim = pow(1 - nz, 3) * clamp(-nx * .7 - ny * .6 + .25), bounce = clamp(nx * .5 + ny * .6) * .2;
      const h = pow(clamp(nx * Lh[0] + ny * Lh[1] + nz * Lh[2]), 60) * sp;
      D[o] = col[0] * (am + df * 1.25 + bounce * .8) + 255 * (h * .95 + rim * .9); D[o + 1] = col[1] * (am + df * 1.18 + bounce) + 236 * (h * .95 + rim * .75); D[o + 2] = col[2] * (am + df + bounce * .6) + 190 * (h * .95 + rim * .45); D[o + 3] = 255 * edge;
    }
    g.putImageData(im, 0, 0); return cv;
  }

  // ---- a whole oak, grown branch by branch, lit from a low sun on its left ----
  function oakSprite(N = 1300, sunny = 1) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const keep = c; c = cv.getContext('2d'); c.scale(N, N); c.lineCap = 'round';
    let sd = 3; const limb = (x, y, a, l, wd, d) => { const b = (rnd(sd++) - .5) * .9, mx = x + sin(a + b) * l * .5, my = y - cos(a + b) * l * .5, ex = x + sin(a) * l, ey = y - cos(a) * l;
      for (const [k, col, o] of [[1, '#17100d', 0], [.26, `rgba(255,170,92,${.6 * sunny})`, -.34]]) { c.lineWidth = wd * k; c.strokeStyle = col; c.beginPath(); c.moveTo(x + wd * o, y); c.quadraticCurveTo(mx + wd * o, my, ex + wd * o * .6, ey); c.stroke(); }
      if (!d) return; const n = 2 + (rnd(sd++) > .45); for (let i = 0; i < n; i++) limb(ex, ey, clamp(a * .9 + (i / (n - 1) - .5) * 1.15 + (rnd(sd++) - .5) * .5, -1.8, 1.8), l * (.68 + .2 * rnd(sd++)), wd * .6, d - 1); };
    // the crown is many leafy masses, each lit as if it were round
    const masses = []; for (let i = 0; i < 118; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 118), k = 1 + .16 * sin(a * 3 + 1) + .1 * sin(a * 5 + 2); let x = .5 + cos(a) * r * .375 * k, y = .385 + sin(a) * r * .3 * k; if (y > .6) y = .6 + (y - .6) * .4 + .03 * sin(x * 21); masses.push([x, y, .046 + .036 * rnd(i + 3), rnd(i * 7)]); }
    const leaves = ([x, y, R, q], n, deep) => { for (let i = 0; i < n; i++) { const a = rnd(i * 1.3 + q * 900) * T, r = pow(rnd(i * 2.9 + q * 300), .55) * 1.12, dx = cos(a) * r, dy = sin(a) * r * .82, X = x + dx * R, Y = y + dy * R;
      const lit = clamp(.4 - dx * .34 - dy * .42 + (.5 - X) * .75 + (.4 - Y) * .75 + (rnd(i * 5.7 + q) - .5) * .42) * (deep ? .3 : 1), s = .0034 + .0034 * rnd(i * 3.1 + q); dot(X, Y, s, lit < .5 ? rgb([19, 23, 14], [122, 88, 28], lit * 2) : rgb([122, 88, 28], [255, 204, 98], (lit - .5) * 2 * sunny), s * .52, rnd(i * 9 + q) * 3); } };
    masses.filter((m, i) => i % 2).forEach(m => leaves(m, 110, 1));
    for (const [a, l, wd] of [[-.98, .12, .036], [-.5, .14, .044], [.02, .14, .042], [.5, .14, .042], [.98, .115, .034]]) limb(.5 + a * .018, .7, a, l, wd, 4);
    c.fillStyle = grad(.41, 0, .6, 0, '#a86c3c', '#38251a', '#150f0d', '#0d0a0a'); c.beginPath(); c.moveTo(.375, .957); c.bezierCurveTo(.44, .93, .456, .88, .455, .78); c.quadraticCurveTo(.452, .7, .425, .625); c.lineTo(.462, .645); c.lineTo(.485, .59); c.lineTo(.52, .64); c.lineTo(.572, .62); c.quadraticCurveTo(.55, .72, .553, .79); c.bezierCurveTo(.555, .89, .58, .935, .635, .957); c.quadraticCurveTo(.57, .944, .54, .96); c.quadraticCurveTo(.5, .935, .46, .96); c.quadraticCurveTo(.43, .945, .375, .957); c.fill();
    for (let i = 0; i < 150; i++) { const x = .456 + .096 * rnd(i), y = .68 + .23 * rnd(i + 50), l = rnd(i + 5) > .5; line(l ? `rgba(255,190,120,${.26 * (1 - (x - .456) * 9)})` : 'rgba(0,0,0,.3)', .0017, x, y, x + (rnd(i + 9) - .5) * .007, y + .02 + .03 * rnd(i)); }
    masses.map(m => [m, m[1] + m[3] * .16]).sort((p, q) => p[1] - q[1]).forEach(([m]) => { if (rnd(m[3] * 99) > .1) leaves(m, 150, 0); }); c = keep; return cv;
  }
  let oakCv, acornCv; const oakPic = () => oakCv ||= oakSprite(), stamp = (cv, x, y, s) => c.drawImage(cv, x - s / 2, y - s * .952, s, s);

  const melt = () => { const k = '#000', o = 'rgba(0,0,0,0)'; c.save(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = grad(-.5, 0, .5, 0, o, k, k, k, k, k, k, k, k, k, k, o); c.fillRect(-.5, -.5, 1, 1); c.fillStyle = grad(0, .32, 0, .5, k, k, o); c.fillRect(-.5, -.5, 1, 1); c.restore(); }; // soft edges, so it sits in the scene

  // ---- buildings ----
  const glow = '#ffd98a';
  const pane = (x, y, a, b, on = 1) => { rect(x - a * .14, y - b * .1, a * 1.28, b * 1.2, 'rgba(12,10,14,.75)'); rect(x, y, a, b, on ? glow : '#27303f'); if (on) rect(x, y + b * .5, a, b * .5, '#ffb95c'); line('rgba(40,22,10,.8)', a * .09, x + a / 2, y, x + a / 2, y + b); line('rgba(40,22,10,.8)', a * .09, x, y + b / 2, x + a, y + b / 2); };
  // a gabled house seen from one corner: long front on the left, gable end on the right
  const house = (x, y, s, o = {}) => { const { wall = ['#8f7d74', '#453c46'], side = '#2c2733', roof = ['#6a4a48', '#2a2029'], h = .42, rf = .36, l = .82, g = .34, on = 1, thatch = 0 } = o;
    at(x, y, s, 0, () => { c.fillStyle = grad(-l, 0, 0, 0, ...wall); c.fillRect(-l, -h, l, h + .03); poly(side, 0, -h, g / 2, -h - rf, g, -h + .02, g, .02, 0, .03);
      for (let i = 1; i < 9; i++) line('rgba(0,0,0,.16)', .006, -l, -h + i * h / 9, 0, -h + i * h / 9);
      for (const k of [.1, .29, .62, .81]) pane(-l + k * l, -h * .72, .085, .14, on); rect(-l * .5 - .05, -h * .7, .1, h * .73, '#1e1519'); rect(-l * .5 - .035, -h * .62, .07, h * .12, on ? glow : '#222'); pane(g / 2 - .035, -h * .7, .06, .13, on); pane(g / 2 - .03, -h - .06, .055, .1, on);
      const e = thatch ? .07 : .04; c.fillStyle = grad(0, -h - rf, 0, -h + .05, ...roof); c.beginPath(); c.moveTo(-l - e, -h + e); if (thatch) { c.quadraticCurveTo(-l + .02, -h - rf * .9, -l + g / 2, -h - rf - .03); c.lineTo(g / 2, -h - rf - .03); c.quadraticCurveTo(.06, -h - .06, -.02, -h + e); } else { c.lineTo(-l + g / 2 - .02, -h - rf - .01); c.lineTo(g / 2, -h - rf - .01); c.lineTo(-.02, -h + e); } c.fill();
      for (let i = 0; i < 40; i++) { const t = rnd(i + s * 99), u = rnd(i + 40), X = mix(-l, 0, u), Y = mix(-h - rf, -h, t); line(`rgba(255,200,150,${.05 + .08 * rnd(i)})`, .005, X + g / 2 * (1 - t), Y, X + g / 2 * (1 - t) - .03, Y + .05); }
      line(thatch ? '#caa878' : '#c08a72', .012, -l + g / 2, -h - rf - .012, g / 2, -h - rf - .012); line(side, .035, g / 2, -h - rf, g + .03, -h + .05); line('rgba(255,190,130,.35)', .008, g / 2, -h - rf - .012, g + .03, -h + .035);
      rect(-l * .5 + .06, -h - rf - .17, .13, .22, '#4a3436'); rect(-l * .5 + .06, -h - rf - .17, .035, .2, '#a06f5c'); rect(-l * .5 + .045, -h - rf - .19, .16, .035, '#2b2026'); }); };
  const barn = (x, y, s) => at(x, y, s, 0, () => { c.fillStyle = grad(-.4, 0, .4, 0, '#a2463a', '#5c2630', '#33182a'); c.beginPath(); for (const p of [[-.4, .02], [-.4, -.5], [-.27, -.74], [0, -.9], [.27, -.74], [.4, -.5], [.4, .02]]) c.lineTo(...p); c.fill();
    for (let i = -7; i < 8; i++) line('rgba(0,0,0,.2)', .006, i * .053, .02, i * .053, -.9 + abs(i) * .055); line('#d8a184', .03, -.45, -.46, -.29, -.76, 0, -.93, .29, -.76, .45, -.46); poly('#241019', .4, .02, .4, -.5, .27, -.74, .1, -.88, .74, -.82, .95, -.5, .95, .02); poly('#3a2a38', .3, -.76, 0, -.93, .62, -.88, .82, -.76, 1, -.46, .46, -.46);
    rect(-.16, -.38, .32, .4, '#1c0e14'); rect(-.03, -.38, .06, .4, '#ffb95c'); line('#d8a184', .018, -.17, .02, -.17, -.39, .17, -.39, .17, .02); pane(-.05, -.66, .1, .11); });
  const wall = (x0, x1, fn, h, f, seed, lit) => { const n = floor((x1 - x0) / h * 1.6); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const x = mix(x0, x1, (i + (r % 2) * .5) / n), k = rnd(seed + i * 3 + r * 77), y = fn(x) - r * h * .34; dot(x, y, h * (.3 + .14 * k), rgb(f, lit, k * .55), h * .19); dot(x - h * .06, y - h * .06, h * .16, rgb(f, lit, .45 + k * .5), h * .05); } };

  // ---- the ship: three masts, square sails full of wind, moonlight from the left ----
  const ship = () => { const hull = '#1c1716'; c.lineCap = 'round';
    const sail = (x, y0, y1, a, b, bel, t = 0) => { c.fillStyle = grad(x - a, y0, x + b + bel, y1, '#f3ead2', '#b9b2ac', '#4d5366'); c.beginPath(); c.moveTo(x - a, y0 + t); c.lineTo(x + a, y0 - t); c.quadraticCurveTo(x + b + bel * 1.9, mix(y0, y1, .55), x + b + bel * .55, y1 - t); c.quadraticCurveTo(x + bel, y1 - .028, x - b + bel * .2, y1 + t); c.quadraticCurveTo(x - a + bel * .9, mix(y0, y1, .5), x - a, y0 + t); c.fill();
      c.save(); c.clip(); for (let i = 1; i < 6; i++) { const k = i / 6; c.strokeStyle = 'rgba(40,40,60,.16)'; c.lineWidth = .0022; c.beginPath(); c.moveTo(mix(x - a, x + a, k), y0); c.quadraticCurveTo(mix(x - a, x + a, k) + bel * 1.4, mix(y0, y1, .5), mix(x - b, x + b, k) + bel * .4, y1); c.stroke(); } c.restore(); line('#2b2320', .0065, x - a - .012, y0 + t, x + a + .012, y0 - t); };
    const M = [[-.225, .56, .8], [.0, .72, 1], [.21, .6, .85]];
    c.strokeStyle = 'rgba(150,150,170,.5)'; c.lineWidth = .0014; for (const [m, h] of M) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(m + d * (.03 + i * .014), -.07); c.lineTo(m, -h * .66); c.stroke(); }
    line('#b9b2ac', .0016, .52, -.245, .21, -.58, 0, -.7, -.225, -.54, -.4, -.2); line('#b9b2ac', .0016, .47, -.215, .21, -.4); line('#b9b2ac', .0016, .52, -.245, .21, -.52);
    for (const [m, h] of M) { c.strokeStyle = '#2b2320'; c.lineWidth = .013; c.beginPath(); c.moveTo(m, -.04); c.lineTo(m, -h); c.stroke(); }
    poly('#b7b0ac', .505, -.24, .235, -.5, .3, -.17); poly('#8d8a92', .44, -.2, .23, -.36, .26, -.12);
    sail(.21, -.545, -.425, .058, .078, .03, .003); sail(.21, -.405, -.15, .088, .098, .046, .004); sail(0, -.665, -.545, .062, .086, .034, .003); sail(0, -.525, -.35, .096, .11, .046, .004); sail(0, -.33, -.115, .114, .12, .05, .004); sail(-.225, -.515, -.385, .058, .078, .032, .003);
    c.fillStyle = grad(-.33, -.4, -.12, -.1, '#e9dfc8', '#565a6c'); c.beginPath(); c.moveTo(-.34, -.16); c.lineTo(-.185, -.375); c.quadraticCurveTo(-.1, -.25, -.155, -.15); c.quadraticCurveTo(-.25, -.125, -.34, -.16); c.fill();
    for (const [m, h, k] of M) { c.fillStyle = '#a8322c'; c.beginPath(); c.moveTo(m, -h - .003); c.quadraticCurveTo(m + .035, -h - .02, m + .075 * k, -h + .002); c.quadraticCurveTo(m + .04, -h + .004, m, -h + .02); c.fill(); }
    line('#2b2320', .011, .32, -.09, .53, -.25);
    c.fillStyle = grad(0, -.2, 0, .07, '#5d3f2c', '#2a1b17', '#0c0a0f'); c.beginPath(); c.moveTo(-.425, -.215); c.lineTo(-.3, -.19); c.lineTo(-.285, -.12); c.lineTo(-.15, -.095); c.lineTo(-.13, -.055); c.quadraticCurveTo(.06, -.035, .2, -.062); c.lineTo(.215, -.105); c.lineTo(.36, -.135); c.quadraticCurveTo(.35, -.03, .285, .06); c.quadraticCurveTo(0, .09, -.32, .06); c.quadraticCurveTo(-.41, -.03, -.425, -.215); c.fill();
    c.save(); c.clip(); for (let i = 0; i < 9; i++) { c.strokeStyle = i % 3 ? 'rgba(0,0,0,.32)' : 'rgba(214,160,90,.5)'; c.lineWidth = .0028; c.beginPath(); c.moveTo(-.44, -.17 + i * .027); c.quadraticCurveTo(0, -.03 + i * .022, .38, -.115 + i * .027); c.stroke(); } c.fillStyle = grad(-.44, 0, -.26, 0, 'rgba(190,210,255,.4)', 'rgba(190,210,255,0)'); c.fillRect(-.5, -.3, .3, .5); c.restore();
    line('#d9a45c', .005, -.425, -.217, -.3, -.192); line('#c08d4e', .004, -.285, -.122, -.15, -.097); line('#c08d4e', .004, .215, -.107, .36, -.137);
    for (const [x, y] of [[-.395, -.155], [-.365, -.15], [-.335, -.143], [-.1, -.0], [-.03, .004], [.04, .004], [.11, -.001]]) { rect(x, y, .015, .018, glow); } line(hull, .004, -.425, -.21, -.44, -.26); dot(-.44, -.268, .0085, glow, .012);
    for (let i = 0; i < 7; i++) { const x = -.12 + i * .045; dot(x, -.066 + .006 * rnd(i), .0045, '#151119'); rect(x - .004, -.063, .008, .02, '#151119'); } };

  // ---- the seven scenes. paint.far/mid/near are silhouettes; subject is painted in colour around `hero` ----
  const S = [
    { name: 'The acorn', hero: [.44, .17, .8], paint: {
      far(f) { for (let i = 0; i < 30; i++) { const x = -2 + i * .14 + .1 * rnd(i), t = .012 + .03 * rnd(i + 4); poly(f, x - t, -1, x + t, -1, x + t * 1.5, .3, x - t * 1.5, .3); if (i % 2) line(f, t * .5, x, -.25 - .2 * rnd(i), x + (rnd(i + 2) - .5) * .5, -.7); } land(f, x => .17 - rise(x, .02, 3, 1)); canopy(f, 1500, .34, 5, .02); },
      mid(f) { for (let i = 0; i < 11; i++) { const x = -1.9 + i * .37 + .16 * rnd(i + 30), t = .035 + .05 * rnd(i + 14); c.fillStyle = f; c.beginPath(); c.moveTo(x - t, -1); c.lineTo(x + t, -1); c.quadraticCurveTo(x + t, .1, x + t * 2.4, .3); c.lineTo(x - t * 2.4, .3); c.quadraticCurveTo(x - t, .1, x - t, -1); c.fill(); } const g = x => .24 - rise(x, .022, 3, 2); land(f, g); for (let i = 0; i < 34; i++) { const x = (rnd(i + 60) - .5) * 4; fern(f, x, g(x) + .02, .12 + .1 * rnd(i), (rnd(i + 8) - .7) * 1.5); } canopy(f, 2600, .27, 50, .021); },
      near(f) { const g = x => .455 - rise(x, .012, 2.6, 4); land(f, g); grass(f, g, 420, .06, 7); for (let i = 0; i < 16; i++) { const x = (rnd(i + 160) - .5) * 4; if (abs(x - .44 * w) < .3) continue; fern(f, x, g(x) + .03, .26 + .14 * rnd(i), (rnd(i + 18) - .7) * 1.7); } canopy(f, 900, .13, 90, .03); } },
      subject() { // moss, leaf litter and the acorn; the frame is one unit across, middle at 0,0
        const top = x => .2 + .3 * pow(abs(x) * 1.9, 2.4) - .02 * sin(x * 13); c.fillStyle = grad(0, .15, 0, .5, '#31471d', '#101a10'); c.beginPath(); c.moveTo(-.5, .5); for (let x = -.5; x <= .5; x += .01) c.lineTo(x, min(.5, top(x))); c.lineTo(.5, .5); c.fill();
        for (let i = 0; i < 5200; i++) { const x = (rnd(i) - .5) * .98, t = rnd(i + 7000), y = top(x) + t * t * .28; if (y > .5) continue; const l = clamp(.62 - x * .9 - t * .9 + (rnd(i * 3) - .5) * .6), h = .012 + .02 * rnd(i * 5); line(rgb([22, 38, 16], [190, 206, 84], l), .0022, x, y + .004, x + (rnd(i * 7) - .5) * .014, y - h); }
        leaf(-.27, .24, .34, -1.95, '#5a2c12', '#d98a35', '#3b1c0c', .8); leaf(.28, .235, .36, 1.75, '#4b2410', '#c4702a', '#331708', .75); leaf(-.12, .3, .3, 2.6, '#6b3a14', '#eab04c', '#46240d', .7); leaf(.16, .315, .27, -2.5, '#5a3312', '#d99a40', '#3d200b', .7);
        c.save(); const s = c.createRadialGradient(.03, .22, 0, .03, .22, .24); s.addColorStop(0, 'rgba(6,10,4,.85)'); s.addColorStop(1, 'rgba(6,10,4,0)'); c.fillStyle = s; c.translate(0, .13); c.scale(1, .42); c.fillRect(-.4, -.2, .8, .8); c.restore();
        at(.01, .03, .54, .42, () => { c.strokeStyle = '#5a4327'; c.lineCap = 'round'; c.lineWidth = .045; c.beginPath(); c.moveTo(0, -.34); c.quadraticCurveTo(-.01, -.47, -.09, -.53); c.stroke(); c.strokeStyle = '#d6ac6a'; c.lineWidth = .012; c.beginPath(); c.moveTo(-.015, -.36); c.quadraticCurveTo(-.03, -.47, -.1, -.54); c.stroke(); c.drawImage(acornCv ||= acornSprite(), -.5, -.5, 1, 1); });
        for (let i = 0; i < 620; i++) { const x = (rnd(i + 90) - .5) * .62, y = .235 + .07 * rnd(i + 4) + .3 * x * x, l = clamp(.7 - x * 1.2 + (rnd(i * 3) - .5) * .7); line(rgb([30, 50, 18], [206, 220, 96], l), .0026, x, y + .02, x + (rnd(i * 7) - .5) * .02, y - .022 * rnd(i * 5)); }
        for (let i = 0; i < 26; i++) { const x = (rnd(i + 300) - .5) * .8, y = top(x) + .05 * rnd(i) - .01, r = .003 + .004 * rnd(i + 5); dot(x, y, r, 'rgba(210,240,200,.4)'); dot(x - r * .3, y - r * .3, r * .4, '#fff'); } } },
    { name: 'The sapling', hero: [.46, .06, .8], paint: {
      far(f) { const g = x => .06 - rise(x, .02, 3, .5); land(f, g); for (let i = 0; i < 70; i++) { const x = -2.1 + i * .06; tree(f, x, g(x) + .03, .12 + .16 * rnd(i), i * 31); } },
      mid(f) { const g = x => .2 - rise(x, .025, 2, 1.4); land(f, g); grass(f, g, 900, .045, 3); for (let i = 0; i < 6; i++) { const x = -1.8 + i * .75; tree(f, x + .2 * rnd(i), g(x) + .03, .3 + .16 * rnd(i + 5), i * 17 + 5); } },
      near(f) { const g = x => .42 - rise(x, .018, 3, .2); land(f, g); grass(f, g, 900, .15, 11); for (let i = 0; i < 44; i++) { const x = (rnd(i + 5) - .5) * 4, h = .1 + .12 * rnd(i + 50), y = g(x); blade(f, x, y, h, .01, .0022); dot(x + .01, y - h, .007, f, .012); } } },
      subject() { for (let i = 0; i < 900; i++) { const x = (rnd(i) - .5) * .5, y = .43 + .05 * rnd(i + 70), l = clamp(.7 - x * 2 + (rnd(i * 3) - .5) * .6); blade(rgb([24, 44, 20], [196, 210, 92], l * (1 - abs(x) * 1.6)), x, y, .02 + .06 * rnd(i * 5) * (1 - abs(x) * 1.8), (rnd(i * 7) - .5) * .04, .0022); }
        c.lineCap = 'round'; const stem = t => [.02 * sin(t * 4.2), .45 - t * .74]; for (let i = 0; i < 60; i++) { const [x, y] = stem(i / 60), [a, b] = stem((i + 1) / 60); line('#33261a', .013 * (1.15 - i / 60), x, y, a, b); line('#d9a765', .0036 * (1.1 - i / 60), x - .0042 * (1 - i / 80), y, a - .0042 * (1 - i / 80), b); }
        const L = [[.3, -1, .15, .19], [.4, 1, .17, .22], [.52, -1, .17, .24], [.62, 1, .16, .24], [.72, -1, .13, .23], [.8, 1, .12, .22], [.88, -1, .08, .2], [.92, 1, .07, .19]];
        for (const back of [1, 0]) for (const [t, d, l, s] of L) { const [x, y] = stem(t), ex = x + d * l * (back ? .55 : 1), ey = y - (back ? .1 : .055); if (!back) { c.strokeStyle = '#4a3622'; c.lineWidth = .0055; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * l * .5, y - .05, ex, ey); c.stroke(); }
          const r = d * (back ? .55 : 1.15) + .1 * sin(t * 30), q = back ? .8 : 1; back ? leaf(ex + sin(r) * s * .3, ey - cos(r) * s * .3, s * q, r, '#1f4a1c', '#5f8f2c', '#1c3a14', .8) : leaf(ex + sin(r) * s * .5, ey - cos(r) * s * .5, s, r, '#4f8a22', '#e6ef7c', 'rgba(48,84,20,.8)', .95); }
        const [x, y] = stem(1); leaf(x - .035, y - .06, .17, -.55, '#5f9a26', '#f2f58c', 'rgba(60,96,24,.8)', .8); leaf(x + .045, y - .055, .16, .75, '#4c8a24', '#d6e86c', 'rgba(48,84,20,.8)', .8); leaf(x, y - .09, .19, .05, '#6aa22a', '#fbf7a0', 'rgba(70,104,24,.8)', .85); } },
    { name: 'The oak', hero: [.34, .02, 1.12], paint: {
      far(f) { land(f, x => .1 - rise(x, .045, 1.7, 0)); }, mid(f) { const g = x => .19 - rise(x, .03, 2.1, 2); land(f, g); for (let i = 0; i < 60; i++) { const x = -2.1 + i * .07; if (rnd(i + 3) > .3) tree(f, x, g(x) + .015, .05 + .05 * rnd(i), i * 13); } },
      near(f) { const g = x => .4 - rise(x, .014, 2, 1); land(f, g); grass(f, g, 1500, .055, 21); } },
      subject() { c.drawImage(oakPic(), -.5, -.5, 1, 1); for (let i = 0; i < 1300; i++) { const x = (rnd(i) - .5) * .62, l = clamp(.6 - x * 1.6 + (rnd(i * 3) - .5) * .7) * (1 - abs(x) * 1.6); blade(rgb([20, 20, 12], [240, 176, 80], l), x, .462 + .03 * rnd(i + 9), .01 + .026 * rnd(i * 5), (rnd(i * 7) - .5) * .02, .0014); } } },
    { name: 'The farm', hero: [.36, .11, .86], paint: {
      far(f) { land(f, x => .02 - rise(x, .06, 2.1, 1.1)); }, mid(f) { const g = x => .12 - rise(x, .05, 1.8, 2.8); land(f, g); for (let i = 0; i < 90; i++) { const x = -2.1 + i * .047; if (rnd(i) > .25) tree(f, x, g(x) + .01, .035 + .045 * rnd(i + 4), i * 7); } },
      near(f) { const g = x => .4 - rise(x, .02, 1.7, .8); land(f, g); grass(f, g, 1300, .05, 41); for (let i = -30; i < 31; i++) { const x = i * .075, y = g(x); rect(x - .004, y - .062, .008, .08, f); } for (const o of [.05, .03]) { c.strokeStyle = f; c.lineWidth = .006; c.beginPath(); for (let x = -2.3; x < 2.3; x += .075) c.lineTo(x, g(x) - o + .004 * sin(x * 40)); c.stroke(); } } },
      lights: [[-.17, .16, .5], [-.03, .16, .5], [.23, .17, .45], [-.1, .13, .28]], smoke: [-.055, -.055],
      subject() { const g = x => .225 + .035 * pow(abs(x) * 2, 3) - .006 * sin(x * 9); stamp(oakPic(), -.25, .25, .46); c.save(); c.globalCompositeOperation = 'source-atop'; rect(-.6, -.3, .6, .6, 'rgba(58,28,58,.42)'); c.restore();
        c.fillStyle = grad(0, .2, 0, .5, '#4a3444', '#17131f'); c.beginPath(); c.moveTo(-.5, .5); for (let x = -.5; x <= .5; x += .01) c.lineTo(x, g(x)); c.lineTo(.5, .5); c.fill(); poly('rgba(255,176,110,.32)', -.075, .235, -.045, .235, .05, .42, -.1, .42);
        barn(.23, .236, .19); house(.03, .235, .3); for (let i = 0; i < 2300; i++) { const x = (rnd(i) - .5) * .98, y = g(x) + .012 + .2 * pow(rnd(i + 70), 1.6), l = clamp(.42 - x * .5 + (rnd(i * 3) - .5) * .7 - (y - .22) * 2.2); if (y < .5) blade(rgb([26, 20, 32], [232, 142, 96], l), x, y, .008 + .016 * rnd(i * 5), (rnd(i * 7) - .5) * .012, .0012); } wall(-.48, -.14, x => .3 + .05 * x, .016, [38, 32, 46], 5, [214, 150, 120]); wall(.04, .48, x => .3 + .06 * x, .016, [32, 27, 42], 9, [190, 128, 112]); melt(); } },
    { name: 'The harbor', hero: [.3, .04, 1.02], water: .17, paint: {
      far(f) { c.fillStyle = f; c.beginPath(); c.moveTo(-3, .104); for (let x = -3; x <= 3; x += .01) c.lineTo(x, min(.104, .1 - .05 * clamp((-x - w * .15) * 1.6) * (1 + .3 * sin(x * 9) + .12 * sin(x * 31)) - .03 * clamp((x - w * .7) * 3))); c.lineTo(3, .104); c.fill(); }, mid(f) { },
      near(f) { const g = x => .47 - .1 * pow(clamp((-x - w * .25) / (w * .9)), 1.4) - .035 * abs(sin(x * 9)) * clamp(-x * 2) - rise(x, .008, 6, 1); land(f, g); grass(f, x => g(x) + .006, 700, .05, 77); for (let i = 0; i < 5; i++) pine(f, -w * (.62 + i * .11), g(-w * (.62 + i * .11)) + .02, .2 + .12 * rnd(i + 3)); } },
      lamp: [.335, -.2], lights: [[-.255, .1, .35], [-.13, .1, .4], [.01, .095, .4], [.125, .11, .3], [-.06, .155, .3]],
      subject() { const g = x => .125 - .055 * clamp((x + .02) * 3) * (1 + .2 * sin(x * 20)) + .06 * pow(clamp((-x - .33) * 6), 2) + .09 * pow(clamp((x - .4) * 10), 2);
        for (let i = 0; i < 15; i++) { const x = -.36 + i * .05; pine(i % 2 ? '#0c1a26' : '#122431', x, g(x) + .01, .07 + .06 * rnd(i + 2)); }
        c.fillStyle = grad(0, .05, 0, .16, '#2b3b49', '#0a121c'); c.beginPath(); c.moveTo(-.47, .152); for (let x = -.44; x <= .48; x += .004) c.lineTo(x, min(.152, g(x) + .004 * sin(x * 160))); c.lineTo(.485, .152); c.fill();
        for (let i = 0; i < 420; i++) { const x = mix(-.42, .47, rnd(i)), y = mix(g(x) + .01, .152, rnd(i + 80)); if (y < .152) dot(x, y, .004 + .008 * rnd(i + 5), rgb([12, 20, 30], [92, 98, 108], rnd(i * 3) * .8), .003 + .003 * rnd(i)); }
        const o = { wall: ['#8993a0', '#3a4759'], side: '#223044', roof: ['#3d4a5e', '#182232'] }, q = { wall: ['#7a7282', '#39394d'], side: '#1f2838', roof: ['#4b4354', '#1c2031'] };
        house(-.2, .128, .13, o); house(.05, .118, .125, o); house(.17, .118, .1, q); house(-.31, .135, .1, q);
        const m = -.105; rect(m - .034, -.02, .068, .145, '#aab2bd'); rect(m + .008, -.02, .026, .145, '#58677b'); for (const y of [.0, .05]) { pane(m - .024, y, .013, .028); pane(m + .012, y, .013, .028); } rect(m - .024, -.055, .048, .036, '#bcc3cc'); rect(m + .006, -.055, .018, .036, '#667589'); poly('#8c97a6', m - .027, -.054, m, -.175, m + .027, -.054); poly('#3f4d61', m, -.175, m + .027, -.054, m + .004, -.054); line('#cdd3da', .002, m, -.175, m, -.195); house(-.07, .13, .115, o);
        rect(-.1, .139, .2, .005, '#6b5a52'); for (let i = 0; i < 11; i++) rect(-.1 + i * .0195, .139, .004, .022, '#2a2529'); for (const [x, h, d] of [[.13, .13, 1], [-.15, .1, -1]]) { line('#2a2529', .003, x, .15, x, .15 - h); line('#2a2529', .002, x, .15 - h * .85, x + d * .035, .145); line('#2a2529', .0016, x, .15 - h, x - d * .03, .146); c.fillStyle = '#2a2326'; c.beginPath(); c.moveTo(x - .04, .14); c.quadraticCurveTo(x, .149, x + .042, .137); c.quadraticCurveTo(x + .032, .158, x + .02, .158); c.lineTo(x - .026, .158); c.fill(); }
        const L = .335, b = g(L) + .012; c.fillStyle = grad(L - .028, 0, L + .028, 0, '#f4ead8', '#b5b8c2', '#465368'); c.beginPath(); c.moveTo(L - .028, b); c.lineTo(L - .0165, -.178); c.lineTo(L + .0165, -.178); c.lineTo(L + .028, b); c.fill(); for (const y of [-.12, -.03]) pane(L - .005, y, .009, .017);
        rect(L - .024, -.183, .048, .007, '#232c3b'); rect(L - .013, -.212, .026, .03, '#fff1c4'); for (const k of [-.013, -.004, .005, .0115]) rect(L + k, -.212, .0018, .03, '#232c3b'); poly('#8f3b35', L - .018, -.211, L, -.236, L + .018, -.211); dot(L, -.238, .003, '#cdd3da'); house(L - .04, g(L - .05) + .012, .062, q); } },
    { name: 'The crossing', hero: [.3, .0, .78], water: .215, paint: { far() { }, mid() { }, near() { } }, lights: [[-.426, .039, .5], [-.355, .147, .35], [.02, .285, .25]],
      subject() { at(-.03, .28, .9, 0, ship); } },
    { name: 'The old country', hero: [.34, .09, .94], paint: {
      far(f) { land(f, x => .03 - rise(x, .05, 1.9, .3)); }, mid(f) { const g = x => .12 - rise(x, .045, 1.7, 2.2); land(f, g); for (let k = 0; k < 9; k++) { const x0 = -2 + k * .46; for (let i = 0; i < 26; i++) { const x = x0 + i * .012, y = g(x) + .0; dot(x, y, .006 + .006 * rnd(i + k), f); } tree(f, x0 + .33, g(x0 + .33) + .01, .07 + .05 * rnd(k), k * 9); } },
      near(f) { const g = x => .43 - rise(x, .02, 1.5, .7); land(f, x => g(x) - .014); for (let i = 0; i < 260; i++) { const x = (rnd(i) - .5) * 4; for (let j = 0; j < 7; j++) dot(x + (rnd(i * 9 + j) - .5) * .06, g(x) - .03 * rnd(i * 5 + j), .004 + .009 * rnd(i + j), f); } grass(f, x => g(x) - .02, 900, .07, 91); } },
      lights: [[-.33, .2, .3], [.3, .205, .3]],
      subject() { const g = x => .238 + .035 * pow(abs(x) * 2, 3) - .006 * sin(x * 7 + 1); stamp(oakPic(), .3, .27, .36); stamp(oakPic(), -.34, .275, .28);
        c.fillStyle = grad(0, .2, 0, .5, '#6b6a3a', '#20291c'); c.beginPath(); c.moveTo(-.5, .5); for (let x = -.5; x <= .5; x += .01) c.lineTo(x, g(x)); c.lineTo(.5, .5); c.fill();
        const st = (x, y, a, b, f, l, sd) => { rect(x, y, a, b, f); const R = floor(b / .0125), C = floor(a / .021) + 1; c.save(); c.beginPath(); c.rect(x, y, a, b); c.clip(); for (let r = 0; r <= R; r++) for (let i = 0; i <= C; i++) { const k = rnd(sd + r * 31 + i); rect(x + (i - (r % 2) * .5) * .021, y + r * .0125, .0195, .011, `rgba(${l},${.08 + .3 * k})`); } c.restore(); };
        const lancet = (x, y, a, b) => { c.fillStyle = '#2b1f24'; c.beginPath(); c.moveTo(x - a, y); c.lineTo(x - a, y - b); c.quadraticCurveTo(x - a, y - b - a * 1.6, x, y - b - a * 2.2); c.quadraticCurveTo(x + a, y - b - a * 1.6, x + a, y - b); c.lineTo(x + a, y); c.fill(); c.fillStyle = '#ffc874'; c.globalAlpha = .75; c.fillRect(x - a * .55, y - b, a * .45, b * .9); c.fillRect(x + a * .12, y - b, a * .45, b * .9); c.globalAlpha = 1; };
        st(-.02, .115, .27, .13, '#8b7565', '255,226,180', 4); poly(grad(0, 0, 0, .12, '#8f5f4c', '#45313a'), -.03, .122, .02, .008, .225, .008, .262, .122); for (let i = 1; i < 8; i++) line('rgba(255,205,160,.13)', .002, -.03 + i * .006, .122 - i * .0142, .262 - i * .0046, .122 - i * .0142); line('#f3c08e', .003, .02, .008, .225, .008);
        for (const x of [.03, .085, .14, .195]) { lancet(x, .222, .0115, .05); rect(x + .024, .135, .008, .11, '#5d4d4b'); } st(-.13, -.12, .115, .365, '#9c8370', '255,232,190', 9); c.fillStyle = grad(-.13, 0, -.015, 0, 'rgba(255,214,150,.42)', 'rgba(255,214,150,0)', 'rgba(24,16,34,.55)'); c.fillRect(-.13, -.12, .115, .365);
        for (let i = 0; i < 5; i++) rect(-.137 + i * .0275, -.143, .017, .026, i > 2 ? '#5b4a4c' : '#c8a585'); rect(-.137, -.121, .129, .008, '#d9b490'); rect(-.137, .02, .129, .005, '#c9a283'); rect(-.142, .2, .012, .045, '#7d6759'); lancet(-.072, -.032, .015, .045); lancet(-.072, .1, .008, .035); lancet(-.072, .243, .02, .045); line('#2b2430', .0025, -.072, -.14, -.072, -.205); line('#d6a75a', .003, -.085, -.196, -.058, -.196);
        const t = { thatch: 1, wall: ['#f0dcb8', '#8d7568'], side: '#5f4c52', roof: ['#b98d57', '#5e4538'], rf: .4 }; house(-.27, .262, .16, t); house(.355, .268, .15, t); for (const x of [-.2, .285]) { c.fillStyle = '#1d261b'; c.beginPath(); c.ellipse(x, .235, .02, .055, 0, 0, T); c.fill(); }
        for (let i = 0; i < 9; i++) { const x = -.02 + i * .032; c.fillStyle = i % 2 ? '#a8917c' : '#75645f'; c.beginPath(); c.moveTo(x - .005, .273); c.lineTo(x - .005, .259); c.arc(x, .259, .005, Math.PI, 0); c.lineTo(x + .005, .273); c.fill(); }
        for (let i = 0; i < 2600; i++) { const x = (rnd(i) - .5) * .98, y = g(x) + .02 + .2 * pow(rnd(i + 70), 1.6), l = clamp(.6 - x * .7 + (rnd(i * 3) - .5) * .7 - (y - .22) * 2.4); if (y < .5) blade(rgb([28, 38, 22], [250, 206, 112], l), x, y, .008 + .016 * rnd(i * 5), (rnd(i * 7) - .5) * .012, .0012); } wall(-.47, .47, x => .298 + .015 * sin(x * 5), .015, [62, 54, 54], 5, [255, 214, 160]); melt(); } }
  ];
  const make = (W, H) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; c = cv.getContext('2d'); return cv; };
  return { S,
    // red, green and blue hold the far, middle and near silhouettes, so one picture carries all three
    masks(i, half, X, res) { w = half; const cv = make(Math.round(2 * X * res), Math.round(1.2 * res)); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'lighter'; c.setTransform(res, 0, 0, res, X * res, .62 * res);
      ['far', 'mid', 'near'].forEach((k, n) => { const one = ['#f00', '#0f0', '#00f'][n]; S[i].paint[k](one); }); return cv; },
    subject(i, N) { const cv = make(N, N); c.setTransform(N, 0, 0, N, N / 2, N / 2); c.lineJoin = 'round'; S[i].subject(); return cv; } };
})();
