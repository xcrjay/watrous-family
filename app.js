// Watrous family history: tree, person panel, sign-in and family editing.
{
const SB_URL = 'https://kaxqpfmlxapughvuldui.supabase.co';
const SB_KEY = 'sb_publishable_MllZJl_rtRIpnBrF8ZMTdw__pz4GtRQ';
const sb = supabase.createClient(SB_URL, SB_KEY);
const JASON = 'e102';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let P = {}, ids = [], HOME = '', chart = null, anc = 2, pro = 2, sel = '', browse = null;
let me = null; // {email, name, role} when signed in as a family member
let user = null; // supabase auth user
const yrs = p => (p?.info || [])[0] || '';
const unproven = p => ({ disputed: 'Disputed link', legendary: 'Legend, not a proven link', biblical: 'Biblical tradition, not a proven link' })[/\((\w+)\)$/.exec(p.rel || '')?.[1]] || 'Probable link';   // what the dashed border means on this card
const maker = p => /^Creator\b/.test(p?.rel || '');   // God, above Adam and Eve and beside Mary: the same to everyone, with no empty second-parent card
const beyond = (k, id) => k !== id && maker(P[k]);   // kinship is counted through people: God is Adam's maker and Jesus's father, which would make every path a two-step one
const viaSpouse = id => vis(P[id].par).some(x => maker(P[x])) && vis(P[id].sp).some(s => s < id && vis(P[s].par).some(x => maker(P[x])));   // Eve: the tree reaches God once, through Adam, and markEx draws her line
const first = p => p.name.replace(/^(Rev\.|Lt\. Col\.|Lt\.|Capt\.|Col\.|Dr\.|Sgt\.|Gen\.|Deacon|Ensign|Elder|Sir)\s+/, '').split(' ')[0];
const when = t => new Date(t).toLocaleDateString(undefined, {year:'numeric', month:'short', day:'numeric'});

// ---------- data ----------
async function loadPeople() {
  // three pages at a time, so nobody waits for them one after another
  const all = [], page = async n => { const { data, error } = await sb.from('people').select('*').order('id').range(n * 1000, n * 1000 + 999); if (error) throw error; return data; };
  for (let n = 0; ; n += 3) { const got = await Promise.all([page(n), page(n + 1), page(n + 2)]); all.push(...got.flat()); if (got[2].length < 1000) break; }
  P = {}; all.forEach(p => P[p.id] = p); ids = Object.keys(P);
  HOME = (me?.person_id && P[me.person_id]) ? me.person_id : P[JASON] ? JASON : (ids.find(i => P[i].rel === 'Grandfather') || ids[0]);
}

function gender() {
  const g = {};
  for (const id of ids) if (P[id].sex) g[id] = P[id].sex;
  for (const id of ids) { if (g[id]) continue; const r = (P[id].rel || '').toLowerCase();
    if (/mother|daughter|sister|aunt|wife|niece/.test(r)) g[id] = 'F';
    else if (/father|\bson\b|brother|uncle|husband|nephew|grandson/.test(r)) g[id] = 'M'; }
  for (let k = 0; k < 3; k++) for (const id of ids) if (!g[id]) { const s = (P[id].sp || []).find(x => g[x]); if (s) g[id] = g[s] === 'M' ? 'F' : 'M'; }
  for (const id of ids) if (!g[id]) g[id] = /(a|ah|ie|ey|y|ine|elle|ette|ith|ence|ance)$/i.test(first(P[id])) ? 'F' : 'M';
  return g;
}
const vis = a => (a || []).filter(x => P[x]);


// ---------- relationships, worked out from whoever is viewing ----------
let G = {}, VIEW = null, upCache = null, relCache = {};
function ups(id) { // id -> {ancestorId: generations up}
  const d = { [id]: 0 }, q = [id];
  while (q.length) { const x = q.shift(); for (const p of vis(P[x]?.par)) if (!(p in d)) { d[p] = d[x] + 1; q.push(p); } }
  return d;
}
const gw = (id, m, f, n) => G[id] === 'M' ? m : G[id] === 'F' ? f : n;
const times = n => n === 1 ? 'Great-' : `${n}× great-`;
const ord = n => n + (['th','st','nd','rd'][((n % 100) - 20) % 10] || ['th','st','nd','rd'][n % 100] || 'th');
const removed = n => n === 0 ? '' : n === 1 ? ', once removed' : n === 2 ? ', twice removed' : `, ${n}× removed`;
function upsVia(id) { // ancestor -> [generations up, the child below it on the way down]
  const d = { [id]: [0, null] }, q = [id];
  while (q.length) { const x = q.shift(); for (const p of vis(P[x]?.par)) if (!(p in d)) { d[p] = [d[x][0] + 1, x]; q.push(p); } }
  return d;
}
function connection(id) { // {ca, caSp, left:[...down to viewer], right:[...down to id]}
  const start = VIEW || HOME; if (!start || !P[id] || id === start) return null;
  const a = upsVia(start), b = upsVia(id); let best = null;
  for (const k in b) if (k in a && !beyond(k, id)) { const s = a[k][0] + b[k][0]; if (!best || s < best[0]) best = [s, k]; }
  if (!best) return null;
  const ca = best[1], chain = (m, x) => { const out = []; let c = m[x][1]; while (c) { out.push(c); c = m[c][1]; } return out; };
  const left = chain(a, ca), right = chain(b, ca);
  const nextL = left[0] || start, nextR = right[0] || id;
  const caSp = vis(P[ca].sp).find(s => vis(P[nextL]?.par).includes(s) && vis(P[nextR]?.par).includes(s)) || null;
  return { start, ca, caSp, left, right, gens: best[0] };
}
function blood(id) {
  if (!upCache) upCache = ups(VIEW);
  const a = upCache, b = ups(id); let best = null;
  for (const k in b) if (k in a && !beyond(k, id)) { const s = a[k] + b[k]; if (!best || s < best[0]) best = [s, a[k], b[k]]; }
  if (!best) return null;
  const [, d1, d2] = best;
  if (d1 === 0 && d2 === 0) return 'You';
  if (d1 === 0) return d2 === 1 ? gw(id, 'Son', 'Daughter', 'Child') : (d2 === 2 ? '' : d2 === 3 ? 'Great-' : times(d2 - 2)) + gw(id, 'grandson', 'granddaughter', 'grandchild').replace(/^g/, d2 === 2 ? 'G' : 'g');
  if (d2 === 0) return d1 === 1 ? gw(id, 'Father', 'Mother', 'Parent') : (d1 === 2 ? '' : d1 === 3 ? 'Great-' : times(d1 - 2)) + gw(id, 'grandfather', 'grandmother', 'grandparent').replace(/^g/, d1 === 2 ? 'G' : 'g');
  if (d1 === 1 && d2 === 1) return gw(id, 'Brother', 'Sister', 'Sibling');
  if (d2 === 1) return (d1 === 2 ? '' : d1 === 3 ? 'Great-' : times(d1 - 2)) + gw(id, 'uncle', 'aunt', 'uncle or aunt').replace(/^u|^a/, c => d1 === 2 ? c.toUpperCase() : c);
  if (d1 === 1) return (d2 === 2 ? '' : d2 === 3 ? 'Great-' : times(d2 - 2)) + gw(id, 'nephew', 'niece', 'nephew or niece').replace(/^n/, c => d2 === 2 ? 'N' : c);
  const c = Math.min(d1, d2) - 1;
  return `${ord(c)} cousin${removed(Math.abs(d1 - d2))}`;
}
function relOf(id) {
  if (!VIEW || VIEW === JASON || maker(P[id])) return P[id]?.rel || '';
  if (id in relCache) return relCache[id];
  let r = blood(id);
  if (!r) {
    const sp = vis(P[VIEW].sp).find(x => !isEx(VIEW, x));
    if (vis(P[VIEW].sp).includes(id)) r = isEx(VIEW, id) ? gw(id, 'Former husband', 'Former wife', 'Former spouse') : gw(id, 'Husband', 'Wife', 'Spouse');
    else {
      const low = b => b.charAt(0).toLowerCase() + b.slice(1);
      for (const s of vis(P[id].sp)) { const b = blood(s); if (!b || b === 'You') continue;
        if (/^(Brother|Sister|Sibling)$/.test(b)) r = gw(id, 'Brother-in-law', 'Sister-in-law', 'Sibling-in-law');
        else if (/^(Son|Daughter|Child)$/.test(b)) r = gw(id, 'Son-in-law', 'Daughter-in-law', 'Child-in-law');
        else if (/(uncle|aunt)/i.test(b)) r = b.replace(/uncle or aunt|uncle|aunt/i, w => { const t = gw(id, 'uncle', 'aunt', 'uncle or aunt'); return w[0] === w[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t; }) + ' by marriage';
        else r = `Married to your ${low(b)}`;
        break; }
      if (!r && sp) { const save = [VIEW, upCache]; VIEW = sp; upCache = null; const b = blood(id); [VIEW, upCache] = save;
        if (b) r = /^(Father|Mother|Parent)$/.test(b) ? b + '-in-law' : /^(Brother|Sister|Sibling)$/.test(b) ? b + '-in-law' : `${first(P[sp])}’s ${low(b)}`; }
    }
  }
  return relCache[id] = r || 'Relative by marriage';
}

// ---------- tree ----------
const card = d => { const p = P[d.data.id]; if (!p) return d.data.to_add ? `<div class="card-inner"><div class="tc hollow unk"><b>Other parent not added</b><div class="y">No record linked yet</div></div></div>` : '';
  return `<div class="card-inner"><div class="tc ${esc(p.color || '')} ${p.hollow ? 'hollow' : ''}">${p.mil?.length ? '<span class="st" title="Military service">★</span>' : ''}${d.is_ancestry && d.depth >= anc && vis(p.par).length ? '<span class="more">▲ more</span>' : ''}<b>${esc(p.name)}</b><div class="y">${esc(yrs(p))}</div><div class="r">${esc(relOf(d.data.id))}</div></div></div>`; };

const isEx = (a, b) => (P[a]?.ex || []).includes(b) || (P[b]?.ex || []).includes(a);
function markEx() {
  d3.select('#FamilyChart').selectAll('path.link').each(function (l) {
    const ex = l && l.spouse && l.source?.data && l.target?.data && isEx(l.source.data.id, l.target.data.id);
    this.classList.toggle('ex', !!ex);
  });
  crossLinks();
}
// Cousin marriages: shared ancestors are drawn once; extra lines connect the second child to them.
function crossLinks() {
  const root = d3.select('#FamilyChart'), lv = root.select('.links_view');
  lv.selectAll('path.xlink').remove();
  const nodes = root.selectAll('div.card_cont').data().filter(n => n && n.data && P[n.data.id]);
  const byId = {};
  nodes.forEach(n => { if (n.is_ancestry || n.data.main) (byId[n.data.id] ||= []).push(n); });
  nodes.forEach(n => {
    if (!(n.is_ancestry || n.data.main) || !(n._toggle < 0 || viaSpouse(n.data.id))) return;
    const pars = vis(P[n.data.id].par).map(p => (byId[p] || []).find(x => x !== n)).filter(Boolean);
    if (!pars.length) return;
    const px = pars.reduce((a, p) => a + p.x, 0) / pars.length, py = pars[0].y, my = (n.y + py) / 2;
    lv.append('path').attr('class', 'xlink').attr('fill', 'none').attr('d', `M${n.x},${n.y} V${my} H${px} V${py}`);
  });
}
let usual = 2; // how many generations were showing before a walk
let scene = 2, place = null; // which generation's scenery is showing, and on a walk, whose
let drawn = 0;
// Cards on their way out would take their new selves with them, so a redraw that comes quickly after another starts clean.
const clean = () => d3.selectAll('#FamilyChart .cards_view .card_cont, #FamilyChart .links_view path').interrupt().remove();
// Only the opening brings cards in one generation at a time: from 84 generations up, that takes half a minute.
function upd(o) { o = { initial: false, ...o }; if (performance.now() - drawn < 1000) clean(); drawn = performance.now(); chart.updateTree(o); markEx(); Nav.tree(chart); setTimeout(markEx, 50); setTimeout(() => { markEx(); Nav.tree(chart); }, 900); }
function buildTree(main) {
  const g = gender(); G = g;
  VIEW = (me?.person_id && P[me.person_id]) ? me.person_id : (P[JASON] ? JASON : null); upCache = null; relCache = {};
  const data = ids.map(id => ({ id, data: { gender: g[id], alone: maker(P[id]) }, rels: { parents: viaSpouse(id) ? [] : vis(P[id].par), spouses: vis(P[id].sp), children: vis(P[id].kids).filter(k => !maker(P[id]) || !viaSpouse(k)) } }));
  $('#FamilyChart').innerHTML = '';
  chart = f3.createChart('#FamilyChart', data).setTransitionTime(800).setCardXSpacing(240).setCardYSpacing(140)
    .setOrientationVertical().setAncestryDepth(anc).setProgenyDepth(pro).setShowSiblingsOfMain(true).setDuplicateBranchToggle(true);
  chart.setCardHtml().setCardInnerHtmlCreator(card).setMiniTree(false).setOnHoverPathToMain()
    .setOnCardClick((e, d) => Nav.on() ? Nav.visit(d.data.id) : pick(d.data.id));
  chart.updateMainId(main);
  upd({ initial: true });
  if (innerWidth < 900) Nav.focus(main);   // a phone starts close enough to read; the map shows the rest
}
// A tap on a card is only a look: it opens the details and leaves the tree as it is. A second tap brings the panel up on a phone.
function pick(id) {
  if (!P[id]) return;
  if (id === sel && !browse) return $('#sheet').classList.add('open');
  show(id, false); history.replaceState(null, '', '#' + id); hideToast();
}
function go(id) {
  if (!P[id]) return;
  const walked = Nav.on();
  if (walked) { Nav.end(); place = null; scene = anc = usual; chart.setAncestryDepth(anc); Backdrop.to(anc); }
  if (walked || id !== chart.getMainDatum().id) { chart.updateMainId(id); upd({ tree_position: 'main_to_middle' }); caption(); Backdrop.to(sight(scene)); pills(); }
  show(id, true);
  if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
  hideToast();
}

// ---------- person panel ----------
const rl = (label, a) => a.length ? `<div class="k">${label}</div>${a.map(x => `<button data-go="${esc(x)}"><b>${esc(P[x].name)}</b><small>${esc(yrs(P[x]))}</small></button>`).join('')}` : '';
let story = null, revs = [], media = [];
async function show(id, open) {
  sel = id; browse = null; const p = P[id]; Nav.mark();
  const par = vis(p.par), sp = vis(p.sp), kids = vis(p.kids);
  const sib = [...new Set(par.flatMap(x => P[x].kids || []))].filter(x => x !== id && P[x] && !par.some(y => maker(P[y])));
  const src = (p.links || []).map(l => { let h = ''; try { h = new URL(l.u).hostname.replace('www.', ''); } catch (e) {} return `<a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.t)}</b><small>${esc(h)} ↗</small></a>`; }).join('') || '<p style="color:var(--mute)">No sources linked yet.</p>';
  $('#sh').innerHTML = `<div class="top"><h2>${esc(p.name)}</h2><div class="relt">${esc(relOf(id))}${id === VIEW || maker(p) ? '' : (!VIEW || VIEW === JASON) ? ' · to Jason' : ' · to you'}</div></div>
   <div class="chips">${(p.info || []).map(x => `<span class="chip">${esc(x)}</span>`).join('')}${(p.mil || []).map(x => `<span class="chip m">★ ${esc(x)}</span>`).join('')}${p.living ? '<span class="chip l">Living · family only</span>' : ''}${p.hollow ? `<span class="chip">${unproven(p)}</span>` : ''}</div>
   ${chart && id !== chart.getMainDatum().id ? `<button class="act g" data-center="${esc(id)}">Center the tree here</button>` : ''}
   ${connBox(id)}
   <div class="sec" id="storySec"><h3>Life story</h3><div class="story">Loading…</div></div>
   <div class="sec" id="photoSec"><h3>Photos & documents</h3><div class="ph"></div></div>
   <div class="sec rl"><h3>Family</h3>${rl('Parents', par)}${rl(sp.filter(x => !isEx(id, x)).length > 1 ? 'Spouses' : 'Spouse', sp.filter(x => !isEx(id, x)))}${rl('Former spouse (divorced)', sp.filter(x => isEx(id, x)))}${rl('Children', kids)}${rl('Siblings', sib)}${!(par.length + sp.length + kids.length + sib.length) ? '<p style="color:var(--mute)">No relatives linked yet.</p>' : ''}${me?.role === 'admin' ? '<button class="act g" id="addLink">Add a link</button>' : ''}</div>
   <div class="sec src"><h3>Sources</h3>${src}</div>
   <div class="sec" id="repSec" hidden></div>
   <div class="sec" id="histSec" hidden><h3>Change history</h3><div class="hist"></div></div>`;
  $('#sheet').scrollTop = 0;
  if (open) $('#sheet').classList.add('open');
  const [r1, r2, r3] = await Promise.all([
    sb.from('revisions').select('*').eq('person_id', id).order('created_at', { ascending: false }),
    sb.from('media').select('*').eq('person_id', id).order('created_at', { ascending: true }),
    me ? sb.from('reports').select('*').eq('person_id', id).order('created_at', { ascending: false }) : Promise.resolve({ data: [] })
  ]);
  if (sel !== id) return;
  revs = r1.data || []; media = r2.data || []; reports = r3.data || [];
  renderStory(p); renderPhotos(p); renderReports(p); renderHistory();
}
function renderStory(p) {
  const s = revs[0];
  $('#storySec').innerHTML = `<h3>Life story</h3>` + (s
    ? `<div class="storytext">${esc(s.body)}</div><div class="by">Last edited by ${esc(s.author_name || s.author_email)} · ${when(s.created_at)}</div>`
    : `<div class="story">No story yet. ${me ? `Know something about ${esc(first(p))}? Start their story.` : `Family members who sign in can write ${esc(first(p))}’s story here.`}</div>`)
    + (me ? `<button class="act" id="editStory">${s ? 'Edit story' : 'Write a story'}</button>` : '');
}
async function renderPhotos(p) {
  const live = media.filter(m => !m.removed_at);
  const box = $('#photoSec .ph');
  if (!live.length) box.outerHTML = `<p class="story" style="margin:0">${me ? 'No photos yet.' : 'No photos yet. Family members who sign in can add them.'}</p>`;
  else {
    const { data } = await sb.storage.from('photos').createSignedUrls(live.map(m => m.path), 3600);
    box.innerHTML = live.map((m, i) => { const u = data?.[i]?.signedUrl || ''; const pdf = /\.pdf$/i.test(m.path);
      return `<a class="tile" href="#" data-media="${m.id}" data-url="${esc(u)}">${pdf ? '<div class="pdf">PDF</div>' : `<img src="${esc(u)}" alt="${esc(m.caption || 'Photo')}" loading="lazy">`}${m.caption ? `<span>${esc(m.caption)}</span>` : ''}</a>`; }).join('');
  }
  if (me) $('#photoSec').insertAdjacentHTML('beforeend', '<button class="act g" id="addPhoto">Add a photo</button>');
}
function renderHistory() {
  const items = [
    ...revs.map((r, i) => ({ t: r.created_at, html: `<span>${i === 0 ? 'Current story' : 'Story version'} · ${esc(r.author_name || r.author_email)} · ${when(r.created_at)}</span>${i > 0 && me ? `<button data-restore="${r.id}">Restore</button>` : ''}` })),
    ...media.map(m => ({ t: m.created_at, html: `<span>${m.removed_at ? 'Removed photo' : 'Added photo'}${m.caption ? ' “' + esc(m.caption) + '”' : ''} · ${esc(m.author_name || m.author_email)} · ${when(m.created_at)}</span>${m.removed_at && me ? `<button data-unremove="${m.id}">Put back</button>` : ''}` }))
  ].sort((a, b) => b.t.localeCompare(a.t));
  $('#histSec').hidden = !items.length;
  $('#histSec .hist').innerHTML = items.map(x => `<div>${x.html}</div>`).join('');
}

// ---------- connection chart ----------
function connBox(id) {
  const c = connection(id); if (!c) return '';
  const who = c.start === VIEW ? 'you' : P[c.start].name.split(' ')[0];
  const via = c.ca === c.start || c.ca === id ? '' : ` through ${P[c.ca].name}${c.caSp ? ' & ' + P[c.caSp].name : ''}`;
  return `<div class="sec"><h3>How ${who === 'you' ? 'you’re' : who + ' is'} connected</h3><div class="conn">${c.start === VIEW ? esc(relOf(id)) + (via ? ', ' : '') : 'Related to ' + esc(P[c.start].name) + (via ? ' ' : '')}${esc(via.trim())}. ${c.gens} steps on the tree.</div><button class="act" data-walk="${esc(id)}">Walk ${c.start === VIEW && me?.person_id ? 'there' : 'there from ' + esc(first(P[c.start]))}</button> <button class="act g" data-path="${esc(id)}">See it as a list</button></div>`;
}
const pc2 = (x, end) => `<button class="pc2 ${esc(P[x].color || '')} ${end ? 'end' : ''}" data-pgo="${esc(x)}"><b>${esc(P[x].name)}</b><small>${esc(yrs(P[x]))}</small><small>${esc(relOf(x))}</small></button>`;
function showPath(id) {
  const c = connection(id); if (!c) return;
  const L = c.left, R = c.right;
  // ancestor/descendant: a single line
  const one = !L.length || !R.length, line = L.length ? L : R;
  $('#pTitle').textContent = `${P[c.start].name.split(' ')[0]} and ${P[id].name}`;
  $('#pSub').textContent = (c.start === VIEW ? relOf(id) + '. ' : '') + 'Shared ancestors at the top; follow each line down.';
  $('#pBody').innerHTML = `<div class="pth ${one ? 'one' : ''}"><div class="ca">${pc2(c.ca, c.ca === id || c.ca === c.start)}${c.caSp ? pc2(c.caSp) : ''}</div>` +
    (one ? `<div class="col">${line.map((x, i) => pc2(x, i === line.length - 1)).join('')}</div>`
         : `<div class="col">${L.map((x, i) => pc2(x, i === L.length - 1)).join('')}</div><div class="col">${R.map((x, i) => pc2(x, i === R.length - 1)).join('')}</div>`) + '</div>';
  $('#dPath').showModal(); $('#dPath').scrollTop = 0;
}
$('#pBody').addEventListener('click', e => { const b = e.target.closest('[data-pgo]'); if (!b) return; $('#dPath').close(); go(b.dataset.pgo); });

// ---------- browse ----------
async function lists(tab) {
  browse = tab;
  if (tab === 'recent') {
    $('#sh').innerHTML = head(tab, 'Loading…');
    const [a, b] = await Promise.all([
      sb.from('revisions').select('person_id,author_name,author_email,created_at').order('created_at', { ascending: false }).limit(40),
      sb.from('media').select('person_id,author_name,author_email,created_at,caption').is('removed_at', null).order('created_at', { ascending: false }).limit(40)]);
    const L = [...(a.data || []).map(r => ({ ...r, what: 'wrote a story for' })), ...(b.data || []).map(r => ({ ...r, what: 'added a photo of' }))]
      .filter(r => P[r.person_id]).sort((x, y) => y.created_at.localeCompare(x.created_at)).slice(0, 40);
    if (browse !== 'recent') return;
    $('#sh').innerHTML = head(tab, L.length ? 'The newest stories and photos from the family' : 'Nothing added yet. Stories and photos will show here.') +
      `<div class="rl">${L.map(r => `<button data-go="${esc(r.person_id)}"><b>${esc(P[r.person_id].name)}</b><small>${esc((r.author_name || r.author_email).split('@')[0])} ${r.what === 'added a photo of' ? '📷' : '✎'} ${when(r.created_at)}</small></button>`).join('')}</div>`;
  } else if (tab === 'reports') {
    $('#sh').innerHTML = head(tab, 'Loading…');
    const { data } = await sb.from('reports').select('*').order('status').order('created_at', { ascending: false }).limit(100);
    const L = (data || []).filter(r => P[r.person_id]);
    if (browse !== 'reports') return;
    const open = L.filter(r => r.status === 'open');
    openReps = open.length;
    $('#sh').innerHTML = head(tab, L.length ? `${open.length} open · ${L.length - open.length} closed` : 'Nothing reported yet. Family members can flag anything that doesn’t match their own research.')
      + `<div class="rl">${L.map(r => `<button data-go="${esc(r.person_id)}"><b>${esc(P[r.person_id].name)}</b><small>${r.status === 'open' ? '● ' : ''}${esc(r.subject)} · ${esc((r.author_name || r.author_email).split('@')[0])} · ${when(r.created_at)}</small></button>`).join('')}</div>`;
  } else {
    const L = ids.filter(i => tab === 'notable' ? P[i].color === 'purple' : tab === 'vets' ? P[i].mil?.length : true)
      .sort((a, b) => P[a].name.localeCompare(P[b].name));
    $('#sh').innerHTML = head(tab, `${L.length} people · tap one to see them in the tree`) +
      `<div class="rl">${L.map(x => `<button data-go="${esc(x)}"><b>${esc(P[x].name)}</b><small>${esc(relOf(x))}</small></button>`).join('')}</div>`;
  }
  $('#sheet').scrollTop = 0; $('#sheet').classList.add('open');
}
const head = (tab, sub) => `<div class="top"><h2>Browse the family</h2><div class="relt">${esc(sub)}</div></div>
  ${me && openReps && tab !== 'reports' ? `<button class="repbar" data-tab="reports">${openReps} reported ${openReps === 1 ? 'discrepancy' : 'discrepancies'} to check<small>›</small></button>` : ''}
  <div class="tabs">${[['all', 'Everyone'], ['notable', 'Notable'], ['vets', 'Veterans'], ['recent', 'New']].map(([k, t]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>`;

// ---------- sign-in ----------
const dSign = $('#dSign');
async function refreshAuth() {
  const { data: { session } } = await sb.auth.getSession();
  user = session?.user || null; me = null;
  if (user) {
    const { data } = await sb.from('members').select('email,name,role,person_id').eq('email', user.email.toLowerCase()).maybeSingle();
    me = data || null;
  }
  $('#authBtn').textContent = user ? (me?.role === 'admin' ? 'Family' : 'Sign out') : 'Sign in';
  $('#meBtn').textContent = me?.person_id ? 'Me' : 'Home';
}
$('#authBtn').onclick = async () => {
  if (!user) { $('#fEmail').hidden = false; $('#fCode').hidden = true; $('#sMsg').textContent = ''; dSign.showModal(); return; }
  if (me?.role === 'admin') { openAdmin(); return; }
  await sb.auth.signOut(); await restart();
};
$('#fEmail').onsubmit = async e => {
  e.preventDefault(); const email = $('#sEmail').value.trim().toLowerCase();
  $('#sMsg').className = 'msg'; $('#sMsg').textContent = 'Sending…';
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) { $('#sMsg').className = 'msg err'; $('#sMsg').textContent = error.message; return; }
  $('#fEmail').hidden = true; $('#fCode').hidden = false; $('#sCode').value = ''; $('#sCode').focus();
  $('#sMsg').textContent = `We sent a code to ${email}. It can take a minute; check spam too.`;
};
$('#backEmail').onclick = () => { $('#fEmail').hidden = false; $('#fCode').hidden = true; $('#sMsg').textContent = ''; };
$('#fCode').onsubmit = async e => {
  e.preventDefault();
  const { error } = await sb.auth.verifyOtp({ email: $('#sEmail').value.trim().toLowerCase(), token: $('#sCode').value.trim(), type: 'email' });
  if (error) { $('#sMsg').className = 'msg err'; $('#sMsg').textContent = 'That code didn’t work. Check it, or send a new one.'; return; }
  dSign.close(); await restart();
  if (!me) alertBox('You’re signed in, but this email isn’t on the family list yet. Ask Jason to add ' + user.email + '.');
};
function alertBox(text) { $('#lbBody').innerHTML = `<p style="color:var(--ink);font-size:16px">${esc(text)}</p>`; $('#lbRemove').hidden = true; $('#lightbox').showModal(); }

// ---------- editing ----------
$('#sh').addEventListener('click', async e => {
  const pp = e.target.closest('[data-path]'); if (pp) { showPath(pp.dataset.path); return; }
  const wk = e.target.closest('[data-walk]'); if (wk) { const c = connection(wk.dataset.walk); hideToast(); if (innerWidth < 900) $('#sheet').classList.remove('open'); if (c && !Nav.on()) usual = Math.min(anc, 14); if (c) Nav.start({ up: [...c.left].reverse().concat(c.ca), down: c.right }); return; }
  const ct = e.target.closest('[data-center]'); if (ct) { go(ct.dataset.center); if (innerWidth < 900) $('#sheet').classList.remove('open'); return; }
  const g = e.target.closest('[data-go]'); if (g) { const id = g.dataset.go; if (!browse && Nav.sees(id)) Nav.visit(id); else go(id); if (innerWidth < 900) $('#sheet').classList.remove('open'); return; }
  const t = e.target.closest('[data-tab]'); if (t) { lists(t.dataset.tab); return; }
  if (e.target.closest('#editStory')) { $('#stTitle').textContent = P[sel].name + '’s story'; $('#stBody').value = revs[0]?.body || ''; $('#stMsg').textContent = ''; $('#dStory').showModal(); return; }
  if (e.target.closest('#addPhoto')) { $('#fPhoto').reset(); $('#phMsg').textContent = ''; $('#dPhoto').showModal(); return; }
  if (e.target.closest('#addLink')) { openLink(sel); return; }
  if (e.target.closest('#repBtn')) { openRep(sel); return; }
  const cr = e.target.closest('[data-close-rep]'); if (cr) { cr.disabled = true; await closeRep(cr.dataset.closeRep, cr.dataset.as); return; }
  const r = e.target.closest('[data-restore]');
  if (r) { const old = revs.find(x => x.id == r.dataset.restore); if (old) { await saveStory(old.body); } return; }
  const u = e.target.closest('[data-unremove]');
  if (u) { await sb.from('media').update({ removed_at: null, removed_by: null }).eq('id', u.dataset.unremove); show(sel); return; }
  const m = e.target.closest('[data-media]');
  if (m) { e.preventDefault(); const item = media.find(x => x.id == m.dataset.media); const pdf = /\.pdf$/i.test(item.path);
    $('#lbBody').innerHTML = (pdf ? `<p><a href="${esc(m.dataset.url)}" target="_blank" rel="noopener">Open the PDF ↗</a></p>` : `<img src="${esc(m.dataset.url)}" alt="">`) +
      `<p style="margin-top:10px;color:var(--ink)">${esc(item.caption || '')}</p><p class="by">Added by ${esc(item.author_name || item.author_email)} · ${when(item.created_at)}</p>`;
    $('#lbRemove').hidden = !me; $('#lbRemove').dataset.id = item.id; $('#lightbox').showModal(); }
});
async function saveStory(body) {
  const { error } = await sb.from('revisions').insert({ person_id: sel, body, author_email: user.email.toLowerCase(), author_name: me.name });
  if (error) { $('#stMsg').className = 'msg err'; $('#stMsg').textContent = error.message; return false; }
  show(sel); return true;
}
$('#fStory').onsubmit = async e => { e.preventDefault(); $('#stMsg').className = 'msg'; $('#stMsg').textContent = 'Saving…';
  if (await saveStory($('#stBody').value.trim())) $('#dStory').close(); };
$('#fPhoto').onsubmit = async e => {
  e.preventDefault(); const f = $('#phFile').files[0]; if (!f) return;
  if (f.size > 15 * 1024 * 1024) { $('#phMsg').className = 'msg err'; $('#phMsg').textContent = 'That file is over 15 MB.'; return; }
  $('#phMsg').className = 'msg'; $('#phMsg').textContent = 'Uploading…';
  const path = `${sel}/${Date.now()}-${f.name.replace(/[^\w.-]+/g, '_').slice(-80)}`;
  const up = await sb.storage.from('photos').upload(path, f, { contentType: f.type });
  if (up.error) { $('#phMsg').className = 'msg err'; $('#phMsg').textContent = up.error.message; return; }
  const { error } = await sb.from('media').insert({ person_id: sel, path, caption: $('#phCap').value.trim() || null, author_email: user.email.toLowerCase(), author_name: me.name });
  if (error) { $('#phMsg').className = 'msg err'; $('#phMsg').textContent = error.message; return; }
  $('#dPhoto').close(); show(sel);
};
$('#lbRemove').onclick = async () => {
  await sb.from('media').update({ removed_at: new Date().toISOString(), removed_by: user.email.toLowerCase() }).eq('id', $('#lbRemove').dataset.id);
  $('#lightbox').close(); show(sel);
};
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

// ---------- admin ----------
const plabel = id => `${P[id].name} (${yrs(P[id]) || P[id].rel || id})`;
let plistDone = false;
const pidFrom = v => { v = (v || '').trim(); if (!v) return null; const hit = ids.find(i => plabel(i) === v) || ids.find(i => P[i].name.toLowerCase() === v.toLowerCase()); return hit || undefined; };
async function openAdmin() {
  $('#aMsg').textContent = ''; $('#fAdd').reset();
  if (!plistDone) { $('#plist').innerHTML = [...ids].sort((a, b) => P[a].name.localeCompare(P[b].name)).map(i => `<option value="${esc(plabel(i))}">`).join(''); plistDone = true; }
  const { data } = await sb.from('members').select('*').order('added_at');
  $('#mList').innerHTML = (data || []).map(m => `<li><span><b>${esc(m.name || '')}</b><br><small style="color:var(--mute)">${esc(m.email)} · ${m.role === 'admin' ? 'Admin' : 'Family'}<br>${m.person_id && P[m.person_id] ? 'On the tree as ' + esc(P[m.person_id].name) : 'Not linked to the tree yet'}</small><br><input class="lnk" data-em="${esc(m.email)}" list="plist" placeholder="Link to a person…" style="margin-top:6px;width:100%;font-size:16px;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink)"></span>${m.email !== user.email.toLowerCase() ? `<span style="display:flex;flex-direction:column;gap:6px"><button class="act" data-inv="${esc(m.email)}" style="margin:0">Send invite</button><button class="act g" data-rm="${esc(m.email)}" style="margin:0">Remove</button></span>` : ''}</li>`).join('') +
    `<li><span style="color:var(--mute);font-size:14px">Signed in as ${esc(user.email)}</span><button class="act g" id="signOut" style="margin:0">Sign out</button></li>`;
  $('#dAdmin').showModal();
}
$('#fAdd').onsubmit = async e => {
  e.preventDefault();
  const pid = pidFrom($('#aPerson').value);
  if (pid === undefined) { $('#aMsg').className = 'msg err'; $('#aMsg').textContent = 'Pick the person from the list as it appears, or leave it blank.'; return; }
  const { error } = await sb.from('members').insert({ email: $('#aEmail').value.trim().toLowerCase(), name: $('#aName').value.trim(), role: $('#aRole').value, added_by: user.email.toLowerCase(), person_id: pid });
  if (error) { $('#aMsg').className = 'msg err'; $('#aMsg').textContent = /duplicate/.test(error.message) ? 'That email is already on the list.' : error.message; return; }
  const em = $('#aEmail').value.trim().toLowerCase(), doInv = $('#aInvite').checked;
  await openAdmin();
  if (doInv) await invite(em); else { $('#aMsg').className = 'msg'; $('#aMsg').textContent = 'Added. Tap “Send invite” next to their name when you want to email them.'; }
};
$('#mList').addEventListener('change', async e => {
  const inp = e.target.closest('.lnk'); if (!inp) return;
  const pid = pidFrom(inp.value); if (!pid) return;
  await sb.from('members').update({ person_id: pid }).eq('email', inp.dataset.em);
  if (inp.dataset.em === user.email.toLowerCase()) { me.person_id = pid; HOME = pid; }
  openAdmin();
});
const SITE = 'https://xcrjay.github.io/watrous-family/';
async function invite(em) {
  $('#aMsg').className = 'msg'; $('#aMsg').textContent = `Sending an invite to ${em}…`;
  const { error } = await sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: true, emailRedirectTo: SITE } });
  if (error) { $('#aMsg').className = 'msg err'; $('#aMsg').textContent = /rate|seconds/i.test(error.message) ? 'Too many emails just now. Wait a minute and try “Send invite” again.' : 'Couldn’t send: ' + error.message; return; }
  $('#aMsg').textContent = `Invite sent to ${em}. They tap “Open the family site” in the email (it works for 24 hours).`;
  $('#aMsg').scrollIntoView({ block: 'nearest' });
}
$('#mList').addEventListener('click', async e => {
  const iv = e.target.closest('[data-inv]'); if (iv) { iv.disabled = true; await invite(iv.dataset.inv); iv.disabled = false; return; }
  const b = e.target.closest('[data-rm]'); if (b) { await sb.from('members').delete().eq('email', b.dataset.rm); openAdmin(); return; }
  if (e.target.closest('#signOut')) { $('#dAdmin').close(); await sb.auth.signOut(); await restart(); }
});

