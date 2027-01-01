'use strict';

// Thin adapter delegating all deterministic statutory & monetary math to the
// single-repo self-contained calculator-kit engine (calc-kit.js + calc-descriptor.js).
// Pure UTC date-stepping helpers handle ISO milestone dates until calculator-kit adds
// native date.addDays / date.addMonths DAG primitives.

const _sgKit = (typeof globalThis !== 'undefined' && globalThis.CalculatorKit)
  ? globalThis.CalculatorKit
  : (typeof require === 'function' ? require('./calc-kit.js') : null);
const _sgDesc = (typeof globalThis !== 'undefined' && globalThis.CalculatorDescriptor)
  ? globalThis.CalculatorDescriptor
  : (typeof require === 'function' ? require('./calc-descriptor.js') : null);

if (!_sgKit || !_sgDesc) {
  throw new Error('Missing calculator-kit runtime or descriptor for sg-tenancy-stamp');
}

const _sgEngine = _sgKit.createCalculatorEngine(_sgDesc);
const SG_DEFAULT_EVAL_DATE = _sgDesc.LAW_META.effectiveTo || '2026-12-31';

const LAW_META = Object.freeze({
  region: _sgDesc.LAW_META.region,
  taxYear: _sgDesc.LAW_META.taxYear,
  effectiveFrom: _sgDesc.LAW_META.effectiveFrom,
  effectiveTo: _sgDesc.LAW_META.effectiveTo,
  reviewDue: _sgDesc.LAW_META.reviewDue,
  authority: _sgDesc.LAW_META.authority,
  officialUrl: _sgDesc.LAW_META.officialUrl,
  timeZone: _sgDesc.LAW_META.timeZone
});

const IRAS_RATE = 0.004;
const IRAS_AAR_EXEMPT = 1000;
const IRAS_MAX_MONTHS = 48;
const WARRANTY_DAYS = 30;
const STAMP_DEADLINE_SG_DAYS = 14;
const STAMP_DEADLINE_OVERSEAS_DAYS = 30;

const CHECKLIST_IDS = Object.freeze([
  'stamp',
  'warranty',
  'aircon',
  'repairCap',
  'diplomatic',
  'deposit'
]);

const DEFAULT_CHECKS = Object.freeze({
  stamp: false,
  warranty: false,
  aircon: false,
  repairCap: false,
  diplomatic: false,
  deposit: false
});

function _bigToNum(v) {
  return typeof v === 'bigint' ? _sgKit.toSafeIntegerOrThrow(v) : Number(v);
}

function isValidISODate(str) {
  return _sgKit.parseStrictIsoDate(str).status === 'ok';
}

function addDaysISO(iso, days) {
  const safe = isValidISODate(iso) ? iso : '2026-01-01';
  const [y, m, d] = safe.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + Math.trunc(days)));
  return dt.toISOString().slice(0, 10);
}

