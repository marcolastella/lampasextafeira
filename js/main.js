import { esc, splitConcerti, featureHTML, tileHTML, detailHTML, dateParts, weekday, icsFor } from './concerti.js';

const $ = id => document.getElementById(id);
const refreshParallax = () => dispatchEvent(new Event('parallax:refresh'));

/* ---------- hero logo: inlined so its colour layers can animate ---------- */
async function liveLogo() {
  const box = $('hero-logo');
  try {
    box.innerHTML = await (await fetch('assets/logo.svg')).text();
    const svg = box.querySelector('svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.removeAttribute('role');
    requestAnimationFrame(() => box.classList.add('is-live'));
  } catch { /* the <img> stays */ }
}

/* ---------- top bar turns solid after the hero ---------- */
function topBar() {
  const bar = $('top-bar');
  const onScroll = () => bar.classList.toggle('is-solid', scrollY > innerHeight * 0.6);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------- shows ---------- */
async function loadShows() {
  // The query string skips the cache, so new shows appear as soon as GitHub Pages has published them.
  const res = await fetch(`data/concerti.json?v=${Date.now()}`);
  if (!res.ok) throw new Error('concerti.json not found');
  return res.json();
}

function renderUpcoming(upcoming) {
  if (!upcoming.length) return;
  $('upcoming').innerHTML = `<h3 class="sub">next shows</h3>${upcoming.map(c => featureHTML(c)).join('')}`;
  const next = upcoming.find(c => c.stato !== 'annullato');
  if (next) {
    const p = dateParts(next.data);
    const el = $('next-show');
    el.innerHTML = `Next show <a href="#live">${weekday(p)} ${p.num} ${p.month}, ${esc(next.luogo)}, ${esc(next.citta)}</a>`;
    el.hidden = false;
  }
}

/* The poster wall: columns drift at different speeds as you scroll */
const SPEEDS = [0, -0.08, -0.03, -0.12];
let pastShows = [];
let year = 'all';
let columns = 0;

function columnCount() {
  return innerWidth >= 1100 ? 4 : innerWidth >= 720 ? 3 : 2;
}

function renderWall() {
  columns = columnCount();
  const shows = year === 'all' ? pastShows : pastShows.filter(c => c.data.startsWith(year));
  const cols = Array.from({ length: columns }, () => []);
  shows.forEach((c, i) => cols[i % columns].push(tileHTML(c)));
  $('wall').innerHTML = cols.map((col, i) =>
    `<div class="wall__col" data-parallax="${SPEEDS[i]}" data-max="120">${col.join('')}</div>`).join('');
  refreshParallax();
}

function renderYears() {
  const years = [...new Set(pastShows.map(c => c.data.slice(0, 4)))];
  $('years').innerHTML = ['all', ...years].map(y =>
    `<button type="button" class="years__btn" data-year="${y}" aria-pressed="${y === year}">${y === 'all' ? 'All' : y}</button>`).join('');
  const first = pastShows.at(-1)?.data.slice(0, 4);
  $('live-count').textContent = `${pastShows.length} shows since ${first}. Tap a poster for the details.`;
}

function bindWall() {
  $('years').addEventListener('click', e => {
    const b = e.target.closest('[data-year]');
    if (!b) return;
    year = b.dataset.year;
    $('years').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    renderWall();
  });
  addEventListener('resize', () => { if (columnCount() !== columns) renderWall(); });
}

/* ---------- show detail ---------- */
function bindDialog(list) {
  const dlg = $('gig');
  document.addEventListener('click', e => {
    const tile = e.target.closest('[data-gig]');
    if (tile) {
      const c = list.find(x => x.id === tile.dataset.gig);
      if (!c) return;
      $('gig-content').innerHTML = detailHTML(c);
      dlg.showModal();
      return;
    }
    if (e.target.closest('[data-close]') || e.target === dlg) dlg.close();
  });
}

function bindIcs(list) {
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-ics]');
    if (!btn) return;
    const c = list.find(x => x.id === btn.dataset.ics);
    if (!c) return;
    const blob = new Blob([icsFor(c)], { type: 'text/calendar' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `lampa-sexta-feira-${c.data}.ics` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

liveLogo();
topBar();
loadShows().then(list => {
  const { upcoming, past } = splitConcerti(list);
  pastShows = past;
  renderUpcoming(upcoming);
  renderYears();
  renderWall();
  bindWall();
  bindDialog(list);
  bindIcs(list);
  refreshParallax();
}).catch(err => console.error(err));
