// Shared by the public site, the camarim (admin) and tools/prerender.mjs.
// Data fields stay in Italian (data, ora, luogo…) because the camarim writes them.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SITE = 'https://lampasextafeira.com/';

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

export function splitConcerti(list) {
  const today = todayISO();
  const upcoming = list.filter(c => c.data >= today).sort((a, b) => a.data.localeCompare(b.data) || (a.ora || '').localeCompare(b.ora || ''));
  const past = list.filter(c => c.data < today).sort((a, b) => b.data.localeCompare(a.data));
  return { upcoming, past };
}

export function dateParts(iso) {
  const d = parseDate(iso);
  return {
    day: DAYS[d.getDay()], num: d.getDate(), month: MONTHS[d.getMonth()], monthLong: MONTHS_LONG[d.getMonth()],
    year: d.getFullYear(), friday: d.getDay() === 5,
    dd: String(d.getDate()).padStart(2, '0'), mm: String(d.getMonth() + 1).padStart(2, '0')
  };
}

/** "Sexta-feira" on Fridays: the band's name is the Portuguese for Friday. */
export const weekday = p => (p.friday ? 'Sexta-feira' : p.day);
export function shortDate(iso) { const p = dateParts(iso); return `${p.num} ${p.month} ${p.year}`; }
export function longDate(iso) { const p = dateParts(iso); return `${weekday(p)} ${p.num} ${p.monthLong} ${p.year}`; }

