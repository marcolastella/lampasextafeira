// Writes a static copy of the shows into index.html, for search engines and AI assistants
// that do not run JavaScript: the poster ribbon and the schema.org events.
// The live page then redraws everything from data/concerti.json, so this is only a fallback.
// Usage: node tools/prerender.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { splitConcerti, tileHTML, eventsLd } from '../js/concerti.js';

const list = JSON.parse(readFileSync(new URL('../data/concerti.json', import.meta.url)));
const { past } = splitConcerti(list);
const rows = [[], []];
past.forEach((c, i) => rows[i % 2].push(tileHTML(c)));
const ribbon = rows.map((r, i) => `<div class="ribbon__row" data-track="${i ? -1 : 1}">${r.join('')}</div>`).join('');

const sorted = [...list].sort((a, b) => a.data.localeCompare(b.data));
const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': eventsLd(sorted) });

const file = new URL('../index.html', import.meta.url);
let page = readFileSync(file, 'utf8');
const RIBBON = /(<div class="ribbon__rows" id="ribbon-rows">)[\s\S]*?(<\/div>\n\s*<\/div>\n\s*<\/div>\n\n\s*<dialog)/;
const EVENTS = /<script type="application\/ld\+json" id="events-ld">[\s\S]*?<\/script>/;
if (!RIBBON.test(page) || !EVENTS.test(page)) throw new Error('Placeholders not found in index.html');
page = page.replace(RIBBON, `$1${ribbon}$2`);
page = page.replace(EVENTS, `<script type="application/ld+json" id="events-ld">${ld}</script>`);
writeFileSync(file, page);
console.log(`Static fallback: ${past.length} past shows on the ribbon, ${list.length} events`);