// ---------- discrepancy reports ----------
let reports = [], openReps = 0;
function repSubjects(id) {
  const p = P[id], out = ['His or her name', ...(p.info || []).map(x => x.length > 60 ? x.slice(0, 57) + '…' : x)];
  const nm = x => P[x] ? P[x].name : null;
  vis(p.par).forEach(x => out.push(`Parent: ${nm(x)}`));
  vis(p.sp).forEach(x => out.push(`${isEx(id, x) ? 'Former spouse' : 'Spouse'}: ${nm(x)}`));
  vis(p.kids).forEach(x => out.push(`Child: ${nm(x)}`));
  [...new Set(vis(p.par).flatMap(x => P[x].kids || []))].filter(x => x !== id && P[x]).forEach(x => out.push(`Brother or sister: ${nm(x)}`));
  out.push('A missing person or link', 'Something else');
  return out;
}
function renderReports(p) {
  const sec = $('#repSec'); if (!sec) return;
  const open = reports.filter(r => r.status === 'open'), done = reports.filter(r => r.status !== 'open');
  const box = r => `<div class="rep ${r.status === 'open' ? '' : 'done'}"><b>${esc(r.subject)}</b>
    <div class="meta">${esc(r.author_name || r.author_email)} · ${when(r.created_at)}${r.status === 'open' ? '' : ' · ' + (r.status === 'resolved' ? 'Fixed' : 'Left as it was')}</div>
    <p>${esc(r.body)}</p>${r.source ? `<div class="meta">Source: ${esc(r.source)}</div>` : ''}
    ${r.note ? `<div class="meta">Jason: ${esc(r.note)}</div>` : ''}
    ${r.status === 'open' && me?.role === 'admin' ? `<div class="row"><button class="act" data-close-rep="${r.id}" data-as="resolved" style="margin:0">Fixed it</button><button class="act g" data-close-rep="${r.id}" data-as="declined" style="margin:0">Leave as is</button></div>` : ''}</div>`;
  sec.innerHTML = `<h3>Reported discrepancies${open.length ? ` <span class="chip l">${open.length} open</span>` : ''}</h3>`
    + (reports.length ? open.map(box).join('') + done.map(box).join('') : `<div class="story">Nothing reported. If something here doesn’t match your own research, say so and Jason will check it.</div>`)
    + (me ? `<button class="act g" id="repBtn">Report something that doesn’t line up</button>` : '');
  sec.hidden = !me && !reports.length;
}
function openRep(id) {
  $('#rpTitle').textContent = `Something wrong about ${P[id].name}?`;
  $('#fRep').reset(); $('#rpMsg').textContent = '';
  $('#rpSubject').innerHTML = repSubjects(id).map(x => `<option>${esc(x)}</option>`).join('');
  $('#dRep').showModal();
}
$('#fRep').onsubmit = async e => {
  e.preventDefault();
  $('#rpMsg').className = 'msg'; $('#rpMsg').textContent = 'Sending…';
  const { error } = await sb.from('reports').insert({
    person_id: sel, subject: $('#rpSubject').value, body: $('#rpBody').value.trim(),
    source: $('#rpSource').value.trim() || null, author_name: me.name || null });
  if (error) { $('#rpMsg').className = 'msg err'; $('#rpMsg').textContent = 'Could not send: ' + error.message; return; }
  $('#dRep').close(); show(sel);
};
async function closeRep(id, as) {
  await sb.from('reports').update({ status: as, closed_at: new Date().toISOString(), closed_by: user.email.toLowerCase() }).eq('id', id);
  show(sel);
}

