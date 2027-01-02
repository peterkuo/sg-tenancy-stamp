'use strict';

const el = id => document.getElementById(id);
const storageKey = 'sg-tenancy-stamp.language';
const stateKey = 'sg-tenancy-stamp.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');
const entryHint = el('entryHint');
const heroCard = document.querySelector('.hero-card');
const timelineCard = document.querySelector('.timeline-card');
const copySummaryBtn = el('copySummary');
const lawReview = el('lawReview');

function todayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultState() {
  return normalizeConfig({
    monthlyRent: 3500,
    leaseMonths: 24,
    depositMonths: 2,
    diploMode: '12plus2',
    repairCap: 200,
    repairSample: 320,
    startDate: todayLocalISO(),
    checks: { ...DEFAULT_CHECKS }
  });
}

function syncRawFromState(cfg) {
  return {
    monthlyRent: String(cfg.monthlyRent),
    leaseMonths: String(cfg.leaseMonths),
    repairSample: String(cfg.repairSample),
    startDate: cfg.startDate
  };
}

let state = loadState();
let rawInputs = syncRawFromState(state);
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultState();
    return normalizeConfig(parsed);
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatSGD(amount) {
  return 'S$' + Math.round(amount).toLocaleString('en-US');
}

function formatShortSGD(amount) {
  return Math.round(amount).toLocaleString('en-US');
}

function errorMessageForField(field, t) {
  switch (field) {
    case 'monthlyRent': return t.invalidRent;
    case 'leaseMonths': return t.invalidMonths;
    case 'repairSample': return t.invalidRepair;
    case 'startDate': return t.invalidDate;
    default: return t.invalidMonths;
  }
}

