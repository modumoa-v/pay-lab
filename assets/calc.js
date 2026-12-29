/**
 * 직장인 돈 계산소 — 계산 핵심 (브라우저·Node 공용, 의존성 0)
 * 모든 금액은 원 단위 정수. 보험료·세액의 10원 미만은 버린다.
 */
import { RATES } from './rates.js';
import { TAX_TABLE } from './tax-table-2026.js';

const ROWS = TAX_TABLE.rows;
const AT_10000 = TAX_TABLE.at_10000;
const OVER = TAX_TABLE.over_10000;
const TABLE_TOP = 10_000_000;

export function rateOf(year) {
  const r = RATES[String(year)] || RATES[year];
  if (!r) throw new Error('지원하지 않는 연도: ' + year);
  return r;
}

/** 요율(%)을 곱하고 10원 미만을 버린다. 소수 오차가 없도록 정수로 계산. */
export function pctFloor10(base, ratePct) {
  const r = Math.round(ratePct * 1000); // 4.75% → 4750
  return Math.floor((Math.round(base) * r) / 1_000_000) * 10;
}

/** 간이세액표 한 줄(공제대상가족 1~11명) */
function taxRow(monthlyTaxable) {
  const v = Math.floor(monthlyTaxable);
  if (v < ROWS[0][0] * 1000) return new Array(11).fill(0);
  if (v < TABLE_TOP) {
    let lo = 0;
    let hi = ROWS.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ROWS[mid][0] * 1000 <= v) lo = mid;
      else hi = mid - 1;
    }
    return ROWS[lo].slice(2);
  }
  if (v === TABLE_TOP) return AT_10000.slice();
  const band = OVER.find((b) => b.up_to == null || v <= b.up_to * 1000) ?? OVER[OVER.length - 1];
  const extra =
    Math.floor(
      ((v - band.over * 1000) * Math.round(band.factor * 100) * Math.round(band.rate * 100)) / 100_000,
    ) *
      10 +
    band.add;
  return AT_10000.map((t) => t + extra);
}

/**
 * 매달 떼는 소득세 (근로소득 간이세액표 100% 기준)
 * @param {number} monthlyTaxable 월급여액에서 비과세를 뺀 금액
 * @param {number} family 공제대상가족 수 (본인 포함)
 * @param {number} kids 그중 8세 이상 20세 이하 자녀 수
 */
export function incomeTax(monthlyTaxable, family = 1, kids = 0) {
  const f = Math.max(1, Math.floor(family) || 1);
  const row = taxRow(monthlyTaxable);
  let tax = f <= 11 ? row[f - 1] : row[10] - (row[9] - row[10]) * (f - 11);
  const k = Math.max(0, Math.min(Math.floor(kids) || 0, f - 1));
  const c = TAX_TABLE.child_credit;
  if (k === 1) tax -= c.one;
  else if (k === 2) tax -= c.two;
  else if (k >= 3) tax -= c.two + (k - 2) * c.each_over_two;
  return Math.max(0, tax);
}

/**
 * 연봉 → 월 실수령액·공제 내역
 * @param {{annual?:number, monthly?:number, nontax?:number, family?:number, kids?:number}} input
 * @param {number|string} year 2026 | 2027
 */
export function calcSalary(input, year) {
  const r = rateOf(year);
  const monthlyGross =
    input.monthly != null && input.monthly > 0
      ? Math.floor(input.monthly)
      : Math.floor(Math.max(0, input.annual || 0) / 12);
  const annual = input.monthly != null && input.monthly > 0 ? monthlyGross * 12 : Math.max(0, input.annual || 0);
  const nontax = Math.min(monthlyGross, Math.max(0, Math.floor(input.nontax ?? r.mealNontax)));
  const taxable = monthlyGross - nontax;
  const family = Math.max(1, Math.floor(input.family) || 1);
  const kids = Math.max(0, Math.floor(input.kids) || 0);

  // 국민연금: 기준소득월액(천 원 미만 절사·하한~상한) × 근로자 요율
  const p = r.pension;
  const pensionBase =
    taxable <= 0 ? 0 : Math.min(p.maxBase, Math.max(p.minBase, Math.floor(taxable / 1000) * 1000));
  const pension = pctFloor10(pensionBase, p.employee);

  // 건강보험: 보수월액 × 근로자 요율 (보험료 상·하한의 절반까지)
  const h = r.health;
  const health =
    taxable <= 0
      ? 0
      : Math.min(h.capTotal / 2, Math.max(h.floorTotal / 2, pctFloor10(taxable, h.employee)));
  // 장기요양: 건강보험료 × (장기요양보험료율 ÷ 건강보험료율)
  const care = pctFloor10(health, r.care.ratioToHealth);
  // 고용보험: 보수월액 × 실업급여 요율 (근로자 몫)
  const employment = pctFloor10(taxable, r.employment.employee);

  const tax = incomeTax(taxable, family, kids);
  const localTax = Math.floor((tax * r.localTaxPct) / 100 / 10) * 10;

  const deductions = pension + health + care + employment + tax + localTax;
  const net = Math.max(0, monthlyGross - deductions);
  return {
    year: r.year,
    annual,
    monthlyGross,
    nontax,
    taxable,
    pensionBase,
    pension,
    health,
    care,
    employment,
    incomeTax: tax,
    localTax,
    deductions,
    net,
    annualNet: net * 12,
    deductionRate: monthlyGross > 0 ? deductions / monthlyGross : 0,
  };
}