function addMonthsISO(iso, months) {
  const safe = isValidISODate(iso) ? iso : '2026-01-01';
  const [y, m, d] = safe.split('-').map(Number);
  const targetZeroMonth = (m - 1) + Math.trunc(months);
  const targetYear = y + Math.floor(targetZeroMonth / 12);
  const targetMonth = ((targetZeroMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const dt = new Date(Date.UTC(targetYear, targetMonth, Math.min(d, lastDay)));
  return dt.toISOString().slice(0, 10);
}

function normalizeChecks(raw) {
  const out = { ...DEFAULT_CHECKS };
  if (raw && typeof raw === 'object') {
    for (const id of CHECKLIST_IDS) {
      out[id] = Boolean(raw[id]);
    }
  }
  return out;
}

function normalizeConfig(raw = {}) {
  const rentRaw = Number(raw.monthlyRent);
  const monthlyRent = Number.isFinite(rentRaw)
    ? Math.max(50, Math.min(100000, Math.round(rentRaw)))
    : 3500;

  const monthsRaw = Number(raw.leaseMonths);
  const leaseMonths = Number.isFinite(monthsRaw)
    ? Math.max(1, Math.min(120, Math.round(monthsRaw)))
    : 24;

  const depositMonths = Number(raw.depositMonths) === 1 || Number(raw.depositMonths) === 2
    ? Number(raw.depositMonths)
    : (leaseMonths >= 18 ? 2 : 1);

  const diploMode = ['12plus2', '10plus2', 'none'].includes(raw.diploMode)
    ? raw.diploMode
    : '12plus2';

  const repairCap = [150, 200, 250].includes(Number(raw.repairCap))
    ? Number(raw.repairCap)
    : 200;

  const repairSampleRaw = Number(raw.repairSample);
  const repairSample = Number.isFinite(repairSampleRaw)
    ? Math.max(0, Math.min(10000, Math.round(repairSampleRaw)))
    : 320;

  const startDate = isValidISODate(raw.startDate) ? raw.startDate : '2026-01-01';
  const checks = normalizeChecks(raw.checks);

  return {
    monthlyRent,
    leaseMonths,
    depositMonths,
    diploMode,
    repairCap,
    repairSample,
    startDate,
    checks
  };
}

function _buildResultFromOutputs(config, out) {
  const totalRent = _bigToNum(out.totalRent);
  const aar = _bigToNum(out.aar);
  const exempt = Boolean(out.exempt);
  const overFourYears = Boolean(out.overFourYears);
  const dutyBase = _bigToNum(out.dutyBase);
  const stampDuty = _bigToNum(out.stampDuty);
  const rawDuty = (dutyBase * 4) / 1000;
  const depositAmount = _bigToNum(out.depositAmount);
  const firstMonthRent = config.monthlyRent;
  const upfrontCash = _bigToNum(out.upfrontCash);

  const warrantyEndDate = addDaysISO(config.startDate, WARRANTY_DAYS);
  const stampDeadlineSg = addDaysISO(config.startDate, STAMP_DEADLINE_SG_DAYS);
  const stampDeadlineOverseas = addDaysISO(config.startDate, STAMP_DEADLINE_OVERSEAS_DAYS);
  const leaseEndDate = addDaysISO(addMonthsISO(config.startDate, config.leaseMonths), -1);

  const diploApplicable = Boolean(out.diploApplicable);
  const minStayMonths = _bigToNum(out.diploMinStayMonths);
  const earliestExitMonths = _bigToNum(out.earliestExitMonths);
  const remainingMonths = _bigToNum(out.remainingMonths);
  const remainingPct = _bigToNum(out.remainingPct);

  const diplo = diploApplicable
    ? {
        applicable: true,
        mode: config.diploMode,
        minStayMonths,
        noticeMonths: 2,
        earliestExitMonths,
        earliestNoticeDate: addMonthsISO(config.startDate, minStayMonths),
        earliestExitDate: addDaysISO(addMonthsISO(config.startDate, earliestExitMonths), -1),
        remainingMonths,
        remainingRatio: remainingMonths / config.leaseMonths,
        remainingPct
      }
    : {
        applicable: false,
        mode: config.diploMode,
        minStayMonths: 0,
        noticeMonths: 2,
        earliestExitMonths: 0,
        earliestNoticeDate: null,
        earliestExitDate: null,
        remainingMonths: 0,
        remainingRatio: 0,
        remainingPct: 0
      };

  const repair = {
    cost: config.repairSample,
    cap: config.repairCap,
    tenantPays: _bigToNum(out.tenantPays),
    landlordPays: _bigToNum(out.landlordPays)
  };

  const checkedCount = CHECKLIST_IDS.filter(id => config.checks[id]).length;

  return {
    config,
    totalRent,
    aar,
    exempt,
    overFourYears,
    dutyBase,
    rawDuty,
    stampDuty,
    depositAmount,
    firstMonthRent,
    upfrontCash,
    warrantyEndDate,
    stampDeadlineSg,
    stampDeadlineOverseas,
    leaseEndDate,
    diplo,
    repair,
    checkedCount,
    totalChecks: CHECKLIST_IDS.length
  };
}

function evaluateTenancyStrict(rawInput = {}, options = {}) {
  const evalDate = options.evaluationDate || SG_DEFAULT_EVAL_DATE;
  const rawMonthly = rawInput.monthlyRent === undefined || rawInput.monthlyRent === null ? '' : String(rawInput.monthlyRent);
  const rawMonths = rawInput.leaseMonths === undefined || rawInput.leaseMonths === null ? '' : String(rawInput.leaseMonths);
  const rawRepair = rawInput.repairSample === undefined || rawInput.repairSample === null ? '' : String(rawInput.repairSample);
  const rawStart = rawInput.startDate === undefined || rawInput.startDate === null ? '' : String(rawInput.startDate);
  const rawDeposit = rawInput.depositMonths === undefined || rawInput.depositMonths === null ? '2' : String(rawInput.depositMonths);
  const rawDiplo = rawInput.diploMode === undefined || rawInput.diploMode === null ? '12plus2' : String(rawInput.diploMode);
  const rawCap = rawInput.repairCap === undefined || rawInput.repairCap === null ? '200' : String(rawInput.repairCap);

  const res = _sgEngine.evaluate({
    monthlyRent: rawMonthly,
    leaseMonths: rawMonths,
    depositMonths: rawDeposit,
    diploMode: rawDiplo,
    repairCap: rawCap,
    repairSample: rawRepair,
    startDate: rawStart
  }, { evaluationDate: evalDate });

  if (!res.actionsAllowed) {
    return {
      ok: false,
      status: res.status,
      errorField: res.errorField,
      reason: res.reason,
      reviewNotice: res.reviewNotice,
      result: null
    };
  }

  const config = normalizeConfig({
    monthlyRent: Number(rawMonthly.trim().replaceAll(',', '')),
    leaseMonths: Number(rawMonths.trim().replaceAll(',', '')),
    depositMonths: Number(rawDeposit),
    diploMode: rawDiplo,
    repairCap: Number(rawCap),
    repairSample: Number(rawRepair.trim().replaceAll(',', '')),
    startDate: rawStart.trim(),
    checks: rawInput.checks
  });

  return {
    ok: true,
    status: 'ok',
    errorField: null,
    reason: null,
    reviewNotice: res.reviewNotice,
    result: _buildResultFromOutputs(config, res.snapshot.outputs)
  };
}

function computeStampDuty(monthlyRent, leaseMonths, options = {}) {
  const rentNum = Number(monthlyRent);
  const monthsNum = Number(leaseMonths);
  const rentInt = Number.isFinite(rentNum) ? Math.max(0, Math.round(rentNum)) : 0;
  const monthsInt = Number.isFinite(monthsNum) ? Math.max(1, Math.min(120, Math.round(monthsNum))) : 1;

  // For edge diagnostic calls below UI minimum (e.g. rent < 50), preserve statutory rule without failing.
  if (rentInt < 50) {
    const totalRent = rentInt * monthsInt;
    const aar = rentInt * 12;
    const exempt = aar <= IRAS_AAR_EXEMPT;
    const overFourYears = monthsInt > IRAS_MAX_MONTHS;
    const dutyBase = overFourYears ? aar * 4 : totalRent;
    const rawDuty = (dutyBase * 4) / 1000;
    const stampDuty = exempt ? 0 : Math.max(1, Math.floor((dutyBase * 4) / 1000));
    return { totalRent, aar, exempt, overFourYears, dutyBase, rawDuty, stampDuty };
  }

  const clampedRent = Math.min(100000, rentInt);
  const evalDate = options.evaluationDate || SG_DEFAULT_EVAL_DATE;
  const res = _sgEngine.evaluate({
    monthlyRent: String(clampedRent),
    leaseMonths: String(monthsInt),
    depositMonths: '1',
    diploMode: 'none',
    repairCap: '200',
    repairSample: '0',
    startDate: '2026-01-01'
  }, { evaluationDate: evalDate });

  if (!res.actionsAllowed) {
    throw new Error(`Stamp duty calculation failed: ${res.errorField} (${res.reason})`);
  }
  const out = res.snapshot.outputs;
  const dutyBase = _bigToNum(out.dutyBase);
  return {
    totalRent: _bigToNum(out.totalRent),
    aar: _bigToNum(out.aar),
    exempt: Boolean(out.exempt),
    overFourYears: Boolean(out.overFourYears),
    dutyBase,
    rawDuty: (dutyBase * 4) / 1000,
    stampDuty: _bigToNum(out.stampDuty)
  };
}

function computeRepairSplit(repairCost, repairCap, options = {}) {
  const cost = Math.max(0, Math.round(Number(repairCost) || 0));
  const capNum = [150, 200, 250].includes(Number(repairCap)) ? Number(repairCap) : 200;
  if (cost <= 10000) {
    const res = _sgEngine.evaluate({
      monthlyRent: '3500',
      leaseMonths: '24',
      depositMonths: '2',
      diploMode: 'none',
      repairCap: String(capNum),
      repairSample: String(cost),
      startDate: '2026-01-01'
    }, { evaluationDate: options.evaluationDate || SG_DEFAULT_EVAL_DATE });
    if (res.actionsAllowed) {
      return {
        cost,
        cap: capNum,
        tenantPays: _bigToNum(res.snapshot.outputs.tenantPays),
        landlordPays: _bigToNum(res.snapshot.outputs.landlordPays)
      };
    }
  }
  const cap = Math.max(0, Number(repairCap) || 0);
  return {
    cost,
    cap,
    tenantPays: Math.min(cost, cap),
    landlordPays: Math.max(0, cost - cap)
  };
}

function evaluateTenancy(rawConfig = {}, options = {}) {
  const config = normalizeConfig(rawConfig);
  const res = _sgEngine.evaluate({
    monthlyRent: String(config.monthlyRent),
    leaseMonths: String(config.leaseMonths),
    depositMonths: String(config.depositMonths),
    diploMode: config.diploMode,
    repairCap: String(config.repairCap),
    repairSample: String(config.repairSample),
    startDate: config.startDate
  }, { evaluationDate: options.evaluationDate || SG_DEFAULT_EVAL_DATE });

  if (!res.actionsAllowed) {
    throw new Error(`Tenancy evaluation failed: ${res.errorField} (${res.reason})`);
  }
  return _buildResultFromOutputs(config, res.snapshot.outputs);
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    IRAS_RATE,
    IRAS_AAR_EXEMPT,
    IRAS_MAX_MONTHS,
    WARRANTY_DAYS,
    STAMP_DEADLINE_SG_DAYS,
    STAMP_DEADLINE_OVERSEAS_DAYS,
    CHECKLIST_IDS,
    DEFAULT_CHECKS,
    isValidISODate,
    addDaysISO,
    addMonthsISO,
    normalizeConfig,
    computeStampDuty,
    computeRepairSplit,
    evaluateTenancy,
    evaluateTenancyStrict
  };
}
