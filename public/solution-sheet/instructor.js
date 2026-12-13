/*
 * Instructor view of a mock solution sheet (sheet.html and fbs-sheet.html). Injected before </body> by
 * /mocks/[slug]/solutions for staff only; reads SOLN_DATA.staff. It runs before the sheet's
 * DOMContentLoaded init and replaces or wraps the sheet's global functions.
 */
(() => {
  const data = window.SOLN_DATA;
  const staff = data && data.staff;
  if (!staff) return;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const $ = id => document.getElementById(id);
  const pc = (x, n) => Math.round((x / n) * 100);
  const isWritten = q => q.format === 'written';
  // "No data" is absent or n = 0.
  const statOf = q => { const s = (isWritten(q) ? staff.written : staff.q)[q.id]; return s && s.n ? s : null; };
  const rate = q => { const s = statOf(q); return s ? (isWritten(q) ? (s.full + s.half / 2) / s.n : s.right / s.n) : null; };
  const essayOf = q => staff.essays.find(e => e.ids.includes(q.id));
  const students = n => `${Number(n)} student${n === 1 ? '' : 's'}`;
  let missedFirst = false;
  let fresh = false; // set while navigating to a question, so its worked steps start fully open

  // One source of truth for every percentage the sheet itself prints.
  for (const q of data.questions) {
    if (isWritten(q)) continue;
    const s = statOf(q);
    if (!s) { delete data.cohort.q[q.id]; continue; }
    data.cohort.q[q.id] = {
      right: s.right / s.n, wrong: s.wrong / s.n, skipped: s.skipped / s.n, n: s.n,
      picked: Object.fromEntries(Object.entries(s.picked).map(([k, v]) => [k, v / s.n])),
    };
  }

  function sections() {
    const iba = [['L', 'Language'], ['M', 'Mathematics'], ['A', 'Analytical']];
    const list = typeof Idx !== 'undefined' // FBS builds its section index from the data
      ? Idx.sections.map(s => [s.id, secTitle(s)])
      : iba;
    return list.map(([id, title]) => ({ id, title, qs: data.questions.filter(q => q.section === id) })).filter(s => s.qs.length);
  }
  // Hardest first; questions without data keep their place at the end.
  const ordered = qs => missedFirst ? [...qs].sort((a, b) => (rate(a) ?? 2) - (rate(b) ?? 2)) : qs;

  /* ---------- grid (desktop rail and mobile sheet) ---------- */
  function chipInfo(q) {
    const s = statOf(q);
    if (!s) return null;
    const parts = isWritten(q)
      ? [[s.full, 'full', 'success'], [s.half, 'half', 'warning'], [s.zero, 'zero', 'danger']]
      : [[s.right, 'right', 'success'], [s.wrong, 'wrong', 'danger'], [s.skipped, 'skipped', 'ink-faint']];
    return { parts, text: `${parts.map(p => `${p[0]} ${p[1]}`).join(', ')} (${students(s.n)})` };
  }

  function chipText(q, info) {
    if (info) return info.text;
    const e = essayOf(q);
    return e && e.marked ? `essay average ${e.avg} of ${e.max}, marked ${e.marked} of ${e.submitted}` : 'no data yet';
  }

  function chip(q, shown, withId) {
    const info = chipInfo(q);
    const b = document.createElement('button');
    b.className = `map-chip iv-chip${q.id === AppState.currentQId ? ' active' : ''}${shown.has(q.id) ? '' : ' dimmed'}`;
    if (withId) b.id = `map-chip-${q.id}`;
    b.title = `${q.id}: ${chipText(q, info)}`;
    b.setAttribute('aria-label', `Question ${b.title}`);
    b.innerHTML = `<span>${esc(q.number)}</span>${info
      ? `<span class="iv-bar" aria-hidden="true">${info.parts.map(([v, , c]) => `<i style="flex-grow:${Number(v)};background:var(--color-exam-${c})"></i>`).join('')}</span>`
      : ''}`;
    b.onclick = () => { navigateToQuestion(q.id); closeBottomSheet(); };
    return b;
  }

  function buildGrid(box, withId) {
    const shown = new Set(getFilteredQuestions().map(q => q.id));
    box.innerHTML = '';
    for (const s of sections()) {
      const wrap = document.createElement('div');
      wrap.className = 'map-section';
      wrap.innerHTML = `<div class="map-sec-title"><span>${esc(s.title)} <span class="map-sec-range">(${esc(s.qs[0].id)}–${esc(s.qs.at(-1).id)})</span></span></div><div class="map-grid"></div>`;
      for (const q of ordered(s.qs)) wrap.lastChild.appendChild(chip(q, shown, withId));
      box.appendChild(wrap);
    }
    // The IBA sheet has no written questions, so its essays live in the overview.
    if (staff.hasWritten && !data.questions.some(isWritten)) {
      const b = document.createElement('button');
      b.className = 'btn-pill';
      b.textContent = 'Written part: essay marks';
      b.onclick = () => {
        closeBottomSheet();
        setSummaryExpanded(true, false);
        $('ivWritten').scrollIntoView({ block: 'start' });
      };
      box.appendChild(b);
    }
  }

  window.renderRailMap = () => {
    let box = $('railBody');
    if (!box) {
      box = document.createElement('div');
      box.id = 'railBody';
      document.querySelector('.map-rail').appendChild(box);
    }
    buildGrid(box, true);
    const at = `${data.questions.findIndex(q => q.id === AppState.currentQId) + 1}/${data.questions.length}`;
    $('railProgress').textContent = at;
    $('mobileQIndicator').textContent = `(${at})`;
  };
  window.openBottomSheet = () => {
    buildGrid($('mobileSheetContent'), false);
    $('mapBottomSheet').classList.add('open');
    $('sheetBackdrop').classList.add('open');
  };

  // Prev / next follow the grid order.
  const filtered = window.getFilteredQuestions;
  window.getFilteredQuestions = () => {
    const list = filtered();
    if (!missedFirst) return list;
    const keep = new Set(list);
    return sections().flatMap(s => ordered(s.qs)).filter(q => keep.has(q));
  };

  /* ---------- question page ---------- */
  const people = (label, rows) => rows.length
    ? `<div class="iv-group"><strong>${label} (${rows.length})</strong><ul>${rows.map(r => `<li>${r}</li>`).join('')}</ul></div>` : '';
  const whoList = (summary, groups) => groups
    ? `<details class="iv-who"><summary>${summary}</summary>${groups}</details>` : '';
  const count = (v, word, colour) => `<strong style="color:var(--color-exam-${colour})">${Number(v)} ${word}</strong>`;

  function essayStats(e) {
    const marked = `<div class="iv-muted">Marked ${Number(e.marked)} of ${Number(e.submitted)}</div>`;
    if (!e.marked) return `<div>Not marked yet</div>${marked}`;
    // Five equal bands of the maximum; the top mark falls in the last one.
    const bands = [0, 0, 0, 0, 0];
    for (const m of e.marks) bands[Math.max(0, Math.min(4, Math.floor((m / e.max) * 5)))]++;
    const edge = i => Math.round((e.max * i) / 5 * 10) / 10;
    const tallest = Math.max(...bands);
    return `<div class="iv-figures"><span>Average <strong>${Number(e.avg)} / ${Number(e.max)}</strong></span><span>Highest <strong>${Number(e.high)}</strong></span><span>Lowest <strong>${Number(e.low)}</strong></span></div>
      <div class="iv-spread" role="img" aria-label="Mark spread: ${bands.map((n, i) => `${n} between ${edge(i)} and ${edge(i + 1)}`).join(', ')}">
        ${bands.map((n, i) => `<div><b>${n}</b><i style="height:${(n / tallest) * 3}rem"></i><span>${edge(i)}–${edge(i + 1)}</span></div>`).join('')}
      </div>${marked}`;
  }

  function mcqPanel(q) {
    const s = statOf(q);
    if (!s) return '<span>No student answers for this question yet.</span>';
    return `<div class="cohort-bar-split"><span>Class (${students(s.n)}):</span>
        ${count(s.right, 'right', 'success')} · ${count(s.wrong, 'wrong', 'danger')} · ${count(s.skipped, 'skipped', 'ink-faint')}</div>
      ${whoList(`Who got it wrong (${Number(s.wrong)}) or skipped (${Number(s.skipped)})`,
        people('Wrong', s.names.wrong.map(x => `${esc(x.name)} <span class="iv-muted">picked ${esc(x.picked)}</span>`))
        + people('Skipped', s.names.skipped.map(esc)))}`;
  }

  function writtenPanel(q) {
    const essay = essayOf(q);
    if (essay) return essayStats(essay);
    // With several essay parts the sheet cannot tell which part a topic belongs to.
    if (q.kind === 'essay' && staff.essays.some(e => !e.ids.length)) return '<span>Essay marks are in the overview at the top of the page.</span>';
    const s = statOf(q);
    if (!s) return '<span>Not marked yet</span>';
    return `<div class="cohort-bar-split"><span>Class (${Number(s.n)} marked):</span>
        ${count(s.full, 'full', 'success')} · ${count(s.half, 'half', 'warning')} · ${count(s.zero, 'zero', 'danger')}</div>
      ${whoList(`Who got half (${Number(s.half)}) or zero (${Number(s.zero)})`,
        people('Half', s.names.half.map(esc)) + people('Zero', s.names.zero.map(esc)))}`;
  }

  const card = window.renderQuestionCard;
  window.renderQuestionCard = q => {
    if (fresh) AppState.currentStep = 99; // every step of the working, not just the first
    card(q);
    const box = $('questionCard');
    box.querySelector('.cohort-summary-bar')?.remove();
    box.querySelector('.stem-container').insertAdjacentHTML('beforebegin',
      `<div class="cohort-summary-bar iv-panel">${isWritten(q) ? writtenPanel(q) : mcqPanel(q)}</div>`);
    if (isWritten(q)) return;
    const s = statOf(q);
    if (!s) { box.querySelector('.difficulty-tag')?.remove(); return; }
    box.querySelectorAll('.option-row').forEach((row, i) => {
      const key = q.options[i].key;
      const n = s.picked[key] ?? 0;
      let share = row.querySelector('.opt-cohort-pct');
      if (!share) {
        share = document.createElement('span');
        share.className = 'opt-cohort-pct tnum';
        row.querySelector('.option-badges').appendChild(share);
      }
      share.textContent = `${n} · ${pc(n, s.n)}%`;
      if (key === s.topWrong) {
        row.classList.add('iv-top-wrong');
        share.insertAdjacentHTML('beforebegin', '<span class="opt-tag iv-wrong-tag">Most common wrong</span>');
      }
    });
  };

  const navigate = window.navigateToQuestion;
  window.navigateToQuestion = (...args) => {
    fresh = true;
    try { navigate(...args); } finally { fresh = false; }
  };
  window.toggleReviewed = () => {};
  const method = window.setMathMethod;
  window.setMathMethod = i => { method(i); toggleAllSteps(99); };

  /* ---------- class summary ---------- */
  window.renderSummaryHeader = () => {
    // Rankings skip questions that only a handful sat (FBS electives: one student's blank is not "hardest").
    const floor = Math.min(5, staff.students);
    const mcqs = data.questions.filter(q => !isWritten(q) && statOf(q)?.n >= floor);
    const hardest = [...mcqs].sort((a, b) => rate(a) - rate(b)).slice(0, 5);
    const weakest = sections()
      .map(s => ({ title: s.title, rates: s.qs.filter(q => mcqs.includes(q)).map(rate) }))
      .filter(s => s.rates.length)
      .map(s => ({ title: s.title, avg: s.rates.reduce((a, b) => a + b, 0) / s.rates.length }))
      .sort((a, b) => a.avg - b.avg)[0];
    const avg = staff.avgScore === null ? '–' : `${Number(staff.avgScore)} / ${esc(staff.maxScore)}`;
    const badge = (label, value) => `<div class="score-badge"><span class="score-label">${label}</span><span class="score-value tnum">${value}</span></div>`;
    $('summaryHeader').innerHTML = `
      <div class="summary-collapsed-strip">
        <div class="strip-metrics"><span class="tnum">${students(staff.students)}</span><span class="strip-sep">·</span><span>Avg MCQ <strong class="tnum">${avg}</strong></span></div>
        <button class="btn-pill" data-iv="toggle"><span id="summaryToggleText">Show overview ▾</span></button>
      </div>
      <div class="summary-inner">
        <div class="summary-head">
          <div class="summary-scores">
            ${badge('Students', Number(staff.students))}
            ${badge('Average MCQ', avg)}
            ${weakest ? badge('Weakest section', `${esc(weakest.title)} <small>${Math.round(weakest.avg * 100)}% right</small>`) : ''}
          </div>
          <button class="btn-pill" data-iv="toggle">Hide overview ▴</button>
        </div>
        <div class="summary-breakdown">
          <div class="summary-box">
            <div class="summary-box-title"><span>Hardest questions</span></div>
            <div class="pill-link-group">${hardest.map(q => `<button class="clickable-pill danger" data-iv-q="${esc(q.id)}">${esc(q.id)} (${Number(statOf(q).right)} of ${Number(statOf(q).n)} right)</button>`).join('') || '<span class="iv-muted">No answers yet</span>'}</div>
            ${data.questions.some(q => !isWritten(q) && statOf(q)?.n < floor) ? `<div class="iv-muted">Here and in the weakest section, only questions sat by at least ${floor} students count.</div>` : ''}
          </div>
          ${staff.hasWritten ? `<div class="summary-box" id="ivWritten">
            <div class="summary-box-title"><span>Written part: essays</span></div>
            ${staff.essays.map(e => `<div class="iv-essay">
              <strong>${esc(e.title)} <span class="iv-muted">out of ${Number(e.max)}</span></strong>
              <div class="iv-prompt dollar-lit">${esc(e.prompt)}</div>${essayStats(e)}</div>`).join('') || '<span class="iv-muted">No essays in this mock</span>'}
          </div>` : ''}
        </div>
      </div>`;
  };
  $('summaryHeader').addEventListener('click', e => {
    const q = e.target.closest('[data-iv-q]');
    if (q) navigateToQuestion(q.dataset.ivQ);
    else if (e.target.closest('[data-iv="toggle"]')) toggleSummary();
  });

  /* ---------- controls ---------- */
  const parseUrl = window.parseUrlState;
  window.parseUrlState = () => { parseUrl(); AppState.activeStatusFilters.clear(); }; // ?show= is a student filter

  document.head.insertAdjacentHTML('beforeend', `<style>
    .filters-row:has(.filter-chip), .reviewed-btn { display: none !important; }
    .map-rail > .map-section { display: none; } /* the IBA sheet's static grids */
    .iv-chip { flex-direction: column; display: inline-flex; align-items: center; justify-content: center; }
    .iv-bar { display: flex; width: calc(100% - 8px); height: 4px; border-radius: 2px; overflow: hidden; }
    .iv-bar i { flex-basis: 0; }
    .iv-chip.active .iv-bar { box-shadow: 0 0 0 2px #fff; }
    .iv-panel { flex-direction: column; align-items: stretch; }
    .iv-who summary { cursor: pointer; min-height: 32px; display: flex; align-items: center; color: var(--color-exam-gold); }
    .iv-who summary::before { content: '▸'; margin-right: 0.4rem; }
    .iv-who[open] summary::before { content: '▾'; }
    .iv-group { margin-top: 0.4rem; }
    .iv-group ul { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 2px 1rem; margin-top: 0.2rem; overflow-wrap: anywhere; }
    .iv-muted { color: var(--color-exam-ink-muted); font-weight: 400; font-size: 0.85em; }
    .option-row.iv-top-wrong { border: 1px solid var(--color-exam-danger) !important; background: var(--color-exam-danger-soft); }
    .option-main { flex-wrap: wrap; } /* two badges do not fit beside the text on a phone */
    .option-badges { flex-wrap: wrap; margin-left: auto; }
    .iv-wrong-tag { background: var(--color-exam-danger-soft); color: var(--color-exam-danger); }
    .iv-figures { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; }
    .iv-spread { display: flex; align-items: flex-end; gap: 4px; max-width: 320px; margin: 0.4rem 0; }
    .iv-spread div { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; font-size: 0.7rem; color: var(--color-exam-ink-muted); }
    .iv-spread i { display: block; width: 100%; min-height: 2px; background: var(--color-exam-gold); border-radius: 2px 2px 0 0; }
    .header-actions a.btn-pill { display: inline-flex; align-items: center; white-space: nowrap; }
    @media (max-width: 520px) { .brand-group { display: none !important; } .header-actions { margin-left: auto; } } /* the two staff links need the room */
    #ivWritten { scroll-margin-top: 5rem; } /* clear the sticky header */
    .iv-essay { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.875rem; margin-bottom: 0.9rem; }
    .iv-prompt { white-space: pre-wrap; overflow-wrap: anywhere; }
  </style>`);

  // Without a #question in the address, stay on the overview: the sheet's init scrolls to the first question
  // and (100ms later) to its passage blank, so scrolling is off until just after that.
  if (!location.hash) {
    const scroll = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = () => {};
    window.addEventListener('DOMContentLoaded', () => setTimeout(() => { Element.prototype.scrollIntoView = scroll; }, 300));
  }

  // Runs after the sheet's own init (registered earlier).
  window.addEventListener('DOMContentLoaded', () => {
    for (const tab of document.querySelectorAll('.sec-tab-btn')) {
      const sec = tab.dataset.sec;
      tab.querySelector('.tnum').textContent = `(${data.questions.filter(q => sec === 'all' || q.section === sec).length})`;
    }
    const sort = $('filterSortSelect');
    sort.style.display = sort.previousElementSibling.style.display = 'none';
    for (const kbd of document.querySelectorAll('#shortcutsDialog kbd')) {
      if (kbd.textContent.trim() === 'm') kbd.style.display = kbd.nextElementSibling.style.display = 'none';
    }
    document.querySelector('#moreFilters .filters-row').appendChild($('btnResetFilters')); // its own row is hidden
    const toggle = document.createElement('button');
    toggle.className = 'btn-pill';
    toggle.id = 'ivMissedFirst';
    toggle.style.alignSelf = 'flex-start';
    toggle.textContent = 'Most missed first';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.onclick = () => {
      missedFirst = !missedFirst;
      toggle.classList.toggle('btn-primary', missedFirst);
      toggle.setAttribute('aria-pressed', String(missedFirst));
      renderRailMap();
      if (missedFirst && $('mapBottomSheet').classList.contains('open')) openBottomSheet();
    };
    $('moreFilters').before(toggle);
    if (!location.hash) {
      setSummaryExpanded(true, false);
    }
  });
})();