// ---------- add a link ----------
const KIND = {
  parent:  { t:'Parent',            blurb:p=>`Add a parent of ${first(p)}`,                        head:'Parents already on the tree',              get:a=>vis(P[a].par) },
  spouse:  { t:'Husband or wife',   blurb:p=>`Add someone ${first(p)} married`,                    head:'Husbands and wives already on the tree',   get:a=>vis(P[a].sp) },
  child:   { t:'Child',             blurb:p=>`Add one of ${first(p)}’s children`,                  head:'Children already on the tree',             get:a=>vis(P[a].kids) },
  sibling: { t:'Brother or sister', blurb:p=>`Add one of ${first(p)}’s brothers or sisters`,       head:'Brothers and sisters already on the tree', get:a=>[...new Set(vis(P[a].par).flatMap(x=>P[x].kids||[]))].filter(x=>x!==a&&P[x]) }
};
let lk = {};
function fillPlist() { if (plistDone) return; $('#plist').innerHTML = [...ids].sort((a,b)=>P[a].name.localeCompare(P[b].name)).map(i=>`<option value="${esc(plabel(i))}">`).join(''); plistDone = true; }
function openLink(anchor) { lk = { anchor }; $('#lkMsg').textContent = ''; lkStep1(); $('#dLink').showModal(); }