function updateReviewBanner(reviewNotice, t) {
  if (!lawReview) return;
  const due = Boolean(reviewNotice?.due);
  lawReview.hidden = !due;
  lawReview.textContent = due ? t.reviewDueNotice : '';
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'sg-tenancy-stamp', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function daysBetweenISO(startISO, endISO) {
  const a = Date.parse(startISO + 'T00:00:00Z');
  const b = Date.parse(endISO + 'T00:00:00Z');
  return Math.max(1, Math.round((b - a) / 86400000));
}

function renderTimeline(result, t) {
  const svg = el('timelineSvg');
  if (!svg) return;
  const left = 44;
  const right = 596;
  const trackY = 62;
  const spanDays = daysBetweenISO(result.config.startDate, result.leaseEndDate);
  const xOf = iso => {
    const d = Math.max(0, Math.min(spanDays, daysBetweenISO(result.config.startDate, iso)));
    return iso === result.config.startDate ? left : left + (d / spanDays) * (right - left);
  };

  const nodes = [];
  nodes.push(svgEl('line', {
    x1: left, y1: trackY, x2: right, y2: trackY,
    stroke: '#d6d3c5', 'stroke-width': 4, 'stroke-linecap': 'round'
  }));

  if (result.diplo.applicable && result.diplo.earliestNoticeDate && result.diplo.earliestExitDate) {
    const nx = xOf(result.diplo.earliestNoticeDate);
    const ex = xOf(result.diplo.earliestExitDate);
    nodes.push(svgEl('line', {
      x1: nx, y1: trackY, x2: right, y2: trackY,
      stroke: '#2f5746', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.35
    }));
    nodes.push(svgEl('line', {
      x1: nx, y1: trackY, x2: ex, y2: trackY,
      stroke: '#2f5746', 'stroke-width': 5, 'stroke-linecap': 'round'
    }));
  }

  const milestones = [
    { iso: result.config.startDate, label: t.tlStart, pos: 'top', color: '#252f28' },
    { iso: result.warrantyEndDate, label: t.tlWarranty, pos: 'bot', color: '#9a5b13' }
  ];
  if (result.diplo.applicable && result.diplo.earliestNoticeDate && result.diplo.earliestExitDate) {
    milestones.push({ iso: result.diplo.earliestNoticeDate, label: t.tlNotice, pos: 'top', color: '#2f5746' });
    milestones.push({ iso: result.diplo.earliestExitDate, label: t.tlExit, pos: 'bot', color: '#2f5746' });
  }
  milestones.push({ iso: result.leaseEndDate, label: t.tlEnd, pos: 'top', color: '#252f28' });

  for (const m of milestones) {
    const x = xOf(m.iso);
    const isTop = m.pos === 'top';
    const anchor = x < left + 36 ? 'start' : x > right - 36 ? 'end' : 'middle';
    nodes.push(svgEl('circle', {
      cx: x, cy: trackY, r: 6,
      fill: '#fffef9', stroke: m.color, 'stroke-width': 2.5
    }));
    nodes.push(svgEl('text', {
      x, y: isTop ? 24 : 92,
      'text-anchor': anchor, fill: m.color,
      'font-size': 11, 'font-weight': 700
    }, m.label));
    nodes.push(svgEl('text', {
      x, y: isTop ? 39 : 108,
      'text-anchor': anchor, fill: '#5b665e',
      'font-size': 10.5
    }, m.iso.slice(5)));
  }

  svg.replaceChildren(...nodes);
}

function syncFieldAriaInvalid(errorField) {
  for (const id of ['monthlyRent', 'leaseMonths', 'repairSample', 'startDate']) {
    const input = el(id);
    if (!input) continue;
    if (errorField === id) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

function syncControlsFromRawAndState(t) {
  const rentInput = el('monthlyRent');
  if (document.activeElement !== rentInput) rentInput.value = rawInputs.monthlyRent;
  const monthsInput = el('leaseMonths');
  if (document.activeElement !== monthsInput) monthsInput.value = rawInputs.leaseMonths;
  const startInput = el('startDate');
  if (document.activeElement !== startInput) startInput.value = rawInputs.startDate;
  const repairInput = el('repairSample');
  if (document.activeElement !== repairInput) repairInput.value = rawInputs.repairSample;

  const activeMonths = Number(rawInputs.leaseMonths);
  for (const btn of document.querySelectorAll('[data-term]')) {
    btn.setAttribute('aria-pressed', String(Number.isInteger(activeMonths) && Number(btn.dataset.term) === activeMonths));
  }
  for (const btn of document.querySelectorAll('[data-deposit]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.deposit) === state.depositMonths));
  }
  for (const btn of document.querySelectorAll('[data-diplo]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.diplo === state.diploMode));
  }
  for (const btn of document.querySelectorAll('[data-cap]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.cap) === state.repairCap));
  }

  const checkedCount = CHECKLIST_IDS.filter(id => state.checks[id]).length;
  el('checkProgress').textContent = t.checkProgress
    .replace('{done}', String(checkedCount))
    .replace('{total}', String(CHECKLIST_IDS.length));

  for (const box of document.querySelectorAll('[data-check]')) {
    box.checked = Boolean(state.checks[box.dataset.check]);
  }
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const strict = evaluateTenancyStrict({
    monthlyRent: rawInputs.monthlyRent,
    leaseMonths: rawInputs.leaseMonths,
    depositMonths: state.depositMonths,
    diploMode: state.diploMode,
    repairCap: state.repairCap,
    repairSample: rawInputs.repairSample,
    startDate: rawInputs.startDate,
    checks: state.checks
  });

  updateReviewBanner(strict.reviewNotice, t);
  syncControlsFromRawAndState(t);

  if (!strict.ok) {
    syncFieldAriaInvalid(strict.errorField);
    if (entryHint) {
      entryHint.textContent = errorMessageForField(strict.errorField, t);
      entryHint.hidden = false;
    }
    if (heroCard) heroCard.hidden = true;
    if (timelineCard) timelineCard.hidden = true;
    if (copySummaryBtn) copySummaryBtn.disabled = true;
    el('repairSplitText').textContent = '—';
    return;
  }

  syncFieldAriaInvalid(null);
  if (entryHint) {
    entryHint.hidden = true;
    entryHint.textContent = '';
  }
  if (heroCard) heroCard.hidden = false;
  if (timelineCard) timelineCard.hidden = false;
  if (copySummaryBtn) copySummaryBtn.disabled = false;

  const result = strict.result;
  state = result.config;
  rawInputs = syncRawFromState(state);

  const pill = el('dutyStatusPill');
  if (result.exempt) {
    pill.dataset.status = 'exempt';
    pill.textContent = t.statusExempt;
    el('stampSub').textContent = t.stampExemptSub.replace('{aar}', formatShortSGD(result.aar));
  } else if (result.overFourYears) {
    pill.dataset.status = 'cap4y';
    pill.textContent = t.statusCap4y;
    el('stampSub').textContent = t.stampCap4ySub.replace('{base}', formatShortSGD(result.dutyBase));
  } else {
    pill.dataset.status = 'taxable';
    pill.textContent = t.statusTaxable;
    el('stampSub').textContent = t.stampSub.replace('{total}', formatShortSGD(result.totalRent));
  }

  el('stampDutyValue').textContent = formatSGD(result.stampDuty);
  el('upfrontCashValue').textContent = formatSGD(result.upfrontCash);
  el('upfrontBreakdown').textContent = t.upfrontBreakdown
    .replace('{rent}', formatShortSGD(result.firstMonthRent))
    .replace('{depM}', String(state.depositMonths))
    .replace('{dep}', formatShortSGD(result.depositAmount))
    .replace('{duty}', formatShortSGD(result.stampDuty));

  el('dateStamp').textContent = result.stampDeadlineSg;
  el('dateWarranty').textContent = result.warrantyEndDate;
  el('dateNotice').textContent = result.diplo.applicable ? result.diplo.earliestNoticeDate : '—';
  el('dateExit').textContent = result.diplo.applicable ? result.diplo.earliestExitDate : '—';
  el('dateEnd').textContent = result.leaseEndDate;

  if (result.diplo.applicable) {
    el('proRataNote').textContent = t.tlProRata
      .replace('{exitM}', String(result.diplo.earliestExitMonths))
      .replace('{pct}', String(result.diplo.remainingPct));
  } else {
    el('proRataNote').textContent = t.tlNoDiplo;
  }

  renderTimeline(result, t);

  el('repairSplitText').textContent = t.repairSplit
    .replace('{tenant}', formatShortSGD(result.repair.tenantPays))
    .replace('{landlord}', formatShortSGD(result.repair.landlordPays));
}

function commitIfValid() {
  const strict = evaluateTenancyStrict({
    monthlyRent: rawInputs.monthlyRent,
    leaseMonths: rawInputs.leaseMonths,
    depositMonths: state.depositMonths,
    diploMode: state.diploMode,
    repairCap: state.repairCap,
    repairSample: rawInputs.repairSample,
    startDate: rawInputs.startDate,
    checks: state.checks
  });
  if (strict.ok) {
    state = strict.result.config;
    saveState();
  }
  render();
}

function updateRent(next) {
  const clamped = Math.max(50, Math.min(100000, Math.round(next)));
  state = normalizeConfig({ ...state, monthlyRent: clamped });
  rawInputs.monthlyRent = String(state.monthlyRent);
  el('monthlyRent').value = rawInputs.monthlyRent;
  commitIfValid();
}
el('rentDown').onclick = () => updateRent(state.monthlyRent - 100);
el('rentUp').onclick = () => updateRent(state.monthlyRent + 100);
el('monthlyRent').oninput = () => {
  rawInputs.monthlyRent = el('monthlyRent').value;
  commitIfValid();
};
el('monthlyRent').onchange = () => {
  rawInputs.monthlyRent = el('monthlyRent').value;
  commitIfValid();
};

function updateMonths(next, syncDeposit = false) {
  const months = Math.max(1, Math.min(120, Math.round(next)));
  const depositMonths = syncDeposit ? (months >= 18 ? 2 : 1) : state.depositMonths;
  state = normalizeConfig({ ...state, leaseMonths: months, depositMonths });
  rawInputs.leaseMonths = String(state.leaseMonths);
  el('leaseMonths').value = rawInputs.leaseMonths;
  commitIfValid();
}
for (const btn of document.querySelectorAll('[data-term]')) {
  btn.onclick = () => updateMonths(Number(btn.dataset.term), true);
}
el('termDown').onclick = () => updateMonths(state.leaseMonths - 1);
el('termUp').onclick = () => updateMonths(state.leaseMonths + 1);
el('leaseMonths').oninput = () => {
  rawInputs.leaseMonths = el('leaseMonths').value;
  commitIfValid();
};
el('leaseMonths').onchange = () => {
  rawInputs.leaseMonths = el('leaseMonths').value;
  commitIfValid();
};

el('startDate').oninput = () => {
  rawInputs.startDate = el('startDate').value;
  commitIfValid();
};
el('startDate').onchange = () => {
  rawInputs.startDate = el('startDate').value;
  commitIfValid();
};

for (const btn of document.querySelectorAll('[data-deposit]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, depositMonths: Number(btn.dataset.deposit) });
    commitIfValid();
  };
}

for (const btn of document.querySelectorAll('[data-diplo]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, diploMode: btn.dataset.diplo });
    commitIfValid();
  };
}

for (const btn of document.querySelectorAll('[data-cap]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, repairCap: Number(btn.dataset.cap) });
    commitIfValid();
  };
}

function updateRepair(next) {
  const clamped = Math.max(0, Math.min(10000, Math.round(next)));
  state = normalizeConfig({ ...state, repairSample: clamped });
  rawInputs.repairSample = String(state.repairSample);
  el('repairSample').value = rawInputs.repairSample;
  commitIfValid();
}
el('repairDown').onclick = () => updateRepair(Math.max(0, state.repairSample - 50));
el('repairUp').onclick = () => updateRepair(state.repairSample + 50);
el('repairSample').oninput = () => {
  rawInputs.repairSample = el('repairSample').value;
  commitIfValid();
};
el('repairSample').onchange = () => {
  rawInputs.repairSample = el('repairSample').value;
  commitIfValid();
};

for (const id of ['chkStamp', 'chkWarranty', 'chkAircon', 'chkRepairCap', 'chkDiplomatic', 'chkDeposit']) {
  const box = el(id);
  if (box) {
    box.onchange = () => {
      state = normalizeConfig({
        ...state,
        checks: { ...state.checks, [box.dataset.check]: box.checked }
      });
      saveState();
      render();
    };
  }
}

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const strict = evaluateTenancyStrict({
    monthlyRent: rawInputs.monthlyRent,
    leaseMonths: rawInputs.leaseMonths,
    depositMonths: state.depositMonths,
    diploMode: state.diploMode,
    repairCap: state.repairCap,
    repairSample: rawInputs.repairSample,
    startDate: rawInputs.startDate,
    checks: state.checks
  });
  if (!strict.ok) return;
  const res = strict.result;
  const dutyNote = res.exempt ? t.statusExempt : res.overFourYears ? t.statusCap4y : t.statusTaxable;
  const diploStr = res.diplo.applicable
    ? `${res.diplo.earliestNoticeDate} → ${res.diplo.earliestExitDate}`
    : t.tlNoDiplo;
  const text = t.summaryTemplate
    .replace('{rent}', formatShortSGD(res.config.monthlyRent))
    .replace('{months}', String(res.config.leaseMonths))
    .replace('{depM}', String(res.config.depositMonths))
    .replace('{dep}', formatShortSGD(res.depositAmount))
    .replace('{duty}', formatShortSGD(res.stampDuty))
    .replace('{dutyNote}', dutyNote)
    .replace('{upfront}', formatShortSGD(res.upfrontCash))
    .replace('{start}', res.config.startDate)
    .replace('{warranty}', res.warrantyEndDate)
    .replace('{end}', res.leaseEndDate)
    .replace('{diplo}', diploStr)
    .replace('{cap}', String(res.config.repairCap))
    .replace('{done}', String(res.checkedCount))
    .replace('{total}', String(res.totalChecks));
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = JSON.parse(JSON.stringify(state));
  state = defaultState();
  rawInputs = syncRawFromState(state);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  rawInputs = syncRawFromState(state);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

window.addEventListener('pageshow', () => render());
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

translate();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
