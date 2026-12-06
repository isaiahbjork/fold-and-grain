// Pinned exploded-assembly story: scroll scrubs the parts together and the timer counts 0:00 -> 10:00.
// Reduced motion: the drawing is shown assembled with every step listed, nothing pins.
export async function initAssembly(reduced) {
  const root = document.querySelector('[data-assembly]');
  const parts = [...root.querySelectorAll('.part')].map((el) => ({ el, dx: +el.dataset.dx, dy: +el.dataset.dy, wedge: el.classList.contains('wedge') }));
  const timer = root.querySelector('[data-timer]');
  const steps = [...root.querySelectorAll('[data-steps] li')];
  const set = (p) => {
    const ex = 1 - Math.min(1, p / 0.62);              // sides + shelves come together over the first 62%
    const wedge = 1 - Math.min(1, Math.max(0, (p - 0.62) / 0.28)); // wedges go in after
    for (const q of parts) {
      const k = q.wedge ? wedge : ex;
      q.el.setAttribute('transform', `translate(${(q.dx * k).toFixed(1)} ${(q.dy * k).toFixed(1)})`);
      if (q.wedge) q.el.style.opacity = String(Math.min(1, (1 - wedge) * 3 + (p > 0.6 ? 0.2 : 0)));
    }
    const secs = Math.round(p * 600);
    timer.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    steps.forEach((li) => li.classList.toggle('is-on', p >= +li.dataset.at));
  };
  if (reduced || innerWidth < 860) {
    root.classList.add('is-static');
    set(1);
    if (!reduced) { // mobile: scrub without pinning, still honest about the final state
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); let t0; const tick = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / 2000); set(p); if (p < 1) requestAnimationFrame(tick); }; set(0); requestAnimationFrame(tick); } }, { threshold: 0.6 });
      io.observe(root.querySelector('.iso'));
    }
    return;
  }
  set(0);
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  if (window.__lenis) window.__lenis.on('scroll', ScrollTrigger.update);
  ScrollTrigger.create({ trigger: root.querySelector('[data-assembly-pin]'), start: 'top top', end: '+=180%', pin: true, scrub: true, onUpdate: (s) => set(s.progress) });
}