function lkStep1() {
  const p = P[lk.anchor];
  $('#lkTitle').textContent = `Add a link to ${p.name}`;
  const noPar = !vis(p.par).length;
  $('#lkBody').innerHTML = `<p>What kind of connection are you adding?</p><div class="opts">` +
    Object.entries(KIND).map(([k, v]) => {
      const off = k === 'sibling' && noPar;
      return `<button type="button" data-kind="${k}"${off ? ' disabled style="opacity:.45"' : ''}><b>${esc(v.t)}</b><small>${off ? `Add a parent for ${esc(first(p))} first — brothers and sisters are linked through their parents.` : esc(v.blurb(p))}</small></button>`;
    }).join('') + `</div>`;
}

function lkStep2(kind) {
  lk.kind = kind; lk.target = null; lk.fresh = null;
  const p = P[lk.anchor], v = KIND[kind];
  fillPlist();
  $('#lkMsg').textContent = '';
  $('#lkBody').innerHTML = `<p>${esc(v.blurb(p))}.</p>
   <label class="fld"><span>Already on the tree? Start typing their name</span><input id="lkFind" list="plist" autocomplete="off" placeholder="Search the tree…"></label>
   <h4>Or add someone new</h4>
   <label class="fld"><span>Full name</span><input id="lkName" maxlength="120" autocomplete="off"></label>
   <label class="fld"><span>Years or a note (optional)</span><input id="lkInfo" maxlength="200" autocomplete="off" placeholder="e.g. 1948–2012, or b. Salem, NY"></label>
   <label class="fld"><span>Man or woman</span><select id="lkSex"><option value="">Not sure</option><option value="M">Man</option><option value="F">Woman</option></select></label>
   <label style="display:flex;gap:10px;align-items:center;margin:12px 0;font-size:15px"><input id="lkLiving" type="checkbox" checked style="width:22px;height:22px"> Still living — hidden from anyone not signed in</label>
   <div class="row"><button class="act" type="button" id="lkNext">Next</button><button class="act g" type="button" id="lkBack">Back</button></div>`;
}

