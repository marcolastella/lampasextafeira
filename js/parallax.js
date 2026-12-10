// "Dub delay" parallax: every layer arrives with its own delay, like the repeats of an echo.
//
// data-parallax="0.2"   moves the element by 20% of its parent's distance from the middle of the screen
// data-parallax-x="0.1" same idea sideways, for photos sliding past in the horizontal gallery
// data-max="110"        caps the movement, in pixels
// data-fade             fades the hero content out as you scroll away
// data-hscroll          pins a section and turns vertical scrolling into a sideways ride
// data-track="1"|"-1"   a row inside it: 1 slides left, -1 slides right (they can run in opposite directions)
//
// Dispatch `parallax:refresh` on window after adding elements (main.js does it after drawing the shows).

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let layers = [], layersX = [], fades = [], rides = [];
let ticking = false;

function scan() {
  layers = [...document.querySelectorAll('[data-parallax]')];
  layersX = [...document.querySelectorAll('[data-parallax-x]')];
  fades = [...document.querySelectorAll('[data-fade]')];
  rides = [...document.querySelectorAll('[data-hscroll]')].map(section => ({
    section, tracks: [...section.querySelectorAll('[data-track]')].map(el => ({ el, dir: Number(el.dataset.track) || 1, distance: 0 })), distance: 0
  }));
}

const clampMax = (v, el, scale) => {
  const max = parseFloat(el.dataset.max);
  return max ? Math.max(-max * scale, Math.min(max * scale, v)) : v;
};

function sizeRides() {
  for (const r of rides) {
    if (reduce.matches) { r.section.style.height = ''; r.section.classList.add('is-native'); continue; }
    r.section.classList.remove('is-native');
    r.tracks.forEach(t => { t.distance = Math.max(0, t.el.scrollWidth - innerWidth); });
    r.distance = Math.max(0, ...r.tracks.map(t => t.distance));
    r.section.style.height = `${innerHeight + r.distance}px`;
  }
}

function update() {
  ticking = false;
  const vh = innerHeight, vw = innerWidth;
  const scale = vw < 720 ? 0.6 : 1; // gentler on phones

  for (const r of rides) {
    if (reduce.matches) continue;
    const box = r.section.getBoundingClientRect();
    const span = box.height - vh;
    const p = span > 0 ? Math.min(1, Math.max(0, -box.top / span)) : 0;
    for (const t of r.tracks) {
      const x = t.dir > 0 ? -p * t.distance : -(1 - p) * t.distance;
      t.el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    }
  }
  for (const el of layers) {
    const box = el.parentElement.getBoundingClientRect();
    if (box.bottom < -vh * 0.5 || box.top > vh * 1.5) continue; // off screen: skip
    const y = clampMax(-(box.top + box.height / 2 - vh / 2) * parseFloat(el.dataset.parallax) * scale, el, scale);
    el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  }
  for (const el of layersX) {
    const box = el.parentElement.getBoundingClientRect();
    if (box.right < -vw * 0.5 || box.left > vw * 1.5 || box.bottom < 0 || box.top > vh) continue;
    const x = -(box.left + box.width / 2 - vw / 2) * parseFloat(el.dataset.parallaxX);
    el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(1.15)`;
  }
  for (const el of fades) {
    const p = Math.min(1, Math.max(0, scrollY / (vh * 0.7)));
    el.style.opacity = (1 - p).toFixed(3);
    el.style.transform = `translate3d(0, ${(-p * 70).toFixed(1)}px, 0)`;
  }
}

const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
const onResize = () => { sizeRides(); onScroll(); };

function start() {
  scan();
  if (reduce.matches) {
    [...layers, ...layersX, ...fades].forEach(el => { el.style.transform = ''; el.style.opacity = ''; });
    rides.forEach(r => r.tracks.forEach(t => { t.el.style.transform = ''; }));
    sizeRides();
    removeEventListener('scroll', onScroll);
    removeEventListener('resize', onResize);
    return;
  }
  sizeRides();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onResize, { passive: true });
  update();
}

addEventListener('parallax:refresh', () => { if (reduce.matches) return; scan(); sizeRides(); update(); });
addEventListener('load', () => { if (!reduce.matches) { sizeRides(); update(); } }); // images now have their real widths
reduce.addEventListener?.('change', start);
start();