/** 2026 ↔ 2027 비교 (같은 조건) */
export function compareSalary(input) {
  const y2026 = calcSalary(input, 2026);
  const y2027 = calcSalary(input, 2027);
  return {
    y2026,
    y2027,
    diffMonthly: y2027.net - y2026.net,
    diffAnnual: (y2027.net - y2026.net) * 12,
    diffDeduction: y2027.deductions - y2026.deductions,
  };
}

/**
 * 목표 월 실수령액 → 필요 세전 연봉 (이진 탐색)
 * @returns {{annual:number, monthlyGross:number, result:object, roundedAnnual:number}}
 */
export function findAnnualForNet(targetMonthlyNet, opts = {}, year = 2027) {
  const target = Math.max(0, Math.floor(targetMonthlyNet));
  const input = { ...opts };
  let lo = 0;
  let hi = 5_000_000_000; // 연봉 50억 상한
  for (let i = 0; i < 60; i++) {
    const mid = Math.floor((lo + hi) / 2);
    const res = calcSalary({ ...input, annual: mid, monthly: undefined }, year);
    if (res.net >= target) hi = mid;
    else lo = mid + 1;
  }
  const roundedAnnual = Math.ceil(hi / 10000) * 10000;
  const result = calcSalary({ ...input, annual: roundedAnnual, monthly: undefined }, year);
  return { annual: hi, roundedAnnual, monthlyGross: result.monthlyGross, result };
}

/** 현재 연봉 → 새 연봉 인상률·월 실수령 증가액 */
export function calcRaise(currentAnnual, newAnnual, opts = {}, year = 2027) {
  const before = calcSalary({ ...opts, annual: currentAnnual }, year);
  const after = calcSalary({ ...opts, annual: newAnnual }, year);
  return {
    before,
    after,
    raisePct: currentAnnual > 0 ? (newAnnual - currentAnnual) / currentAnnual : 0,
    raiseAmount: newAnnual - currentAnnual,
    diffMonthlyNet: after.net - before.net,
    diffAnnualNet: (after.net - before.net) * 12,
  };
}

