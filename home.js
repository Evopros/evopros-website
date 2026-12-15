(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const track = (...a) => window.evoTrack && evoTrack(...a);
  // ---------- area check + booking ----------
  const lead = {postal: '', area: '', covered: false, need: '', when: ''};
  const card = $('card'), cform = $('cform'), areas = $('areas'), pcErr = $('pc-err');
  const steps = [...card.querySelectorAll('.step')], bars = [...card.querySelectorAll('.prog i')];
  const go = n => {
    steps.forEach(s => s.classList.toggle('on', +s.dataset.step === n));
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    if (innerWidth < 760) setTimeout(() => card.scrollIntoView({block: 'nearest', behavior: still ? 'auto' : 'smooth'}), 60);
  };
  // Ottawa plus roughly an hour around it (owner, 2026-10-16)
  const AREAS = {
    K4A:'Orléans', K4B:'Navan and Cumberland', K4C:'Cumberland', K4M:'Manotick', K4P:'Greely', K4R:'Russell', K4K:'Rockland',
    K0A:'the Ottawa area', K0G:'the Kemptville area', K0J:'the Burnstown and Renfrew County area', K0C:'the Winchester area', K0E:'the Prescott area',
    K7C:'Carleton Place', K7S:'Arnprior', K7A:'Smiths Falls', K7H:'Perth', K7V:'Renfrew',
    J9B:'Chelsea', J0X:'the Outaouais', J0V:'the Papineau area'
  };
  const areaOf = fsa => {
    if (/^K[12]/.test(fsa)) return 'Ottawa';
    if (/^J8[L-Z]/.test(fsa) || /^J9[AHJ]/.test(fsa)) return 'Gatineau';
    return AREAS[fsa] || '';
  };
  cform.addEventListener('submit', e => {
    e.preventDefault();
    const raw = $('pc').value.toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z]\d[A-Z](\d[A-Z]\d)?$/.test(raw)) { pcErr.textContent = 'Enter a postal code, like K2M 2B1 or just K2M.'; $('pc').focus(); return; }
    pcErr.textContent = '';
    const fsa = raw.slice(0, 3);
    lead.postal = raw.length > 3 ? raw.slice(0, 3) + ' ' + raw.slice(3) : raw;
    lead.area = areaOf(fsa); lead.covered = !!lead.area;
    $('pc-show').textContent = lead.postal;
    const st = $('status');
    st.classList.toggle('far', !lead.covered);
    $('status-t').innerHTML = lead.covered
      ? `Yes, we cover ${fsa}, ${lead.area}.<span>Free on-site estimate, no obligation.</span>`
      : `You're a bit outside our usual area.<span>We work in Ottawa and up to about an hour around it. Leave your details and we'll tell you if we can help.</span>`;
    track('area_check', {covered: lead.covered ? 'yes' : 'no', area: lead.area || 'outside', postal_prefix: fsa}, 'FindLocation');
    cform.style.display = 'none'; areas.style.display = 'none';
    card.style.display = 'block'; requestAnimationFrame(() => card.classList.add('show'));
    go(1);
  });
  $('change').addEventListener('click', () => {
    card.classList.remove('show'); card.style.display = 'none';
    cform.style.display = ''; areas.style.display = '';
    $('pc').focus(); $('pc').select();
  });
  const pick = (groupId, key, after) => $(groupId).addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    $(groupId).querySelectorAll('.opt').forEach(o => o.setAttribute('aria-pressed', o === b));
    lead[key] = b.innerText.replace(/\s+/g, ' ').trim();
    if (after) after();
  });
  pick('need', 'need', () => setTimeout(() => { track('select_project', {project: lead.need}); $('need-show').textContent = lead.need + ' · ' + lead.postal; go(2); }, 180));
  pick('when', 'when');

  // only evopros.ca sends bookings; previews and localhost show the steps but send nothing
  const LIVE = /(^|\.)evopros\.ca$/.test(location.hostname);
  $('book').addEventListener('click', async () => {
    const nm = $('nm').value.trim(), ph = $('ph').value.replace(/[^\d+]/g, ''), msg = $('msg');
    msg.classList.remove('on');
    if (!lead.when) { msg.textContent = 'Pick a time that suits you.'; msg.classList.add('on'); return; }
    if (!nm) { msg.textContent = 'Add your name.'; msg.classList.add('on'); $('nm').focus(); return; }
    if (ph.replace('+', '').length < 10) { msg.textContent = 'Add a mobile number we can text.'; msg.classList.add('on'); $('ph').focus(); return; }
    const btn = $('book'); btn.disabled = true; btn.firstChild.textContent = 'Booking… ';
    const fd = new FormData();
    fd.append('_subject', `New estimate request: ${lead.need}, ${lead.postal}`);
    fd.append('_template', 'table'); fd.append('_captcha', 'false');
    fd.append('Name', nm); fd.append('Mobile', $('ph').value.trim());
    fd.append('Project', lead.need); fd.append('Best time', lead.when);
    fd.append('Postal code', lead.postal); fd.append('In service area', lead.covered ? 'Yes (' + lead.area + ')' : 'No, outside Ottawa/Gatineau');
    try {
      const r = LIVE ? await fetch('https://formsubmit.co/ajax/info@evopros.ca', {method: 'POST', headers: {'Accept': 'application/json'}, body: fd}) : {ok: true};
      if (!r.ok) throw 0;
      $('done-t').textContent = LIVE ? `${lead.need} estimate, ${lead.when.toLowerCase()}. We'll text ${$('ph').value.trim()} within 24 hours.` : 'This is a preview, so nothing was sent. On evopros.ca this books the estimate.';
      track('generate_lead', {project: lead.need, area: lead.area || 'outside', best_time: lead.when, currency: 'CAD', value: 1}, 'Lead');
      $('change').style.visibility = 'hidden';
      go(3); bars.forEach(b => b.classList.add('on'));
    } catch {
      btn.disabled = false; btn.firstChild.textContent = 'Book my estimate ';
      msg.innerHTML = 'That didn\'t go through. Please call or text <a href="tel:+13435768588">(343) 576-8588</a>.'; msg.classList.add('on');
    }
  });

  
  document.querySelectorAll('a[href="#check"], a[href="/#check"]').forEach(a => a.addEventListener('click', () => setTimeout(() => { if (cform.style.display !== 'none') $('pc').focus({preventScroll: true}); }, 500)));
})();
