// Moving backgrounds from the band's YouTube videos.
// <div class="bgvideo" data-yt="VIDEO_ID" data-start="30"></div> inside a positioned box.
// The video is loaded only when its section comes near the screen, plays muted and looped,
// pauses when it leaves the screen, and fades in over the photo that sits underneath.
// Skipped when the visitor asks for reduced motion or for data saving: the photo stays.

const boxes = [...document.querySelectorAll('.bgvideo[data-yt]')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = navigator.connection?.saveData;

function send(iframe, func) {
  iframe?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: '' }), '*');
}

function load(box) {
  const id = box.dataset.yt;
  const params = new URLSearchParams({
    autoplay: 1, mute: 1, controls: 0, loop: 1, playlist: id, playsinline: 1,
    rel: 0, modestbranding: 1, disablekb: 1, iv_load_policy: 3, fs: 0,
    start: box.dataset.start || 0, enablejsapi: 1, origin: location.origin
  });
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?${params}`;
  iframe.title = 'Background video';
  iframe.tabIndex = -1;
  iframe.setAttribute('aria-hidden', 'true');
  iframe.allow = 'autoplay; encrypted-media';
  iframe.loading = 'lazy';
  // give YouTube a moment to start playing before showing it, so its title card never flashes
  iframe.addEventListener('load', () => setTimeout(() => box.classList.add('is-playing'), 1800));
  box.appendChild(iframe);
  return iframe;
}

if (!reduce && !saveData && boxes.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const { target: box, isIntersecting } of entries) {
      let iframe = box.querySelector('iframe');
      if (isIntersecting) {
        if (!iframe) iframe = load(box);
        else send(iframe, 'playVideo');
      } else if (iframe) {
        send(iframe, 'pauseVideo');
      }
    }
  }, { rootMargin: '40% 0px' });
  boxes.forEach(b => io.observe(b));
}
