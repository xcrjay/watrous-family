// The view behind the tree. Each generation up pulls back a step:
// acorn, sapling, oak, farm, New England shore, the crossing, old England.
// Drawn on a canvas, and only while it is moving. Use: Backdrop.to(generations)
const Backdrop = (() => {
  const R = 5, T = Math.PI * 2;                    // how much bigger each view is than the one inside it
  const REST = [0, 0, .1, 1, 2, 3, 3.1, 4, 4.06, 4.12, 5, 5.1, 5.9, 5.95, 6]; // generations up -> place on the journey
  const LIGHT = { sky:'#eaf1ec', sky2:'#f7f6ec', far:'#dbe7df', mid:'#cbdcd0', near:'#b9cfbf', turf:'#a9c3b0', soil:'#c9c3ad', soil2:'#bab397',
    leafA:'#9dbda7', leafB:'#b0cab6', leafC:'#c3d7c7', bark:'#a59a84', nut:'#cda968', nut2:'#dcc08a', cup:'#a3895f', sea:'#c6dadc', sea2:'#b4ced2', sea3:'#a3c2c8',
    wall:'#f3efe3', roof:'#c08f7c', stone:'#d8d6c9', cliff:'#efeadb', sail:'#faf7ee', hull:'#96826a', field:'#dcd9b2', fall:'#d6b784', wash:'rgba(240,245,241,.24)' };
  const DARK = { sky:'#0d1512', sky2:'#15201b', far:'#14201a', mid:'#182720', near:'#1c2f26', turf:'#20372c', soil:'#25241c', soil2:'#2e2b20',
    leafA:'#1f3a2d', leafB:'#274636', leafC:'#315341', bark:'#3d362a', nut:'#6d5529', nut2:'#816736', cup:'#4c3e27', sea:'#122329', sea2:'#162b32', sea3:'#1a343c',
    wall:'#3b3d36', roof:'#4d352e', stone:'#33382f', cliff:'#34382f', sail:'#4d5249', hull:'#3b3125', field:'#2a2f1f', fall:'#4a3a21', wash:'rgba(10,16,13,.2)' };
  let cv, c, c0, c1, off, W = 0, H = 0, D = 1, C = LIGHT, w = .5, z = .1, goal = .1, raf = 0;
  const still = matchMedia('(prefers-reduced-motion:reduce)'), night = matchMedia('(prefers-color-scheme:dark)');
  const noise = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  // ---- small drawing kit; one unit is the height of the view, middle is 0,0 ----
  const rect = (x, y, a, b, f) => { c.fillStyle = f; c.fillRect(x, y, a, b); };
  const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const dot = (x, y, r, f, ry) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, T); c.fill(); };
  const sky = () => { const g = c.createLinearGradient(0, -.5, 0, .3); g.addColorStop(0, C.sky); g.addColorStop(1, C.sky2); rect(-9, -9, 18, 18, g); };
  const rise = (x, a, k, p) => a * (Math.sin(x * k + p) + .45 * Math.sin(x * k * 2.3 + p * 1.7));
  const hill = (y, a, k, p, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(-9, 9); for (let x = -9; x <= 9; x += .04) c.lineTo(x, y - rise(x, a, k, p)); c.lineTo(9, 9); c.fill(); };
  const at = (x, y, s, r, fn) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); fn(); c.restore(); };
  const leaf = (x, y, s, r, f) => at(x, y, s, r, () => { c.fillStyle = f; c.beginPath(); c.moveTo(0, .5);
    for (const d of [-1, 1]) { const L = d < 0 ? [[.17,.28],[.3,.06],[.26,-.2],[.13,-.42]] : [[.13,-.42],[.26,-.2],[.3,.06],[.17,.28]];
      for (const [lx, ly] of L) { c.lineTo(d * .07, ly + (d < 0 ? .13 : -.13)); c.quadraticCurveTo(d * lx * 1.5, ly, d * .07, ly + (d < 0 ? -.11 : .11)); } if (d < 0) c.quadraticCurveTo(0, -.68, .07, -.53); }
    c.closePath(); c.fill(); c.strokeStyle = C.bark; c.globalAlpha *= .5; c.lineWidth = .02; c.beginPath(); c.moveTo(0, .66); c.lineTo(0, -.42); c.stroke(); });
  const acorn = (x, y, s, r) => at(x, y, s, r, () => {
    c.fillStyle = C.nut; c.beginPath(); c.moveTo(-.3, -.08); c.bezierCurveTo(-.32, .3, -.14, .46, 0, .56); c.bezierCurveTo(.14, .46, .32, .3, .3, -.08); c.fill();
    c.fillStyle = C.nut2; c.beginPath(); c.moveTo(-.19, 0); c.bezierCurveTo(-.2, .22, -.12, .33, -.05, .4); c.bezierCurveTo(-.1, .24, -.1, .1, -.08, 0); c.fill();
    c.fillStyle = C.cup; c.beginPath(); c.moveTo(-.37, -.03); c.bezierCurveTo(-.4, -.4, .4, -.4, .37, -.03); c.quadraticCurveTo(0, .08, -.37, -.03); c.fill();
    c.save(); c.clip(); c.strokeStyle = C.nut; c.globalAlpha *= .6; c.lineWidth = .014; for (let i = -5; i < 6; i++) for (const d of [-1, 1]) { c.beginPath(); c.moveTo(i * .1, -.36); c.lineTo(i * .1 + d * .3, .06); c.stroke(); } c.restore();
    c.strokeStyle = C.cup; c.lineWidth = .055; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -.28); c.quadraticCurveTo(.01, -.4, .08, -.47); c.stroke(); });
  const puff = (x, y, s, seed) => { for (const [f, dx, dy, k] of [[C.leafA, .03, .05, 1], [C.leafB, -.03, -.02, .84], [C.leafC, -.09, -.1, .5]]) { c.fillStyle = f;
    for (let i = 0; i < 9; i++) { const a = i / 9 * T, r = .27 + .06 * noise(seed + i); c.beginPath(); c.ellipse(x + s * (dx + Math.cos(a) * r * k * 1.25), y + s * (dy + Math.sin(a) * r * k * .8), s * k * (.17 + .05 * noise(seed + i * 3)), s * k * .17, 0, 0, T); c.fill(); }
    dot(x + s * dx, y + s * dy, s * .32 * k, f, s * .24 * k); } };
  const oak = (x, y, s, seed) => { c.fillStyle = C.bark; c.beginPath(); c.moveTo(x - .1 * s, y); c.quadraticCurveTo(x - .045 * s, y - .1 * s, x - .05 * s, y - .34 * s); c.lineTo(x - .2 * s, y - .55 * s); c.lineTo(x - .15 * s, y - .57 * s); c.lineTo(x, y - .42 * s); c.lineTo(x + .17 * s, y - .6 * s); c.lineTo(x + .22 * s, y - .57 * s); c.lineTo(x + .055 * s, y - .32 * s); c.quadraticCurveTo(x + .05 * s, y - .1 * s, x + .11 * s, y); c.fill(); puff(x, y - .66 * s, s, seed); };
  const bush = (x, y, s, f) => { dot(x, y - s * .5, s * .5, f); dot(x - s * .4, y - s * .3, s * .34, f); dot(x + s * .4, y - s * .32, s * .36, f); };
  const house = (x, y, s) => { rect(x - .5 * s, y - .5 * s, s, .5 * s, C.wall); poly(C.roof, x - .58 * s, y - .48 * s, x - .4 * s, y - .86 * s, x + .4 * s, y - .86 * s, x + .58 * s, y - .48 * s); rect(x - .06 * s, y - 1.02 * s, .13 * s, .24 * s, C.roof);
    for (const k of [-.36, -.18, .1, .28]) rect(x + k * s, y - .38 * s, .09 * s, .14 * s, C.mid); rect(x - .05 * s, y - .28 * s, .11 * s, .28 * s, C.bark); };
  const barn = (x, y, s) => { poly(C.roof, x - .4 * s, y, x - .4 * s, y - .5 * s, x - .26 * s, y - .74 * s, x, y - .88 * s, x + .26 * s, y - .74 * s, x + .4 * s, y - .5 * s, x + .4 * s, y); rect(x - .14 * s, y - .36 * s, .28 * s, .36 * s, C.wall); };
  const church = (x, y, s) => { rect(x - .1 * s, y - .42 * s, .8 * s, .42 * s, C.stone); poly(C.bark, x - .14 * s, y - .4 * s, x, y - .68 * s, x + .62 * s, y - .68 * s, x + .74 * s, y - .4 * s); rect(x - .36 * s, y - .95 * s, .32 * s, .95 * s, C.stone);
    for (const k of [-.36, -.25, -.14]) rect(x + k * s, y - 1.02 * s, .1 * s, .08 * s, C.stone); rect(x - .24 * s, y - .8 * s, .08 * s, .17 * s, C.bark); for (const k of [.1, .3, .5]) rect(x + k * s, y - .3 * s, .07 * s, .18 * s, C.bark); };
  const ship = (x, y, s) => at(x, y, s, -.03, () => { c.strokeStyle = C.hull; c.lineWidth = .022;
    for (const [m, h] of [[-.27, .66], [0, .84], [.26, .62]]) { c.beginPath(); c.moveTo(m, 0); c.lineTo(m, -h); c.stroke(); }
    c.beginPath(); c.moveTo(.4, -.06); c.lineTo(.66, -.24); c.stroke(); c.fillStyle = C.sail;
    for (const [m, a, b, k] of [[-.27, -.6, -.36, .1], [-.27, -.33, -.08, .13], [0, -.78, -.55, .11], [0, -.52, -.12, .16], [.26, -.56, -.35, .1], [.26, -.32, -.1, .13]]) { c.beginPath(); c.moveTo(m - k * .85, a); c.lineTo(m + k * .85, a); c.quadraticCurveTo(m + k * 1.7, (a + b) / 2, m + k, b); c.lineTo(m - k, b); c.quadraticCurveTo(m - k * .3, (a + b) / 2, m - k * .85, a); c.fill(); }
    c.fillStyle = C.hull; c.beginPath(); c.moveTo(-.48, -.16); c.lineTo(-.34, -.13); c.lineTo(-.3, -.03); c.lineTo(.46, -.06); c.quadraticCurveTo(.38, .15, .26, .16); c.lineTo(-.34, .16); c.quadraticCurveTo(-.46, .06, -.48, -.16); c.fill(); });
  const waves = (y0, y1, n, f, seed) => { c.strokeStyle = f; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const t = noise(seed + i), y = y0 + (y1 - y0) * t, x = (noise(seed + i * 7.3) - .5) * 3.4, l = .03 + .07 * t; c.lineWidth = .002 + .004 * t; c.beginPath(); c.moveTo(x - l, y); c.quadraticCurveTo(x - l / 2, y - .011, x, y); c.quadraticCurveTo(x + l / 2, y + .011, x + l, y); c.stroke(); } };
  const px = t => t * Math.min(w, .95);             // keep things in view on a narrow phone

  // ---- the views ----
  const scenes = [
    { anchor: () => [px(-.1), .15], draw() { sky(); // acorn on the forest floor
      for (let i = 0; i < 17; i++) { const x = -1.7 + i * .21 + .08 * noise(i), t = .02 + .035 * noise(i + 4); poly(i % 3 ? C.far : C.mid, x - t * .5, -4, x + t * .5, -4, x + t * .8, .2, x - t * .8, .2); }
      for (let i = 0; i < 24; i++) bush(-1.7 + i * .15, .17, .07 + .07 * noise(i + 9), C.mid);
      hill(.12, .018, 3, 1, C.near); hill(.2, .014, 4, 2.5, C.soil); hill(.36, .012, 5, .4, C.soil2);
      c.strokeStyle = C.turf; c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = (noise(i + 3) - .5) * 3, y = .15 - rise(x, .018, 3, 1), h = .03 + .08 * noise(i + 70); c.lineWidth = .005; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + (noise(i + 5) - .5) * .07, y - h); c.stroke(); }
      for (let i = 0; i < 26; i++) leaf((noise(i + 20) - .5) * 2.8, .24 + .24 * noise(i + 60), .07 + .06 * noise(i + 2), noise(i + 8) * T, [C.fall, C.leafA, C.nut2, C.leafB][i % 4]);
      const [x, y] = this.anchor(); leaf(x + .11, y + .08, .3, 1.25, C.fall); leaf(x - .13, y + .1, .26, -1.9, C.leafA); acorn(x, y, .34, .5); } },
    { focus: () => [px(-.16), .245], anchor: () => [px(0), .2], draw() { sky(); // sapling
      for (let i = 0; i < 9; i++) { const x = -1.6 + i * .4; rect(x, -4, .035 + .04 * noise(i), 4.3, C.far); }
      hill(.1, .03, 2.2, .5, C.mid); hill(.23, .012, 3, 1.4, C.turf); hill(.38, .012, 4, .2, C.near);
      c.strokeStyle = C.leafA; c.lineCap = 'round'; for (let i = 0; i < 120; i++) { const x = (noise(i) - .5) * 3, y = .27 + .2 * noise(i + 31), h = .02 + .05 * noise(i + 11); c.lineWidth = .004; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (noise(i + 5) - .5) * .04, y - h); c.stroke(); }
      const x = px(0); c.strokeStyle = C.bark; c.lineWidth = .012; c.beginPath(); c.moveTo(x, .26); c.bezierCurveTo(x + .012, .1, x - .014, 0, x + .004, -.16); c.stroke();
      c.lineWidth = .006; for (const [y, d, l] of [[.09, -1, .1], [.03, 1, .11], [-.04, -1, .09], [-.09, 1, .08]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + d * l, y - .05); c.stroke();
        leaf(x + d * (l + .035), y - .08, .1, d * .9, C.leafA); leaf(x + d * l * .55, y - .08, .085, d * .3, C.leafB); }
      leaf(x, -.21, .11, .05, C.leafA); leaf(x - .045, -.17, .09, -.75, C.leafB); leaf(x + .05, -.17, .09, .8, C.leafC); } },
    { focus: () => [px(.3), .285], anchor: () => [0, .06], draw() { sky(); // the oak
      hill(.04, .04, 1.7, 0, C.far); hill(.13, .03, 2.1, 2, C.mid); for (let i = 0; i < 14; i++) { const x = -1.7 + i * .26; bush(x, .14 - rise(x, .03, 2.1, 2), .09, C.near); }
      hill(.26, .014, 2, 1, C.turf); dot(0, .275, .3, C.near, .018); oak(0, .28, .78, 4); hill(.41, .01, 3, 0, C.near); } },
    { focus: () => [px(-.46), .11], anchor: () => [px(-.1), .1], draw() { sky(); // farm in the hills
      hill(-.1, .06, 2.1, 1.1, C.far); hill(0, .05, 1.8, 2.8, C.mid); for (let i = 0; i < 26; i++) { const x = -1.7 + i * .135; bush(x, .02 - rise(x, .05, 1.8, 2.8), .035 + .025 * noise(i), C.near); }
      hill(.14, .025, 1.6, .6, C.near); poly(C.field, px(.1), .2, px(.95) + .1, .17, px(1) + .3, .27, px(.2), .29);
      c.strokeStyle = C.soil2; c.lineWidth = .003; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(px(.1) + i * .012, .2 + i * .015); c.lineTo(px(.95) + .1 + i * .03, .17 + i * .017); c.stroke(); }
      oak(px(-.46), .2, .24, 4); barn(px(.42), .19, .13); house(px(.02), .2, .17); hill(.31, .012, 2.4, .8, C.turf);
      c.strokeStyle = C.bark; c.lineWidth = .005; for (let i = -22; i < 23; i++) { c.beginPath(); c.moveTo(i * .08, .29); c.lineTo(i * .08, .34); c.stroke(); } for (const y of [.302, .322]) { c.beginPath(); c.moveTo(-1.8, y); c.lineTo(1.8, y); c.stroke(); }
      for (let i = 0; i < 12; i++) bush(-1.5 + i * .29, .46, .07 + .05 * noise(i + 4), C.leafB); } },
    { focus: () => [px(-.5), .0], anchor: () => [px(.05), .08], draw() { sky(); // the New England shore
      hill(-.02, .05, 2.2, 1.2, C.far); rect(-9, -.02, 18, 9, C.sea); rect(-9, .1, 18, 9, C.sea2); waves(.0, .5, 70, C.sky, 5); waves(.14, .5, 40, C.sea3, 90);
      const e = px(.25), shore = (f, top, a, k, d) => { c.fillStyle = f; c.beginPath(); c.moveTo(-9, 9); c.lineTo(-9, top); for (let x = -3; x < e + d; x += .02) { const t = Math.min(1, (e + d - x) / k); c.lineTo(x, top - (a + rise(x, a * .3, 4, 1)) * t * t * (3 - 2 * t)); }
        c.lineTo(e + d, top); c.bezierCurveTo(e + d - .02, top + .05, e + d - .2, top + .05, e + d - .12, top + .12); c.bezierCurveTo(e + d - .04, top + .2, e + d - .3, top + .22, e + d - .34, top + .36); c.lineTo(e + d - .5, 9); c.fill(); };
      for (let i = 0; i < 26; i++) bush(e - .16 - i * .06, .015 - .04 * Math.min(1, i / 6) + .03 * noise(i), .04 + .02 * noise(i + 5), C.near);
      shore(C.field, .035, .09, .5, .225); shore(C.near, .03, .09, .5, .2); house(px(-.5), .1, .05); barn(px(-.32), .115, .04); oak(px(-.68), .11, .07, 4);
      for (const [k, s] of [[-.14, .055], [-.02, .05]]) house(px(k), .155, s); church(px(-.26), .15, .06);
      const l = e + px(.16); dot(l, .15, .06, C.stone, .014); poly(C.wall, l - .016, .145, l - .01, .03, l + .01, .03, l + .016, .145); rect(l - .013, .015, .026, .017, C.roof); dot(l, .013, .009, C.nut2);
      ship(px(.8), .07, .09); hill(.44, .012, 2.6, 1, C.turf); for (let i = 0; i < 30; i++) bush(-1.7 + i * .12, .47, .05 + .03 * noise(i), C.leafB); } },
    { focus: () => [px(-.86), -.01], anchor: () => [px(.05), .05], draw() { sky(); // the crossing
      dot(px(.45), -.2, .06, C.sky2); c.strokeStyle = C.far; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = (noise(i + 2) - .5) * 2.6, y = -.44 + .3 * noise(i + 13); c.lineWidth = .018; c.beginPath(); c.moveTo(x - .09, y); c.lineTo(x + .1, y); c.stroke(); }
      const b = px(1); poly(C.mid, -9, .012, -9, -.05, -b - .2, -.05, -b + b * .1, -.03, -b + b * .34, .012); poly(C.cliff, 9, .012, 9, -.045, b * .82, -.04, b * .7, .012); poly(C.near, 9, -.036, 9, -.06, b * .9, -.052, b * .8, -.036);
      rect(-9, .01, 18, 9, C.sea); const swell = (y, f, p) => { c.fillStyle = f; c.beginPath(); c.moveTo(-9, 9); for (let x = -9; x < 9; x += .02) c.lineTo(x, y + .008 * Math.sin(x * 16 + p) + .006 * Math.sin(x * 7 + p)); c.lineTo(9, 9); c.fill(); };
      swell(.1, C.sea2, 0); waves(.03, .09, 34, C.sky, 21); ship(px(.02), .14, .3); swell(.185, C.sea3, 2); waves(.23, .5, 44, C.sea2, 50); } },
    { focus: () => [px(.86), -.02], anchor: () => [px(0), .02], draw() { sky(); // old England
      hill(-.06, .05, 1.9, .3, C.far); hill(.04, .045, 1.7, 2.2, C.mid);
      const top = x => .05 - rise(x, .045, 1.7, 2.2); for (let i = 0; i < 9; i++) { const x = -1.6 + i * .37; if (i % 2) poly(i % 4 === 1 ? C.field : C.leafC, x, top(x) + .02, x + .2, top(x + .2) + .02, x + .27, .24, x + .02, .24); }
      for (let i = 0; i < 50; i++) bush(-1.8 + i * .075, top(-1.8 + i * .075) + .012, .02 + .012 * noise(i), C.leafB);
      hill(.17, .03, 1.5, 4.2, C.near); poly(C.field, -px(1) - .3, .24, -px(.35), .2, -px(.2), .27, -px(1) - .3, .32);
      for (let i = 0; i < 40; i++) { const x = -1.8 + i * .09; bush(x, .185 - rise(x, .03, 1.5, 4.2), .028 + .02 * noise(i), C.leafB); }
      church(px(.02), .24, .2); for (const [k, s, y] of [[-.86, .09, .28], [-.56, .1, .275], [.55, .09, .275]]) { rect(px(k) - s * .5, y - s * .42, s, s * .42, C.wall); poly(C.fall, px(k) - s * .62, y - s * .36, px(k) - s * .4, y - s * .86, px(k) + s * .4, y - s * .86, px(k) + s * .62, y - s * .36); }
      oak(px(.84), .29, .26, 8); hill(.3, .012, 2, .7, C.turf); for (let i = 0; i < 46; i++) bush(-1.8 + i * .08, .345, .045 + .02 * noise(i + 3), C.leafA); hill(.42, .01, 3, 1, C.near); } }
  ];

  const put = (s, k, tx, ty, a) => { c.save(); c.globalAlpha = a; c.setTransform(H * D * k, 0, 0, H * D * k, D * (W / 2 + tx * H), D * (H / 2 + ty * H)); scenes[s].draw(); c.restore(); };
  function paint() {
    if (!W || !H) return;
    const i = Math.min(5, Math.floor(z)), last = i === 5, f = last ? 6 - z : z - i;   // the last leg travels back in, to England
    const inn = last ? 6 : i, out = last ? 5 : i + 1;
    const A = scenes[inn].anchor(), F = last ? scenes[6].focus() : scenes[out].focus();
    const s = Math.pow(R, 1 - f), q = (s - 1) / (R - 1), t = [q * (A[0] - R * F[0]), q * (A[1] - R * F[1])];
    // the wider view is already there; the closer one shrinks into its place, its edges melting away
    const g = Math.max(0, (f - .12) / .88), k = s / R, fx = F[0] * s + t[0], fy = F[1] * s + t[1];
    if (g > 0) put(out, s, t[0], t[1], 1);
    if (g < 1) {
      if (g > 0) { c = c1; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, off.width, off.height); }
      put(inn, k, fx - A[0] * k, fy - A[1] * k, 1);
      if (g > 0) {
        const far = Math.hypot(w + Math.abs(fx), .5 + Math.abs(fy)), r = far * 2.3 * Math.pow(1 - g, 1.7) + .02;
        const X = D * (W / 2 + fx * H), Y = D * (H / 2 + fy * H), m = c.createRadialGradient(X, Y, 0, X, Y, r * H * D);
        for (let j = 0; j <= 8; j++) { const e = j / 8; m.addColorStop(.42 + .58 * e, `rgba(0,0,0,${1 - e * e * (3 - 2 * e)})`); }
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = m; c.fillRect(0, 0, off.width, off.height); c.globalCompositeOperation = 'source-over';
        c = c0; c.setTransform(1, 0, 0, 1, 0, 0); const l = Math.max(0, (g - .55) / .45); c.globalAlpha = 1 - l * l * (3 - 2 * l); c.drawImage(off, 0, 0); c.globalAlpha = 1;
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0); rect(0, 0, cv.width, cv.height, C.wash);
  }
  function theme() { const t = document.documentElement.dataset.theme; C = (t ? t === 'dark' : night.matches) ? DARK : LIGHT; paint(); }
  function size() { const b = cv.parentElement; W = b.clientWidth; H = b.clientHeight; D = Math.min(devicePixelRatio || 1, W * H > 9e5 ? 1.25 : 2); w = W / H / 2; cv.width = off.width = W * D; cv.height = off.height = H * D; paint(); }
  // eases off gently, keeps its pace when tapped again mid-way, and waits rather than skips if the page is busy
  let v = 0, last = 0, running = false;
  const EASE = .62, TOP = .8;                       // seconds to settle; most views passed per second
  function step(now) {
    const dt = Math.min(.034, Math.max(.001, (now - last) / 1000)); last = now;
    const o = 2 / EASE, x = o * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = Math.max(-TOP * EASE, Math.min(TOP * EASE, z - goal)), aim = z - d, h = (v + o * d) * dt;
    v = (v - o * h) * e; z = aim + (d + h) * e;
    if (Math.abs(z - goal) < .0008 && Math.abs(v) < .004) { z = goal; v = 0; running = false; } else raf = requestAnimationFrame(step);
    paint();
  }
  function dissolve() {                             // for devices set to reduce motion: a slow fade, no zoom
    const old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.getContext('2d').drawImage(cv, 0, 0);
    z = goal; let q = 0, l = performance.now(); cancelAnimationFrame(raf);
    const fade = n => { q = Math.min(1, q + Math.min(34, Math.max(1, n - l)) / 1100); l = n; paint(); c.globalAlpha = 1 - q * q * (3 - 2 * q); c.drawImage(old, 0, 0, cv.width, cv.height); c.globalAlpha = 1; if (q < 1) raf = requestAnimationFrame(fade); };
    raf = requestAnimationFrame(fade);
  }
  function to(g) {
    const n = REST[Math.max(1, Math.min(14, g))]; if (n === goal) return; goal = n;
    if (still.matches) return dissolve();
    if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(step); }
  }
  function start(el, g) { cv = el; c = c0 = cv.getContext('2d'); off = document.createElement('canvas'); c1 = off.getContext('2d'); z = goal = REST[g]; new ResizeObserver(size).observe(cv.parentElement); size(); theme();
    night.addEventListener('change', theme); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); }
  return { start, to, z: () => z, at: n => { cancelAnimationFrame(raf); running = false; v = 0; z = goal = n; paint(); } };
})();