function lkStep3() {
  const p = P[lk.anchor], v = KIND[lk.kind], have = v.get(lk.anchor);
  const nm = lk.fresh ? lk.fresh.name : P[lk.target].name;
  const sub = lk.fresh ? (lk.fresh.info || 'New — not on the tree yet') : (yrs(P[lk.target]) || relOf(lk.target) || '');
  const sp = lk.kind === 'child' ? vis(p.sp).filter(x => !isEx(lk.anchor, x)) : [];
  $('#lkMsg').textContent = '';
  $('#lkBody').innerHTML =
    `<div class="warn">Before saving, check this isn’t someone already on the list below under another name — “Rob” and “Robert” are the same man.</div>
     <h4>${esc(v.head)}</h4>
     <div class="who">${have.length ? have.map(x => `<div><b>${esc(P[x].name)}</b><small>${esc(yrs(P[x]) || relOf(x) || '')}</small></div>`).join('') : '<div><small style="color:var(--mute)">None yet.</small></div>'}
      <div class="isnew"><b>${esc(nm)}</b><small>${esc(sub)}</small><small style="margin-top:4px">Being added now</small></div></div>`
    + (sp.length === 1 ? `<label style="display:flex;gap:10px;align-items:center;margin:14px 0;font-size:15px"><input id="lkAlso" type="checkbox" checked style="width:22px;height:22px"> ${esc(P[sp[0]].name)} is the other parent</label>` : '')
    + `<div class="row"><button class="act" type="button" id="lkSave">Save this link</button><button class="act g" type="button" id="lkBack2">Back</button></div>`;
  lk.spOpt = sp.length === 1 ? sp[0] : null;
}

