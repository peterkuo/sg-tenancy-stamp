'use strict';

// Singapore IRAS Lease Stamp Duty & Tenancy Handover Calculation Engine (2025-2026)
// Pure deterministic logic — zero DOM dependencies so Node tests can verify every edge case.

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

function isValidISODate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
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

  const depositMonths = raw.depositMonths === 1 || raw.depositMonths === 2
    ? raw.depositMonths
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

function computeStampDuty(monthlyRent, leaseMonths) {
  const rent = Math.max(0, Number(monthlyRent) || 0);
  const months = Math.max(1, Math.round(Number(leaseMonths) || 1));
  const totalRent = rent * months;
  // Average Annual Rent: for leases <= 12 months, IRAS evaluates total rent for the period;
  // for leases > 12 months, annualized rent is monthlyRent * 12.
  const aar = months <= 12 ? totalRent : rent * 12;
  const exempt = aar <= IRAS_AAR_EXEMPT;
  const overFourYears = months > IRAS_MAX_MONTHS;
  const dutyBase = overFourYears ? rent * 12 * 4 : totalRent;
  // Exact integer-scaled calculation to avoid IEEE-754 floor drift (0.4% = 4 / 1000).
  const rawDuty = (Math.round(dutyBase * 100) * 4) / 100000;
  const stampDuty = exempt ? 0 : Math.max(1, Math.floor(rawDuty));
  return {
    totalRent,
    aar,
    exempt,
    overFourYears,
    dutyBase,
    rawDuty,
    stampDuty
  };
}

function computeRepairSplit(repairCost, repairCap) {
  const cost = Math.max(0, Number(repairCost) || 0);
  const cap = Math.max(0, Number(repairCap) || 0);
  const tenantPays = Math.min(cost, cap);
  const landlordPays = Math.max(0, cost - cap);
  return { cost, cap, tenantPays, landlordPays };
}

function evaluateTenancy(rawConfig = {}) {
  const config = normalizeConfig(rawConfig);
  const duty = computeStampDuty(config.monthlyRent, config.leaseMonths);
  const depositAmount = config.monthlyRent * config.depositMonths;
  const firstMonthRent = config.monthlyRent;
  const upfrontCash = firstMonthRent + depositAmount + duty.stampDuty;

  const warrantyEndDate = addDaysISO(config.startDate, WARRANTY_DAYS);
  const stampDeadlineSg = addDaysISO(config.startDate, STAMP_DEADLINE_SG_DAYS);
  const stampDeadlineOverseas = addDaysISO(config.startDate, STAMP_DEADLINE_OVERSEAS_DAYS);
  const leaseEndDate = addDaysISO(addMonthsISO(config.startDate, config.leaseMonths), -1);

  let diplo = {
    applicable: false,
    mode: config.diploMode,
    minStayMonths: 0,
    noticeMonths: 2,
    earliestExitMonths: 0,
    earliestNoticeDate: null,
    earliestExitDate: null,
    remainingRatio: 0
  };

  if (config.diploMode !== 'none') {
    const minStayMonths = config.diploMode === '10plus2' ? 10 : 12;
    const noticeMonths = 2;
    const earliestExitMonths = minStayMonths + noticeMonths;
    if (config.leaseMonths > earliestExitMonths) {
      const earliestNoticeDate = addMonthsISO(config.startDate, minStayMonths);
      const earliestExitDate = addDaysISO(addMonthsISO(config.startDate, earliestExitMonths), -1);
      diplo = {
        applicable: true,
        mode: config.diploMode,
        minStayMonths,
        noticeMonths,
        earliestExitMonths,
        earliestNoticeDate,
        earliestExitDate,
        remainingRatio: (config.leaseMonths - earliestExitMonths) / config.leaseMonths
      };
    }
  }

  const repair = computeRepairSplit(config.repairSample, config.repairCap);
  const checkedCount = CHECKLIST_IDS.filter(id => config.checks[id]).length;

  return {
    config,
    ...duty,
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

if (typeof module !== 'undefined') {
  module.exports = {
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
    evaluateTenancy
  };
}