/* ---------- 날짜 유틸 (UTC 기준) ---------- */
export function parseDate(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}
export function daysBetweenInclusive(start, end) {
  return Math.round((parseDate(end) - parseDate(start)) / 86400000) + 1;
}
export function addMonths(date, months) {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

/* ---------- 퇴직금 ---------- */
/**
 * @param {{startDate:string, endDate:string, monthlyWage:number, annualBonus?:number,
 *          annualLeaveAllowance?:number, avgDailyWage?:number, periodDays?:number}} p
 * endDate는 퇴직일(= 지급사유 발생일, 마지막 근무일 다음 날).
 */
export function calcSeverance(p) {
  const start = parseDate(p.startDate);
  const end = parseDate(p.endDate);
  // 재직일수 = 퇴직일 − 입사일 (입사일 포함, 퇴직일 전날까지). 퇴직일은 '마지막 근무일 다음 날'
  const serviceDays = Math.round((end - start) / 86400000);
  if (serviceDays <= 0) throw new Error('퇴직일이 입사일보다 빠릅니다');
  // 평균임금 산정기간: 퇴직일 전 3개월 (예: 1/1 퇴직 → 10/1~12/31 = 92일)
  const periodStart = new Date(addMonths(end, -3).getTime() + 86400000);
  const periodDays =
    p.periodDays && p.periodDays > 0
      ? Math.floor(p.periodDays)
      : Math.round((end - periodStart) / 86400000) + 1;
  const monthly = Math.max(0, p.monthlyWage || 0);
  const bonus = Math.max(0, p.annualBonus || 0);
  const leavePay = Math.max(0, p.annualLeaveAllowance || 0);
  const threeMonthTotal = monthly * 3 + (bonus * 3) / 12 + (leavePay * 3) / 12;
  const avgDailyWage =
    p.avgDailyWage && p.avgDailyWage > 0 ? p.avgDailyWage : Math.floor(threeMonthTotal / periodDays);
  const serviceYears = serviceDays / 365;
  const eligible = serviceDays >= 365;
  const severance = eligible ? Math.floor(avgDailyWage * 30 * serviceYears) : 0;
  const tax = eligible ? severanceIncomeTax(severance, serviceYears) : { tax: 0, localTax: 0, total: 0 };
  return {
    serviceDays,
    serviceYears,
    periodDays,
    threeMonthTotal: Math.floor(threeMonthTotal),
    avgDailyWage,
    eligible,
    severance,
    tax,
    afterTax: severance - tax.total,
  };
}

/** 2026년 세법 기준 퇴직소득세 참고 계산 (환산급여 방식) */
export function severanceIncomeTax(severance, serviceYears) {
  const yrs = Math.max(1, serviceYears);
  // 1. 근속연수 공제
  let svcDed = 0;
  if (yrs <= 3) svcDed = 1_000_000 * yrs;
  else if (yrs <= 5) svcDed = 3_000_000 + 2_000_000 * (yrs - 3);
  else if (yrs <= 10) svcDed = 7_000_000 + 3_000_000 * (yrs - 5);
  else if (yrs <= 20) svcDed = 22_000_000 + 5_000_000 * (yrs - 10);
  else svcDed = 72_000_000 + 6_000_000 * (yrs - 20);
  const base = Math.max(0, severance - Math.floor(svcDed));
  const converted = Math.floor((base * 12) / yrs);
  // 2. 환산급여 공제
  let convDed = 0;
  if (converted <= 80_000_000) convDed = converted;
  else if (converted <= 100_000_000) convDed = converted * 0.8 - 8_000_000;
  else if (converted <= 300_000_000) convDed = converted * 0.6 - 28_000_000;
  else if (converted <= 500_000_000) convDed = converted * 0.5 - 58_000_000;
  else if (converted <= 1_000_000_000) convDed = converted * 0.4 - 108_000_000;
  else convDed = converted * 0.3 - 208_000_000;
  const convTaxBase = Math.max(0, Math.floor(converted - convDed));
  const convTax = basicIncomeTax(convTaxBase);
  const tax = Math.floor((convTax * yrs) / 12 / 10) * 10;
  const localTax = Math.floor((tax * 0.1) / 10) * 10;
  return { convertedTaxBase: convTaxBase, convertedTax: convTax, tax, localTax, total: tax + localTax };
}

/** 종합소득세 기본세율 (2026년 기준, 2027 과표구간 개편은 법 개정 전) */
export function basicIncomeTax(taxBase) {
  const t = Math.max(0, Math.floor(taxBase));
  if (t <= 14_000_000) return Math.floor(t * 0.06);
  if (t <= 50_000_000) return Math.floor(t * 0.15 - 1_260_000);
  if (t <= 88_000_000) return Math.floor(t * 0.24 - 5_760_000);
  if (t <= 150_000_000) return Math.floor(t * 0.35 - 15_440_000);
  if (t <= 300_000_000) return Math.floor(t * 0.38 - 19_940_000);
  if (t <= 500_000_000) return Math.floor(t * 0.40 - 25_940_000);
  if (t <= 1_000_000_000) return Math.floor(t * 0.42 - 35_940_000);
  return Math.floor(t * 0.45 - 65_940_000);
}

/* ---------- 실업급여(구직급여) ---------- */
const BENEFIT_DAYS = [
  { maxMonths: 12, lt50: 120, ge50: 120 },
  { maxMonths: 36, lt50: 150, ge50: 180 },
  { maxMonths: 60, lt50: 180, ge50: 210 },
  { maxMonths: 120, lt50: 210, ge50: 240 },
  { maxMonths: Infinity, lt50: 240, ge50: 270 },
];

export function benefitDays(insuredMonths, age, disabled = false) {
  const m = Math.max(0, Number(insuredMonths) || 0);
  const row = BENEFIT_DAYS.find((r) => m < r.maxMonths) ?? BENEFIT_DAYS[BENEFIT_DAYS.length - 1];
  const senior = (Number(age) || 0) >= 50 || !!disabled;
  return senior ? row.ge50 : row.lt50;
}

/**
 * @param {{year:number, age:number, disabled?:boolean, insuredMonths:number,
 *          dailyHours:number, last3mTotal:number, last3mDays?:number}} p
 */
export function calcUnemployment(p) {
  const r = rateOf(p.year);
  const days = benefitDays(p.insuredMonths, p.age, p.disabled);
  const hours = Math.min(8, Math.max(1, Number(p.dailyHours) || 8));
  const workDays = Math.max(1, Math.floor(p.last3mDays || 92));
  const baseDaily = Math.floor(Math.max(0, p.last3mTotal || 0) / workDays);
  const sixty = Math.floor(baseDaily * 0.6);
  const lower = Math.floor(r.minWage * hours * 0.8);
  const upper = r.unemployment.upper;
  // 상한·하한: 60% 금액이 상한을 넘으면 상한, 하한보다 낮으면 하한 (하한이 상한보다 높아도 하한 지급)
  const capped = Math.min(upper, sixty);
  const daily = Math.max(lower, capped);
  const bound = daily === lower ? 'lower' : daily === upper ? 'upper' : 'none';
  return {
    year: r.year,
    baseDaily,
    sixty,
    lower,
    upper,
    daily,
    bound,
    days,
    total: daily * days,
    monthlyApprox: daily * 30,
    dailyHours: hours,
    baseCap: r.unemployment.baseCap,
  };
}

/* ---------- 시급·주휴수당 ---------- */
/**
 * @param {{hourly:number, hoursPerDay:number, daysPerWeek:number, year:number|string}} p
 */
export function calcWeekly(p) {
  const r = rateOf(p.year);
  const hourly = Math.max(0, p.hourly || 0);
  const hoursPerDay = Math.max(0, p.hoursPerDay || 0);
  const daysPerWeek = Math.max(0, p.daysPerWeek || 0);
  const weeklyHours = hoursPerDay * daysPerWeek;
  const eligible = weeklyHours >= 15;
  const holidayHours = eligible ? (Math.min(weeklyHours, 40) / 40) * 8 : 0;
  const weeklyHolidayPay = Math.floor(holidayHours * hourly);
  const weeklyWorkPay = Math.floor(weeklyHours * hourly);
  const weeklyTotal = weeklyWorkPay + weeklyHolidayPay;
  const monthlyTotal = Math.round((weeklyTotal * 365) / 84); // 주당 금액 × (365/12/7)
  const monthlyHours = (weeklyHours + holidayHours) * (365 / 84);
  const minWageGap = r.minWage - hourly;
  return {
    year: r.year,
    hourly,
    weeklyHours,
    eligible,
    holidayHours,
    weeklyHolidayPay,
    weeklyWorkPay,
    weeklyTotal,
    monthlyTotal,
    monthlyHours,
    minWage: r.minWage,
    minWageGap,
    belowMinWage: hourly < r.minWage,
    monthlyMinimumWage: r.minWageMonthly,
  };
}

/* ---------- 퇴사·이직 한 방 시뮬레이터 ---------- */
/**
 * @param {{annual:number, serviceMonths:number, age:number, nontax?:number, annualBonus?:number,
 *          year:number, startDate?:string, endDate?:string}} p
 */
export function calcExitSimulator(p) {
  const year = p.year === 2026 ? 2026 : 2027;
  const annual = Math.max(0, p.annual || 0);
  const serviceMonths = Math.max(0, p.serviceMonths || 0);
  const bonus = Math.max(0, p.annualBonus || 0);
  const nontax = p.nontax ?? rateOf(year).mealNontax;
  const family = p.family ?? 1;
  const kids = p.kids ?? 0;

  const salary2026 = calcSalary({ annual, nontax, family, kids }, 2026);
  const salary2027 = calcSalary({ annual, nontax, family, kids }, 2027);
  const salary = year === 2027 ? salary2027 : salary2026;

  // 퇴직금: 월급(연봉/12) 기준 3개월 + 연간 상여의 3/12
  const monthlyWage = Math.floor(annual / 12);
  const threeMonthTotal = monthlyWage * 3 + (bonus * 3) / 12;
  const avgDaily = Math.floor(threeMonthTotal / 92);
  const serviceDays = Math.round((serviceMonths / 12) * 365);
  const eligible = serviceMonths >= 12;
  const severance = eligible ? Math.floor(avgDaily * 30 * (serviceDays / 365)) : 0;

  // 실업급여: 이직일 기준 연도 요율, 기초일액 = 최근 3개월 임금총액/92 (상여 포함)
  const unemployment = calcUnemployment({
    year,
    age: p.age,
    disabled: p.disabled,
    insuredMonths: serviceMonths,
    dailyHours: 8,
    last3mTotal: threeMonthTotal,
    last3mDays: 92,
  });

  // 비과세 식대 절세 효과: 비과세 0원으로 계산했을 때와의 월 실수령 차이
  const withoutNontax = calcSalary({ annual, nontax: 0, family, kids }, year);
  const mealBenefit = salary.net - withoutNontax.net;

  // 상여금이 퇴직금·실업급여에 미치는 영향
  const noBonusThreeMonth = monthlyWage * 3;
  const noBonusAvgDaily = Math.floor(noBonusThreeMonth / 92);
  const noBonusSeverance = eligible ? Math.floor(noBonusAvgDaily * 30 * (serviceDays / 365)) : 0;
  const noBonusUnempDaily = Math.max(
    unemployment.lower,
    Math.min(unemployment.upper, Math.floor(noBonusAvgDaily * 0.6)),
  );

  return {
    year,
    salary2026,
    salary2027,
    salary,
    monthlyWage,
    threeMonthTotal: Math.floor(threeMonthTotal),
    avgDaily,
    serviceYears: serviceDays / 365,
    eligible,
    severance,
    unemployment,
    mealBenefit,
    bonusEffectSeverance: severance - noBonusSeverance,
    bonusEffectDailyUnemp: unemployment.daily - noBonusUnempDaily,
    bonusEffectTotalUnemp: (unemployment.daily - noBonusUnempDaily) * unemployment.days,
  };
}

/* ---------- 2027 공휴일·연차 최장 연휴 탐색 ---------- */
/**
 * 2027-01-01 ~ 2027-12-31 (또는 2028-01-03까지 연말 연결) 안에서
 * 연차 n일 이하로 만들 수 있는 가장 긴 연속 휴일 구간을 찾는다.
 * @param {number} leaveDays 사용할 연차 일수
 * @param {Array<{date:string}>} holidays 휴일 목록
 */
export function bestLeavePlan(leaveDays, holidays, searchEnd = '2028-01-03') {
  const holidaySet = new Set(holidays.map((h) => h.date));
  const start = parseDate('2027-01-01');
  const end = parseDate(searchEnd);
  const totalDays = Math.round((end - start) / 86400000) + 1;
  const isOff = (i) => {
    const d = new Date(start.getTime() + i * 86400000);
    const dow = d.getUTCDay();
    const iso = d.toISOString().slice(0, 10);
    return dow === 0 || dow === 6 || holidaySet.has(iso);
  };
  const limit = Math.max(0, Math.floor(leaveDays));
  let best = { startIdx: 0, endIdx: 0, days: 0, leave: 0, leaveDates: [] };
  for (let s = 0; s < totalDays; s++) {
    let used = 0;
    const leaveList = [];
    for (let e = s; e < totalDays; e++) {
      if (!isOff(e)) {
        if (used === limit) break;
        used++;
        leaveList.push(new Date(start.getTime() + e * 86400000).toISOString().slice(0, 10));
      }
      const len = e - s + 1;
      if (
        len > best.days ||
        (len === best.days && used < best.leave) ||
        (len === best.days && used === best.leave && s < best.startIdx)
      ) {
        best = { startIdx: s, endIdx: e, days: len, leave: used, leaveDates: leaveList.slice() };
      }
    }
  }
  return {
    start: new Date(start.getTime() + best.startIdx * 86400000).toISOString().slice(0, 10),
    end: new Date(start.getTime() + best.endIdx * 86400000).toISOString().slice(0, 10),
    days: best.days,
    leave: best.leave,
    leaveDates: best.leaveDates,
  };
}

/* ---------- 표시용 포맷 ---------- */
export function won(n) {
  return Math.round(n || 0).toLocaleString('ko-KR') + '원';
}
export function wonShort(n) {
  const v = Math.round(n || 0);
  if (Math.abs(v) >= 100000000) {
    const eok = Math.floor(Math.abs(v) / 100000000);
    const man = Math.floor((Math.abs(v) % 100000000) / 10000);
    return (v < 0 ? '-' : '') + eok + '억' + (man ? ' ' + man.toLocaleString('ko-KR') + '만' : '') + '원';
  }
  if (Math.abs(v) >= 10000) {
    return (v < 0 ? '-' : '') + Math.round(Math.abs(v) / 10000).toLocaleString('ko-KR') + '만원';
  }
  return v.toLocaleString('ko-KR') + '원';
}