function lkCollect() {
  const find = ($('#lkFind').value || '').trim();
  const name = ($('#lkName').value || '').trim();
  const bad = t => { $('#lkMsg').className = 'msg err'; $('#lkMsg').textContent = t; return false; };
  if (find && name) return bad('Pick someone from the tree or add someone new, not both.');
  if (!find && !name) return bad('Either pick someone from the tree or type a name for someone new.');
  if (find) {
    const pid = pidFrom(find);
    if (!pid) return bad('Pick the person from the list exactly as it appears.');
    if (pid === lk.anchor) return bad('That is the same person.');
    if (lk.kind === 'sibling' && vis(P[pid].par).length) return bad(`${P[pid].name} already has parents on the tree. If they are the same parents, the two are already brothers and sisters.`);
    lk.target = pid; lk.fresh = null;
  } else {
    lk.target = null;
    lk.fresh = { name, info: ($('#lkInfo').value || '').trim(), sex: $('#lkSex').value || null, living: $('#lkLiving').checked };
  }
  return true;
}

async function lkSave() {
  const A = lk.anchor, kind = lk.kind;
  $('#lkMsg').className = 'msg'; $('#lkMsg').textContent = 'Saving…';
  try {
    let B = lk.target;
    if (lk.fresh) {
      B = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const info = []; if (lk.fresh.info) info.push(lk.fresh.info);
      info.push(`Added by ${me.name || user.email} · not yet checked`);
      const row = { id: B, name: lk.fresh.name, rel: '', info, links: [], color: 'gray', hollow: false, living: lk.fresh.living, sex: lk.fresh.sex, par: [], sp: [], kids: [] };
      const { error } = await sb.from('people').insert(row); if (error) throw error;
      P[B] = row; ids.push(B);
    }
    const patch = {};
    const put = (id, f, val) => { const cur = patch[id]?.[f] || (P[id][f] || []).slice(); if (!cur.includes(val)) cur.push(val); (patch[id] ||= {})[f] = cur; };
    if (kind === 'parent')  { put(A, 'par', B);  put(B, 'kids', A); }
    if (kind === 'spouse')  { put(A, 'sp', B);   put(B, 'sp', A); }
    if (kind === 'child')   { put(A, 'kids', B); put(B, 'par', A);
      if (lk.spOpt && $('#lkAlso')?.checked) { put(lk.spOpt, 'kids', B); put(B, 'par', lk.spOpt); } }
    if (kind === 'sibling') { for (const pa of vis(P[A].par)) { put(pa, 'kids', B); put(B, 'par', pa); } }
    for (const [id, fields] of Object.entries(patch)) { const { error } = await sb.from('people').update(fields).eq('id', id); if (error) throw error; }
    await sb.from('people_log').insert({ person_id: B, anchor_id: A, kind, action: lk.fresh ? 'add' : 'link', author_name: me.name || null, detail: { name: P[B]?.name || lk.fresh?.name } });

    $('#dLink').close();
    plistDone = false;
    await loadPeople();
    G = gender();
    if (lk.fresh && P[B] && !P[B].rel) {
      const svV = VIEW, svU = upCache; VIEW = JASON; upCache = null; relCache = {};
      const r = blood(B) || '';
      VIEW = svV; upCache = svU; relCache = {};
      if (r && r !== 'You') { await sb.from('people').update({ rel: r }).eq('id', B); P[B].rel = r; }
    }
    buildTree(A); show(A, true);
  } catch (err) {
    $('#lkMsg').className = 'msg err';
    $('#lkMsg').textContent = 'Could not save: ' + (err.message || err);
  }
}