export function mapsUrl(c) {
  const q = [c.luogo, c.indirizzo, c.citta].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

const isTicket = url => /ticket|eventbrite|biglietteria|ticketino|eventfrog/i.test(url || '');
const title = c => (c.titolo && c.titolo !== c.luogo ? c.titolo : '');
const statusBadge = c => c.stato === 'annullato' ? '<span class="badge badge--red">Cancelled</span>'
  : c.stato === 'soldout' ? '<span class="badge">Sold out</span>' : '';

function actions(c, { upcoming }) {
  return [
    c.biglietti && `<a class="btn btn--solid" href="${esc(c.biglietti)}" target="_blank" rel="noopener">${isTicket(c.biglietti) ? 'Tickets' : 'Event info'}</a>`,
    `<a class="btn" href="${mapsUrl(c)}" target="_blank" rel="noopener">Map</a>`,
    upcoming && `<button class="btn" type="button" data-ics="${esc(c.id)}">Add to calendar</button>`
  ].filter(Boolean).join('');
}

function meta(c) {
  return [c.ora && `Doors ${esc(c.ora)}`, c.prezzo && esc(c.prezzo), c.indirizzo && esc(c.indirizzo)].filter(Boolean).join(' · ');
}

/** Upcoming show: big card with the poster, the date set large, and the buttons. */
export function featureHTML(c, { photoBase = '' } = {}) {
  const p = dateParts(c.data);
  return `
  <article class="gig-card${c.stato === 'annullato' ? ' is-cancelled' : ''}">
    <div class="gig-card__poster">${c.foto
      ? `<img src="${esc(c.foto.startsWith('data:') ? c.foto : photoBase + c.foto)}" alt="Poster: Lampa Sexta Feira at ${esc(c.luogo)}, ${esc(c.citta)}" loading="lazy">`
      : `<span class="gig-card__noposter" aria-hidden="true">${p.dd}.${p.mm}</span>`}</div>
    <div class="gig-card__body">
      <p class="gig-card__date"><time datetime="${c.data}${c.ora ? 'T' + esc(c.ora) : ''}"><span class="gig-card__num">${p.num}</span><span class="gig-card__month">${p.monthLong} ${p.year}</span><span class="gig-card__day">${weekday(p)}</span></time></p>
      <h3 class="gig-card__venue">${esc(c.luogo)}${statusBadge(c)}</h3>
      <p class="gig-card__city">${esc(c.citta)}</p>
      ${title(c) ? `<p class="gig-card__title">${esc(title(c))}</p>` : ''}
      ${meta(c) ? `<p class="gig-card__meta">${meta(c)}</p>` : ''}
      ${c.descrizione ? `<p class="gig-card__desc">${esc(c.descrizione).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="gig-card__actions">${actions(c, { upcoming: true })}</div>
    </div>
  </article>`;
}

/** "Tonight", "Tomorrow", "In 9 days": how far away a show is. */
export function countdown(iso) {
  const days = Math.round((parseDate(iso) - parseDate(todayISO())) / 864e5);
  if (days <= 0) return 'Tonight';
  if (days === 1) return 'Tomorrow';
  if (days < 21) return `In ${days} days`;
  if (days < 60) return `In ${Math.round(days / 7)} weeks`;
  return `In ${Math.round(days / 30)} months`;
}

/** The next show, as the hero of the Live section: the date glows over a warm halo. */
export function nextHTML(c, { photoBase = '' } = {}) {
  const p = dateParts(c.data);
  const src = c.foto ? esc(c.foto.startsWith('data:') ? c.foto : photoBase + c.foto) : '';
  return `
  <article class="next${c.stato === 'annullato' ? ' is-cancelled' : ''}">
    ${src ? `<div class="next__bg" aria-hidden="true"><img src="${src}" alt=""></div>` : ''}
    <div class="next__glow" aria-hidden="true"></div>
    <div class="next__inner">
      <div class="next__when">
        <p class="next__label"><span class="next__pulse" aria-hidden="true"></span>Next show · ${countdown(c.data)}</p>
        <p class="next__date"><time datetime="${c.data}${c.ora ? 'T' + esc(c.ora) : ''}"><span class="next__day">${p.num}</span><span class="next__month">${p.month}</span></time></p>
        <p class="next__weekday">${weekday(p)} ${p.year}${c.ora ? ` · Doors ${esc(c.ora)}` : ''}</p>
      </div>
      <div class="next__info">
        <h3 class="next__venue">${esc(c.luogo)}${statusBadge(c)}</h3>
        <p class="next__city">${esc(c.citta)}</p>
        ${title(c) ? `<p class="next__title">${esc(title(c))}</p>` : ''}
        ${[c.prezzo && esc(c.prezzo), c.indirizzo && esc(c.indirizzo)].filter(Boolean).length ? `<p class="next__meta">${[c.prezzo && esc(c.prezzo), c.indirizzo && esc(c.indirizzo)].filter(Boolean).join(' · ')}</p>` : ''}
        ${c.descrizione ? `<p class="next__desc">${esc(c.descrizione).replace(/\n/g, '<br>')}</p>` : ''}
        <div class="next__actions">${actions(c, { upcoming: true })}</div>
      </div>
      ${src ? `<img class="next__poster" src="${src}" alt="Poster: Lampa Sexta Feira at ${esc(c.luogo)}, ${esc(c.citta)}">` : ''}
    </div>
  </article>`;
}

/** Past show: a poster on the ribbon. Every frame has the same shape; the poster sits whole
 *  inside it, over a blurred copy of itself, so nothing is cropped and nothing leaves a gap. */
export function tileHTML(c) {
  const p = dateParts(c.data);
  return `
  <button class="tile" type="button" data-gig="${esc(c.id)}" data-year="${p.year}" aria-haspopup="dialog" aria-label="${esc(c.luogo)}, ${esc(c.citta)}, ${p.num} ${p.month} ${p.year}">
    <span class="tile__frame">${c.foto
      ? `<img class="tile__bg" src="${esc(c.foto)}" alt="" loading="lazy" aria-hidden="true"><img class="tile__img" src="${esc(c.foto)}" alt="" loading="lazy">`
      : `<span class="tile__big" aria-hidden="true">${p.dd}.${p.mm}<small>${p.year}</small></span>`}</span>
    <span class="tile__cap">
      <span class="tile__date">${p.num} ${p.month} ${p.year}</span>
      <span class="tile__venue">${esc(c.luogo)}</span>
      <span class="tile__city">${esc(c.citta)}</span>
    </span>
  </button>`;
}

/** Detail of a show, shown in the dialog. */
export function detailHTML(c) {
  const upcoming = c.data >= todayISO();
  return `
    ${c.foto ? `<img class="gig__poster" src="${esc(c.foto)}" alt="Poster: Lampa Sexta Feira at ${esc(c.luogo)}, ${esc(c.citta)}">` : ''}
    <div class="gig__body">
      <p class="gig__date"><time datetime="${c.data}">${longDate(c.data)}</time></p>
      <h3 class="gig__venue" id="gig-title">${esc(c.luogo)}${statusBadge(c)}</h3>
      <p class="gig__city">${esc(c.citta)}</p>
      ${title(c) ? `<p class="gig__title">${esc(title(c))}</p>` : ''}
      ${meta(c) ? `<p class="gig__meta">${meta(c)}</p>` : ''}
      ${c.descrizione ? `<p class="gig__desc">${esc(c.descrizione).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="gig__actions">${actions(c, { upcoming })}</div>
    </div>`;
}

/** .ics file to add a show to a calendar. */
export function icsFor(c) {
  const d = c.data.replace(/-/g, '');
  let start, end;
  if (c.ora && /^\d{1,2}:\d{2}$/.test(c.ora)) {
    const [h, m] = c.ora.split(':').map(Number);
    const mm = String(m).padStart(2, '0');
    start = `DTSTART;TZID=Europe/Zurich:${d}T${String(h).padStart(2, '0')}${mm}00`;
    end = `DTEND;TZID=Europe/Zurich:${d}T${String(Math.min(h + 2, 23)).padStart(2, '0')}${mm}00`;
  } else {
    start = `DTSTART;VALUE=DATE:${d}`;
    end = `DTEND;VALUE=DATE:${d}`;
  }
  const clean = s => (s || '').replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lampa Sexta Feira//EN', 'BEGIN:VEVENT',
    `UID:${c.id}@lampasextafeira.com`, start, end,
    `SUMMARY:${clean('Lampa Sexta Feira live' + (title(c) ? ' – ' + title(c) : ''))}`,
    `LOCATION:${clean([c.luogo, c.indirizzo, c.citta].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${clean(c.descrizione)}`,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
}

/** schema.org MusicEvent for every show (search engines and AI assistants). */
export function eventsLd(list) {
  return list.map(c => {
    const ev = {
      '@type': 'MusicEvent',
      name: `Lampa Sexta Feira live at ${c.luogo}${title(c) ? ` – ${title(c)}` : ''}`,
      startDate: c.ora ? `${c.data}T${c.ora}` : c.data,
      eventStatus: c.stato === 'annullato' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: { '@type': 'Place', name: c.luogo, address: { '@type': 'PostalAddress', addressLocality: c.citta } },
      performer: { '@id': SITE + '#band' },
      organizer: { '@id': SITE + '#band' }
    };
    if (c.indirizzo) ev.location.address.streetAddress = c.indirizzo;
    if (c.foto) ev.image = [SITE + c.foto];
    if (c.descrizione) ev.description = c.descrizione;
    if (c.biglietti) ev.offers = { '@type': 'Offer', url: c.biglietti, availability: c.stato === 'soldout' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock' };
    return ev;
  });
}
