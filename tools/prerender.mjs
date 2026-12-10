// Writes a static copy of the shows into index.html, for search engines and AI assistants
// that do not run JavaScript: the poster wall and the schema.org events.
// The live page then redraws everything from data/concerti.json, so this is only a fallback.
// Usage: node tools/prerender.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { splitConcerti, tileHTML, eventsLd } from '../js/concerti.js';

const list = JSON.parse(readFileSync(new URL('../data/concerti.json', import.meta.url)));
const { past } = splitConcerti(list);
const SPEEDS = [0, -0.08, -0.03, -0.12];
const cols = [[], [], [], []];
past.forEach((c, i) => cols[i % 4].push(tileHTML(c)));
const wall = cols.map((col, i) => `<div class="wall__col" data-parallax="${SPEEDS[i]}" data-max="120">${col.join('')}</div>`).join('');

const sorted = [...list].sort((a, b) => a.data.localeCompare(b.data));
const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': eventsLd(sorted) });

const file = new URL('../index.html', import.meta.url);
let page = readFileSync(file, 'utf8');
const WALL = /<div class="wall" id="wall">[\s\S]*?<\/div>\s*<\/div>\s*\n(\s*<dialog)/;
const EVENTS = /<script type="application\/ld\+json" id="events-ld">[\s\S]*?<\/script>/;
if (!WALL.test(page) || !EVENTS.test(page)) throw new Error('Placeholders not found in index.html');
page = page.replace(WALL, `<div class="wall" id="wall">${wall}</div>\n      </div>\n\n$1`);
page = page.replace(EVENTS, `<script type="application/ld+json" id="events-ld">${ld}</script>`);
writeFileSync(file, page);
console.log(`Static fallback: ${past.length} past shows, ${list.length} events`);