$('#lkBody').addEventListener('click', e => {
  const k = e.target.closest('[data-kind]'); if (k) { lkStep2(k.dataset.kind); return; }
  if (e.target.closest('#lkBack')) { lkStep1(); return; }
  if (e.target.closest('#lkBack2')) { lkStep2(lk.kind); return; }
  if (e.target.closest('#lkNext')) { if (lkCollect()) lkStep3(); return; }
  if (e.target.closest('#lkSave')) { e.target.closest('#lkSave').disabled = true; lkSave(); return; }
});

// ---------- controls ----------
$('#grab').onclick = () => $('#sheet').classList.toggle('open');
$('#sh').addEventListener('click', e => { if (innerWidth < 900 && e.target.closest('.top')) $('#sheet').classList.toggle('open'); }, true);
$('#meBtn').onclick = () => { go(HOME); if (anc > 4) depth(2, pro); else upd({ tree_position: 'main_to_middle' }); };
$('#browseBtn').onclick = () => browse ? show(sel) : lists('all');
// how many generations we have above someone
function topOf(id) {
  let row = [id], seen = new Set(row), g = 0;
  for (;;) { row = [...new Set(row.flatMap(x => vis(P[x].par)))].filter(x => !seen.has(x)); if (!row.length) return g; row.forEach(x => maker(P[x]) || seen.add(x)); g++; }
}
// Show the whole tree while its cards can still be read. Past that, frame the oldest people on show instead.
function frameTree() {
  const svg = $('#FamilyChart svg.main_svg'), tree = chart.store.getTree(), box = svg.getBoundingClientRect(), phone = innerWidth < 900;
  if (Math.min(box.width / tree.dim.width, box.height / tree.dim.height) > (phone ? .3 : .34)) return upd({ tree_position: 'fit' });
  upd({ tree_position: 'inherit' });
  const up = tree.data.filter(d => d.is_ancestry), high = Math.max(...up.map(d => d.depth)), row = up.filter(d => d.depth === high).map(d => d.x).sort((a, b) => a - b), k = phone ? .62 : .8, wide = (box.width - 60) / k - 220;
  let best = [0, 0]; row.forEach((x, n) => { let m = n; while (m + 1 < row.length && row[m + 1] - x <= wide) m++; if (m - n + 1 > best[1] - best[0] || n === 0) best = [n, m + 1]; });
  const seen = row.slice(...best), x = (seen[0] + seen[seen.length - 1]) / 2, y = up.find(d => d.depth === high).y;
  f3.handlers.cardToMiddle({ datum: { x, y: box.height / 2 + k * y - box.height * .3 }, svg, svg_dim: box, scale: k, transition_time: 900 });
}
function pills() {
  const top = topOf(chart.getMainDatum().id); $('#av').textContent = anc; $('#pv').textContent = pro;
  $('#ad').disabled = $('#atop').disabled = anc >= top; $('#au').disabled = anc <= 1; $('#atop').title = `All the way up: ${top} generations`;
}
// work out the new tree without drawing it, so frameTree draws it just once
const measure = () => { chart.store.setOnUpdate(() => {}); chart.updateTree({}); chart.setOnUpdate(); };
// how many generations we have below someone, stopping before there are more cards than a device can move smoothly
function footOf(id, most = 1500) {
  let row = vis(P[id].kids), g = 0, n = 0;
  while (row.length && g < 99) { n += row.length + row.reduce((a, x) => a + vis(P[x].sp).length, 0); if (n > most) break; g++; row = row.flatMap(x => vis(P[x].kids)); }
  return g;
}
const depth = (a, p, whole) => { anc = Math.max(1, Math.min(a, topOf(chart.getMainDatum().id))); pro = Math.max(0, Math.min(Math.max(6, pro), p)); chart.setAncestryDepth(anc).setProgenyDepth(pro); scene = anc; caption(); Backdrop.to(sight(anc)); measure(); whole ? upd({ tree_position: 'fit' }) : frameTree(); pills(); };
$('#au').onclick = () => depth(anc - 1, pro); $('#ad').onclick = () => depth(anc + 1, pro); $('#atop').onclick = () => depth(99, pro);
$('#aall').onclick = () => { pro = Math.max(pro, footOf(chart.getMainDatum().id)); depth(99, pro, true); };   // every generation up and down, all in view
// press and hold to keep climbing
for (const [b, d] of [['#au', -1], ['#ad', 1]]) { let t; const el = $(b), stop = () => clearTimeout(t), again = () => { if (el.disabled) return; depth(anc + d, pro); t = setTimeout(again, 700); };
  el.addEventListener('pointerdown', () => { stop(); t = setTimeout(again, 800); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(e, stop); }
$('#pu').onclick = () => depth(anc, pro - 1); $('#pd').onclick = () => depth(anc, pro + 1);
$('#fit').onclick = () => upd({ tree_position: 'fit' });
const q = $('#q'), hits = $('#hits');
q.addEventListener('input', () => { const t = q.value.trim().toLowerCase(); if (t.length < 2) { hits.style.display = 'none'; return; }
  const r = ids.filter(i => P[i].name.toLowerCase().includes(t)).slice(0, 30);
  hits.innerHTML = r.length ? r.map(i => `<button data-id="${esc(i)}">${esc(P[i].name)}<small>${esc(relOf(i))} · ${esc(yrs(P[i]))}</small></button>`).join('') : '<button disabled>No one by that name yet</button>';
  hits.style.display = 'block'; });
q.addEventListener('keydown', e => { if (e.key === 'Enter') hits.querySelector('[data-id]')?.click(); });
hits.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; q.value = ''; hits.style.display = 'none'; q.blur(); go(b.dataset.id); });
document.addEventListener('click', e => { if (!e.target.closest('.srch')) hits.style.display = 'none'; });
let tt; const hideToast = () => { const t = $('#toast'); if (t) { t.style.opacity = 0; clearTimeout(tt); tt = setTimeout(() => t.remove(), 700); } };
new MutationObserver((m, o) => { if (!document.body.classList.contains('opening')) { o.disconnect(); setTimeout(hideToast, 7000); } }).observe(document.body, { attributes: true });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (P[h] && h !== sel) go(h); });

