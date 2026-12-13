/* Continuous cover choreography. One sharp frame at a time, no pointer tracking. */
(() => {
  'use strict';
  const canvas = document.getElementById('hero');
  const context = canvas.getContext('2d', { alpha: true });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 640px)');
  const cache = new Map(), pending = new Set(), failed = new Map();
  let queue = [], active = 0, drawn = '', elapsed = 0, settledAt = 0;
  let last = null, leg = 0, legTime = 0;
  let frontDwell = 0;
  const FRONT_FRAME = 450; // Late return to center, with both eyes open.
  let entranceStart = null, entranceMotion = null, entranceWait = null;
  const ENTRANCE_SECONDS = 2.4;
  const entranceEase = t => t <= .8 ? t * t / .8 : 1 - 5 * Math.pow(1 - t, 2);
  // Play the look-around once, then hold the late centered pose.
  const choreography = [
    { from: 45, to: 61, duration: 16 / 30 },
    { from: 61, to: 61, duration: 1.0 },
    { from: 61, to: FRONT_FRAME, duration: (FRONT_FRAME - 61) / 30 },
    { from: FRONT_FRAME, to: FRONT_FRAME, duration: 1.2 }
  ];
  const scroll = { x: 0, v: 0 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // File previews may rewrite each HTML asset to a blob/proxy URL. Use that
  // resolved source rather than constructing a path relative to the iframe.
  const url = n => document.getElementById(`hero-frame-${n}`)?.src
    || `assets/eye-sequence/${String(n).padStart(4, '0')}.webp`;
  // Exact critically damped spring: consistent at 30/60/120 Hz, no overshoot.
  function spring(state, target, frequency, dt) {
    const offset = state.x - target, impulse = state.v + frequency * offset;
    const decay = Math.exp(-frequency * dt);
    state.x = target + (offset + impulse * dt) * decay;
    state.v = (state.v - frequency * impulse * dt) * decay;
    return state.x;
  }
  function pump() {
    while (active < 4 && queue.length) {
      const n = queue.shift(); active++;
      const img = new Image(); img.decoding = 'async'; img.src = url(n);
      img.decode().then(() => {
        cache.set(n, img);
        // Keep the forward pose available as a loading fallback.
        while (cache.size > (settledAt ? 36 : 64)) {
          const oldest = [...cache.keys()].find(frame => frame !== 61 && frame !== FRONT_FRAME);
          cache.delete(oldest);
        }
      }).catch(() => failed.set(n, (failed.get(n) || 0) + 1)).finally(() => {
        pending.delete(n); active--; pump();
      });
    }
  }
  function request(n, urgent = false) {
    if (cache.has(n) || failed.get(n) >= 2) return;
    if (pending.has(n)) {
      // The currently displayed frame takes priority over look-ahead requests.
      const index = queue.indexOf(n);
      if (urgent && index > 0) { queue.splice(index, 1); queue.unshift(n); }
      return;
    }
    pending.add(n); urgent ? queue.unshift(n) : queue.push(n); pump();
  }
  function touch(n) {
    const img = cache.get(n);
    if (img) { cache.delete(n); cache.set(n, img); }
    return img;
  }
  function draw(frame) {
    const n = Math.round(frame);
    request(n, true);
    const img = touch(n);
    if (!img) return false;
    if (drawn !== n) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      drawn = n;
      canvas.dataset.frame = String(n);
    }
    return true;
  }
  function warm(n, a, b, direction = 1) {
    const center = Math.round(n);
    // Read ahead in playback order; decoded frames stay bounded in memory.
    for (let delta = 0; delta <= 20; delta++) {
      const frame = center + delta * direction;
      if (frame >= a && frame <= b) request(frame);
    }
  }

  window.LieuHero = {
    update(now, revealTime) {
      const dt = last === null ? 0 : clamp((now - last) / 1000, 0, .05);
      last = now;
      if (revealTime < 0 || document.hidden) return;
      const scrollTarget = clamp(scrollY / (innerHeight * .9));
      const p = spring(scroll, scrollTarget, 10, dt);
      if (reduced.matches) {
        window.__lieuCoverComplete = true;
        draw(61); canvas.style.transform = 'translateX(-50%)';
        canvas.style.opacity = String(1 - smooth(0, 1, scrollTarget));
        return;
      }
      if (!settledAt) {
        if (entranceStart === null) {
          if (entranceWait === null) entranceWait = now;
          // Buffer the complete descent before exposing it; a bounded fallback
          // still lets the cover open if an asset download fails.
          const buffered = Array.from({length:45}, (_, i) => i + 1).every(n => cache.has(n));
          if (!buffered && now - entranceWait < 750) {
            canvas.style.opacity = '0';
            return;
          }
          entranceStart = now;
          // Compositor-driven translation stays smooth during image decoding
          // and the page's heavier background canvas work.
          if (!mobile.matches && canvas.animate) entranceMotion = canvas.animate(
            Array.from({ length: 41 }, (_, i) => ({
              offset: i / 40,
              transform: `translate3d(-50%, ${-105 * (1 - entranceEase(i / 40))}%, 0)`
            })),
            { duration: ENTRANCE_SECONDS * 1000, easing: 'linear', fill: 'both' }
          );
        }
        // Slower descent with evenly spaced source frames; no late burst of frames.
        // Match source playback to the actual animation clock, even on a slow frame.
        elapsed = (entranceMotion?.currentTime ?? (now - entranceStart)) / 1000;
        const t = clamp(elapsed / ENTRANCE_SECONDS);
        const ease = entranceEase(t);
        // The source is already forward by frame 45; 45–61 is a hold.
        // Spread the turn across the full descent and arrive at frame 45.
        const n = 1 + 44 * t;
        // Loading must never stop the entrance above the viewport. Advance the
        // timeline independently; prefer the side-facing entrance fallback.
        if (!draw(n) && !drawn && !draw(1)) draw(61);
        warm(n, 1, 61);
        if (!entranceMotion) canvas.style.transform = mobile.matches
          ? 'translate3d(-50%, 0px, 0)'
          : `translate3d(-50%, ${(-105 * (1 - ease)).toFixed(3)}%, 0)`;
        canvas.style.opacity = String(smooth(0, .16, t) * (1 - smooth(.5, 1, p)));
        canvas.dataset.pose = 'intro';
        if (t === 1) {
          canvas.style.transform = 'translate3d(-50%, 0px, 0)';
          entranceMotion?.cancel(); entranceMotion = null;
          draw(45); settledAt = now;
        }
        return;
      }
      // Stay anchored after landing. Scroll controls gaze and opacity only.
      canvas.style.transform = 'translate3d(-50%, 0.000px, 0)';
      canvas.style.opacity = String(1 - smooth(.48, 1, p));
      if (p > .999 && scrollTarget === 1) return;
      // Keep the centered endpoint during departure; omit the later downward gaze.
      if (scrollY > 2 || p > .002) {
        draw(FRONT_FRAME);
        canvas.dataset.pose = 'scroll';
        return;
      }
      // One look-around, then hold the actual decoded front frame indefinitely.
      // Auto-scroll departs after the dwell; manual navigation cannot restart it.
      if (leg === 3) {
        canvas.dataset.pose = 'rest';
        if (draw(FRONT_FRAME)) frontDwell += dt;
        else frontDwell = 0;
        if (frontDwell >= .8) window.__lieuCoverComplete = true;
        return;
      }
      legTime += dt;
      while (legTime >= choreography[leg].duration) {
        legTime -= choreography[leg].duration;

        leg = leg === choreography.length - 1 ? 2 : leg + 1;
      }

      const action = choreography[leg];
      const frame = action.from + (action.to - action.from) * clamp(legTime / action.duration);
      draw(frame);
      const direction = Math.sign(action.to - action.from) || 1;
      warm(frame, 1, FRONT_FRAME, direction);
      if (action.from === action.to) {
        const upcoming = choreography[leg === choreography.length - 1 ? 2 : leg + 1];
        warm(upcoming.from, 1, FRONT_FRAME, Math.sign(upcoming.to - upcoming.from) || 1);
      }
      canvas.dataset.pose = action.from === action.to ? 'rest' : 'playback';

    }
  };
  request(1, true); request(61, true); request(FRONT_FRAME, true);
  // Decode the entire entrance during the logo opening, before it moves.
  for (let n = 2; n <= 45; n++) request(n);
})();
