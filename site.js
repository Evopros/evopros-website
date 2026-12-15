(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.evoTrack = (name, params = {}, metaName) => {
    try { if (window.gtag) gtag('event', name, params); } catch (e) {}
    try { if (window.fbq && metaName) fbq('track', metaName, params); } catch (e) {}
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    const where = a.closest('header') ? 'header' : a.closest('.mbar') ? 'phone_bar' : a.closest('.card') ? 'form_card' : 'page';
    if (a.href.startsWith('tel:')) evoTrack('click_to_call', {location: where}, 'Contact');
    else if (a.href.startsWith('sms:')) evoTrack('click_to_text', {location: where}, 'Contact');
    else if (a.href.endsWith('.pdf')) evoTrack('portfolio_open', {location: where});
    else if (a.matches('.job, .nextjob')) evoTrack('job_open', {job: a.getAttribute('href')});
  });
  document.querySelectorAll('[data-cmp]').forEach(box => {
    const range = box.querySelector('input');
    const set = p => { p = Math.min(100, Math.max(0, p)); box.style.setProperty('--p', p + '%'); range.value = p; };
    let drag = false;
    const at = e => { const r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    box.addEventListener('pointerdown', e => { drag = true; box.setPointerCapture(e.pointerId); at(e); });
    box.addEventListener('pointermove', e => { if (drag) at(e); });
    const stop = () => { drag = false; };
    box.addEventListener('pointerup', stop); box.addEventListener('pointercancel', stop);
    range.addEventListener('input', () => set(+range.value));
  });
  const dlg = document.getElementById('big');
  if (dlg) {
    const shots = [...document.querySelectorAll('.shots button')], img = dlg.querySelector('img'), n = dlg.querySelector('.lc'); let i = 0;
    const show = k => { i = (k + shots.length) % shots.length; const t = shots[i].querySelector('img'); img.src = shots[i].dataset.full; img.alt = t.alt; n.textContent = (i + 1) + ' of ' + shots.length; };
    shots.forEach((b, k) => b.addEventListener('click', () => { show(k); dlg.showModal(); }));
    dlg.querySelector('.lx').addEventListener('click', () => dlg.close());
    dlg.querySelector('.lp').addEventListener('click', () => show(i - 1)); dlg.querySelector('.ln').addEventListener('click', () => show(i + 1));
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    dlg.addEventListener('click', e => { if (e.target.tagName === 'FIGURE') dlg.close(); });
    let x0 = null; dlg.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true});
    dlg.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1)); x0 = null; });
  }
  // job video: load only when it is near the screen, play muted, pause when off screen
  document.querySelectorAll('video[data-src]').forEach(v => {
    if (still) { v.controls = true; }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!v.src) { if (v.dataset.poster) v.poster = v.dataset.poster; v.src = v.dataset.src; } if (!still) v.play().catch(() => { v.controls = true; }); }
      else if (v.src) v.pause();
    }, {rootMargin: '200px 0px'}).observe(v);
  });
  const top = document.querySelector('.top');
  if (top) { const st = () => top.classList.toggle('stuck', scrollY > 8); addEventListener('scroll', st, {passive: true}); st(); }
  const bar = document.getElementById('mbar'), first = document.querySelector('[data-first]');
  if (bar && first) new IntersectionObserver(([e]) => bar.classList.toggle('show', !e.isIntersecting), {threshold: .1}).observe(first);
})();