// ---------- start ----------
// Birth years up the tree from whoever is in the middle, so the view can say when it is.
let when0 = [], era0 = [], bigYear = '';
const yearIn = p => { if (/^(The age of |After |In the beginning|\d+ BC\b)/.test(yrs(p))) return NaN; const m = /(?:^|\b[bcd]\. ?|\baft\. |\bbef\. )([5-9]\d\d)\b|\b([89]\d\d|1\d{3}|20\d\d)\b/.exec(yrs(p)); return m ? +(m[1] || m[2]) : NaN; };
// Where a card gives no year, it may open with a century, a year BC or an age instead ("The age of Woden · …").
const eraIn = p => { const t = yrs(p).split(' · ')[0]; return /^\d+(st|nd|rd|th) century$/.test(t) ? 'The ' + t : /^(The age of |After |In the beginning|\d+ BC$)/.test(t) ? t : ''; };
function yearsUp(id) {
  const out = []; let row = [id], seen = new Set(row); era0 = [];
  let oldest = 9999;
  for (let g = 0; row.length; g++) {
    const ys = row.map(x => yearIn(P[x])).filter(Boolean).sort((a, b) => a - b);
    out[g] = ys.length ? oldest = Math.min(oldest, ys[ys.length >> 1]) : null; era0[g] = row.map(x => eraIn(P[x])).find(Boolean) || '';       // each row back is never later than the one before it
    row = [...new Set(row.flatMap(x => vis(P[x].par)))].filter(x => !seen.has(x)); row.forEach(x => maker(P[x]) || seen.add(x));   // God may be beside Mary and above Adam as well
  }
  return out;
}
// Whoever is in the middle, Adam and Eve are always in the garden, and the first light is always at the very top.
const eraAt = g => era0[Math.min(g, era0.length - 1)];   // past the end of the tree, it stays the time of the oldest person
const sight = g => eraAt(g) === 'In the beginning' ? 89 : eraAt(g) === '4004 BC' ? Math.min(88, Math.max(g, 85)) : g;
const near10 = y => Math.round(y / 10) * 10;
function caption() {
  when0 = yearsUp(chart?.getMainDatum()?.id || HOME);
  // the time frame of the top row; where its dates are missing, all we know is that it was earlier
  const y = place ? yearIn(P[place]) || when0[scene] : when0[scene], old = when0.slice(0, scene).filter(Boolean).pop(), el = $('#place'), era = place ? eraIn(P[place]) || eraAt(scene) : eraAt(scene), text = y ? `Around ${near10(y)}` : era ? era : old ? `Before ${near10(old)}` : '', html = text && `<b>${text}</b>`;
  if (el.innerHTML === html) return;
  el.classList.remove('in'); void el.offsetWidth; el.innerHTML = html; el.classList.add('in');
}
function yearAt(z) { // the year for a point on the journey, between the generations we have dates for
  let a = null, b = null;
  for (let g = 1; g < when0.length; g++) { if (!when0[g]) continue; const r = Backdrop.rest(g); if (r <= z) a = [r, when0[g]]; else { b = [r, when0[g]]; break; } }
  if (!a || !b) return (a || b || [])[1]; return Math.round(a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]));
}
let zoomEl = null, zoomBox = [], passing = false;
function onMove(z, moving) {
  if (!place && moving && Math.abs(z - Backdrop.rest(sight(scene))) > 2.5) { const y = yearAt(z), b = $('#place b'), g = Math.round(z) + 1, t = (!when0[g] && era0[g]) || (y && `Around ${near10(y)}`); if (t && b) { b.textContent = t; passing = true; } } else if (passing) { passing = false; caption(); }   // on a long climb the years go by
  document.body.classList.toggle('changing', !place && !!moving && Math.abs(z - Backdrop.rest(sight(scene))) > .16);   // the cards step back while the scene changes
  if (document.body.classList.contains('opening')) {
    const y = yearAt(z); if (y && y !== bigYear) $('#opYear').textContent = bigYear = y; return;
  }
  if (!zoomEl?.isConnected || zoomBox[2] !== innerWidth || zoomBox[3] !== innerHeight) { zoomEl = [...document.querySelectorAll('#FamilyChart *')].find(e => e.__zoom); zoomBox = [zoomEl?.clientWidth, zoomEl?.clientHeight, innerWidth, innerHeight]; }   // measured once, since measuring every frame makes the page lay itself out again
  if (zoomEl) { const t = zoomEl.__zoom; Backdrop.pan(t.x - zoomBox[0] / 2, t.y - zoomBox[1] / 2); }
}
Nav.init({
  esc, person: id => P[id], rel: relOf, year: p => (yearIn(p) || eraIn(p) ? yrs(p).split(' · ')[0] : ''), main: () => chart.getMainDatum().id, picked: () => sel, still: () => Backdrop.quiet(),
  you: id => id === me?.person_id ? 'You' : P[id].name, show: id => { if (sel !== id) show(id); history.replaceState(null, '', '#' + id); },
  hang: (id, up) => { chart.updateMainId(id); anc = Math.max(1, up); pro = Math.min(pro, 2); chart.setAncestryDepth(anc).setProgenyDepth(pro); when0 = yearsUp(id); clean(); upd({ tree_position: 'inherit', transition_time: 0 }); pills(); },
  scene: (g, id) => { place = g === null ? null : id; scene = g === null ? anc : Math.max(1, g); caption(); Backdrop.to(sight(scene)); }
});
const worldReady = new Promise(ready => Backdrop.start($('#backdrop'), anc, { ready, onMove }));
// The opening: fall forward from the oldest generation we know to the present, then the tree appears.
function opened() { document.body.classList.remove('opening', 'flying'); if (chart && sight(scene) !== scene) Backdrop.to(sight(scene)); }   // a link straight to Adam opens in the garden
function fly(asked) {
  let top = 0; when0 = yearsUp(HOME); when0.forEach((y, g) => { if (y && g <= 14) top = g; });
  if (top < 3 || Backdrop.hidden() || (Backdrop.quiet() && !asked)) return opened();
  document.body.classList.add('opening', 'flying'); const z = Backdrop.rest(top); Backdrop.fly(z, 2.5 + z * .8, opened);
}
$('#opSkip').onclick = () => Backdrop.skip();
$('#brand').onclick = () => { if (!document.body.classList.contains('opening') && chart) { if (Nav.on()) go(HOME); if (anc !== 2) depth(2, pro); fly(true); } };
const motionBtn = () => { const on = !Backdrop.quiet(); $('#motion').textContent = on ? 'Motion on' : 'Motion off'; $('#motion').setAttribute('aria-pressed', on); document.documentElement.classList.toggle('less-motion', !on); };
$('#motion').onclick = () => { Backdrop.motion(Backdrop.quiet()); motionBtn(); };
motionBtn();
// Background off is a plain white page with the same tree on it. The class is set in the page's head too, so a reload never flashes dark.
const backBtn = () => { const on = !Backdrop.hidden(); $('#back').textContent = on ? 'Background on' : 'Background off'; $('#back').setAttribute('aria-pressed', on); document.documentElement.classList.toggle('plain', !on); $('#motion').disabled = !on; Nav.mark(); };
$('#back').onclick = () => { Backdrop.show(Backdrop.hidden()); backBtn(); };
backBtn();
async function restart() {
  await refreshAuth();
  await loadPeople();
  if (me) { const { count } = await sb.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'); openReps = count || 0; }
  const h = location.hash.slice(1), start = P[h] ? h : HOME;
  Nav.end(); place = null;
  buildTree(start); show(start); caption(); pills();
}
Promise.all([restart(), worldReady]).then(() => {
  let first = true; try { first = !sessionStorage.flown; sessionStorage.flown = 1; } catch (e) {}
  first ? fly() : opened();
}).catch(e => { opened(); console.error(e); $('#sh').textContent = 'Could not load the family data. Please refresh.'; });
}
