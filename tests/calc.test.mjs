/**
 * 직장인 돈 계산소 — 계산 로직 단위 테스트 (외부 라이브러리 0)
 * 실행: node tests/calc.test.mjs
 *
 * 기준값의 출처:
 *  - 2026년 실수령액: 기존 modumoai.com/calc/salary (2026-12-21 검증, payroll-2026.json) 및
 *    IndieIndex 8곳 실측(2026-11-09, 사람인·한눈계산기 기준값)과 대조
 *  - 2027년 실수령액: 2027 확정 요율(국민연금 5.0%·건강보험 3.595%·장기요양 13.90%·고용보험 1.0%)로
 *    같은 식에 넣은 값. toollist.net 2027 비교표(2026-12-15 확인, 고용보험 인상안 포함)와 일치
 *  - 실업급여: 2026 하한 66,048원·상한 68,100원 / 2027 하한 68,480원·상한(연동 103%) 70,534원
 *  - 주휴수당: 2027 최저시급 10,700원 × 8시간 = 85,600원 (주 40시간)
 */
import assert from 'node:assert/strict';
import {
  calcSalary,
  compareSalary,
  incomeTax,
  findAnnualForNet,
  calcRaise,
  calcSeverance,
  calcUnemployment,
  calcWeekly,
  calcExitSimulator,
  bestLeavePlan,
  benefitDays,
} from '../assets/calc.js';
import { HOLIDAYS_2027, RATES, RATE_ROWS, LONG_WEEKENDS_2027, BEST_LEAVE_COMBOS_2027 } from '../assets/rates.js';

let passed = 0;
const failures = [];
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (e) {
    failures.push({ name, error: e });
    console.log('  ✗ ' + name + ' — ' + e.message);
  }
}
function eq(actual, expected, msg = '') {
  assert.equal(actual, expected, `${msg} expected ${expected}, got ${actual}`);
}
function section(title) {
  console.log('\n■ ' + title);
}

/* ============================================================
 * 1. 공식 요율 데이터 (2026-12-30 확인)
 * ============================================================ */
section('1. 공식 요율 데이터');
test('2026 최저임금 10,320원 / 월 2,156,880원', () => {
  eq(RATES[2026].minWage, 10320);
  eq(RATES[2026].minWageMonthly, 2156880);
});
test('2027 최저임금 10,700원 / 월 2,236,300원 (고시 제2026-60호)', () => {
  eq(RATES[2027].minWage, 10700);
  eq(RATES[2027].minWageMonthly, 2236300);
  eq(RATES[2027].minWage * 209, 2236300);
});
test('국민연금 근로자 부담 2026 4.75% → 2027 5.0% (총 9.5→10%)', () => {
  eq(RATES[2026].pension.employee, 4.75);
  eq(RATES[2027].pension.employee, 5.0);
  eq(RATES[2027].pension.total, 10.0);
});
test('건강보험 7.19% 동결, 장기요양 13.14% → 13.90%', () => {
  eq(RATES[2026].health.rate, 7.19);
  eq(RATES[2027].health.rate, 7.19);
  eq(RATES[2026].care.ratioToHealth, 13.14);
  eq(RATES[2027].care.ratioToHealth, 13.9);
  eq(RATES[2027].care.rate, 0.9994);
});
test('고용보험 실업급여 근로자 0.9% → 1.0% (2027-01-01 시행령)', () => {
  eq(RATES[2026].employment.employee, 0.9);
  eq(RATES[2027].employment.employee, 1.0);
  eq(RATES[2027].employment.total, 2.0);
});
test('건강보험 상한 2026 9,183,480 → 2027 9,431,580 (고시 제2026-280호)', () => {
  eq(RATES[2026].health.capTotal, 9183480);
  eq(RATES[2027].health.capTotal, 9431580);
  eq(RATES[2027].health.floorTotal, 20160);
});
test('국민연금 기준소득월액 41만~659만 (2026.7~2027.6)', () => {
  eq(RATES[2027].pension.minBase, 410000);
  eq(RATES[2027].pension.maxBase, 6590000);
});
test('실업급여 하한·상한: 2026 66,048~68,100 / 2027 68,480~70,534', () => {
  eq(RATES[2026].unemployment.lower8, 66048);
  eq(RATES[2026].unemployment.upper, 68100);
  eq(RATES[2027].unemployment.lower8, 10700 * 8 * 0.8);
  eq(RATES[2027].unemployment.upper, Math.floor(68480 * 1.03));
});
test('2027 식대 비과세 기본값은 현행 20만 원, 정부 발표안 25만 원 별도 표시', () => {
  eq(RATES[2026].mealNontax, 200000);
  eq(RATES[2027].mealNontax, 200000);
  eq(RATES[2027].mealNontaxProposed, 250000);
});
test('고용보험 1.0% 상태 표기는 의결(시행 2027-01-01·공포 전)', () => {
  const row = RATE_ROWS.find((x) => x.group === '고용보험');
  eq(row.status, '의결(시행 2027-01-01·공포 전)');
  eq(row.statusTone, 'warn');
});

/* ============================================================
 * 2. 연봉 실수령액 — 대표 연봉 4개
 * ============================================================ */
section('2. 연봉 실수령액 (본인 1명, 식대 비과세 월 20만, 퇴직금 별도)');
const CASES = [
  { annual: 30000000, net2026: 2244440, net2027: 2235760, diff: -8680 },
  { annual: 40000000, net2026: 2935813, net2027: 2923983, diff: -11830 },
  { annual: 50000000, net2026: 3571586, net2027: 3556606, diff: -14980 },
  { annual: 70000000, net2026: 4821313, net2027: 4800043, diff: -21270 },
  { annual: 100000000, net2026: 6530923, net2027: 6504083, diff: -26840 },
];
for (const c of CASES) {
  test(`연봉 ${c.annual / 10000}만 — 2026 ${c.net2026.toLocaleString()}원 / 2027 ${c.net2027.toLocaleString()}원 (${c.diff.toLocaleString()})`, () => {
    const cmp = compareSalary({ annual: c.annual, nontax: 200000, family: 1, kids: 0 });
    eq(cmp.y2026.net, c.net2026, '2026');
    eq(cmp.y2027.net, c.net2027, '2027');
    eq(cmp.diffMonthly, c.diff, '월 차이');
    eq(cmp.diffAnnual, c.diff * 12, '연 차이');
  });
}
test('연봉 5,000만 — 4대보험·세금 항목 (2026)', () => {
  const r = calcSalary({ annual: 50000000, nontax: 200000, family: 1, kids: 0 }, 2026);
  eq(r.monthlyGross, 4166666);
  eq(r.taxable, 3966666);
  eq(r.pensionBase, 3966000);
  eq(r.pension, 188380);
  eq(r.health, 142600);
  eq(r.care, 18730);
  eq(r.employment, 35690);
  eq(r.incomeTax, 190620);
  eq(r.localTax, 19060);
  eq(r.deductions, 595080);
  eq(r.net, 3571586);
});
test('연봉 5,000만 — 2027 항목 (국민연금 +9,920, 장기요양 +1,090, 고용보험 +3,970)', () => {
  const a = calcSalary({ annual: 50000000, nontax: 200000 }, 2026);
  const b = calcSalary({ annual: 50000000, nontax: 200000 }, 2027);
  eq(b.pension - a.pension, 9920);
  eq(b.care - a.care, 1090);
  eq(b.employment - a.employment, 3970);
  eq(b.health, a.health);
  eq(b.incomeTax, a.incomeTax);
  eq((b.pension - a.pension) + (b.care - a.care) + (b.employment - a.employment), 14980);
  eq(b.net - a.net, -14980);
});
test('연봉 1억 — 국민연금 상한 659만 원 적용 (313,020 → 329,500)', () => {
  const a = calcSalary({ annual: 100000000, nontax: 200000 }, 2026);
  const b = calcSalary({ annual: 100000000, nontax: 200000 }, 2027);
  eq(a.pensionBase, 6590000);
  eq(a.pension, 313020);
  eq(b.pensionBase, 6590000);
  eq(b.pension, 329500);
});
test('부양가족·자녀: 5,000만·가족 3명·8~20세 자녀 1명 → 소득세 83,870원 (2026 표)', () => {
  eq(incomeTax(3966666, 3, 1), 83870);
  eq(incomeTax(3966666, 1, 0), 190620);
  eq(incomeTax(3966666, 3, 0), 104700);
});
test('부양가족 수별 소득세 (4,000만, 2026 표)', () => {
  eq(incomeTax(3133333, 1, 0), 84620);
  eq(incomeTax(3133333, 2, 0), 67120);
  eq(incomeTax(3133333, 3, 0), 35900);
  eq(incomeTax(3133333, 4, 0), 30650);
});
test('과세 소득이 간이세액표 시작(770만 원 미만)이면 소득세 0', () => {
  eq(incomeTax(500000, 1, 0), 0);
});
test('식대 비과세 25만 원(2027 정부안) 반영 시 실수령액 증가', () => {
  const base = calcSalary({ annual: 50000000, nontax: 200000, family: 1, kids: 0 }, 2027);
  const plus = calcSalary({ annual: 50000000, nontax: 250000, family: 1, kids: 0 }, 2027);
  assert.ok(plus.net > base.net, '25만 원 비과세면 실수령액이 늘어야 함');
  // 5만 원 추가 비과세가 전부 소득세 절감은 아님 — 소액(수천 원~1만 원대)이면 정상
  assert.ok(plus.net - base.net > 0 && plus.net - base.net < 50000);
});

/* ============================================================
 * 3. 목표 실수령 역산·인상률
 * ============================================================ */
section('3. 목표 실수령 역산·연봉 인상률');
test('목표 월 실수령 300만 원 → 필요 연봉 (2027) 역산 결과가 300만 원 이상·최소', () => {
  const r = findAnnualForNet(3000000, { nontax: 200000, family: 1, kids: 0 }, 2027);
  assert.ok(r.result.net >= 3000000, '목표 이상이어야 함');
  eq(r.roundedAnnual % 10000, 0);
  const lower = calcSalary({ annual: r.roundedAnnual - 10000, nontax: 200000, family: 1, kids: 0 }, 2027);
  assert.ok(lower.net < 3000000, '1만 원 적으면 목표 미달이어야 함');
});
test('목표 월 실수령 400만 원 → 필요 연봉 (2027) 역산', () => {
  const r = findAnnualForNet(4000000, { nontax: 200000, family: 1, kids: 0 }, 2027);
  assert.ok(r.result.net >= 4000000);
  const lower = calcSalary({ annual: r.roundedAnnual - 10000, nontax: 200000, family: 1, kids: 0 }, 2027);
  assert.ok(lower.net < 4000000);
  assert.ok(r.roundedAnnual > 50000000 && r.roundedAnnual < 70000000);
});
test('연봉 4,000만 → 5,000만: 인상률 25%, 월 실수령 증가액 = 두 실수령 차이', () => {
  const r = calcRaise(40000000, 50000000, { nontax: 200000 }, 2027);
  eq(r.raiseAmount, 10000000);
  eq(r.raisePct, 0.25);
  eq(r.diffMonthlyNet, 3556606 - 2923983);
});
test('목표 실수령 0원 → 연봉 0', () => {
  const r = findAnnualForNet(0, { nontax: 200000 }, 2027);
  eq(r.roundedAnnual, 0);
});
test('목표 실수령 300만 원(2026) 역산 = 40,960,000원 — reverse FAQ 값', () => {
  const r = findAnnualForNet(3000000, { nontax: 200000, family: 1, kids: 0 }, 2026);
  eq(r.roundedAnnual, 40960000);
});

/* ============================================================
 * 4. 퇴직금
 * ============================================================ */
section('4. 퇴직금');
test('2023-01-01 입사 ~ 2024-01-01 퇴직(365일), 월급 300만: 3개월 92일·평균임금 97,826·퇴직금 2,934,780원', () => {
  const r = calcSeverance({ startDate: '2023-01-01', endDate: '2024-01-01', monthlyWage: 3000000 });
  eq(r.serviceDays, 365);
  eq(r.periodDays, 92);
  eq(r.threeMonthTotal, 9000000);
  eq(r.avgDailyWage, 97826);
  eq(r.severance, Math.floor(97826 * 30 * (365 / 365)));
  eq(r.severance, 2934780);
});
test('재직일수 = 퇴직일 − 입사일 (2023-01-01 입사, 2023-12-31 마지막 근무 → 2024-01-01 퇴직 = 365일)', () => {
  const r = calcSeverance({ startDate: '2023-01-01', endDate: '2024-01-01', monthlyWage: 3000000 });
  eq(r.serviceDays, 365);
});
test('2023-01-01 ~ 2023-12-31(364일)은 1년 미만으로 0원', () => {
  const r = calcSeverance({ startDate: '2023-01-01', endDate: '2023-12-31', monthlyWage: 3000000 });
  eq(r.serviceDays, 364);
  eq(r.eligible, false);
  eq(r.severance, 0);
});
test('재직 1년 미만은 법정 퇴직금 0원', () => {
  const r = calcSeverance({ startDate: '2026-01-01', endDate: '2026-10-01', monthlyWage: 3000000 });
  eq(r.eligible, false);
  eq(r.severance, 0);
});
test('상여·연차수당 반영: 3개월 임금총액에 3/12 가산', () => {
  const r = calcSeverance({
    startDate: '2022-01-01',
    endDate: '2027-01-01',
    monthlyWage: 3000000,
    annualBonus: 6000000,
    annualLeaveAllowance: 500000,
  });
  eq(r.serviceDays, 1826);
  eq(r.periodDays, 92);
  eq(r.threeMonthTotal, 3000000 * 3 + 1500000 + 125000);
  eq(r.avgDailyWage, Math.floor(10625000 / 92));
  eq(r.severance, Math.floor(Math.floor(10625000 / 92) * 30 * (1826 / 365)));
});
test('하루 평균임금 직접 입력 모드', () => {
  const r = calcSeverance({
    startDate: '2023-01-01',
    endDate: '2024-01-01',
    monthlyWage: 0,
    avgDailyWage: 100000,
  });
  eq(r.serviceDays, 365);
  eq(r.avgDailyWage, 100000);
  eq(r.severance, 3000000);
});
test('퇴직소득세: 20년·큰 퇴직금이면 세금 > 0, 세후 < 세전', () => {
  const big = calcSeverance({ startDate: '2007-01-01', endDate: '2027-01-01', avgDailyWage: 500000 });
  assert.ok(big.tax.total > 0, '큰 퇴직금은 퇴직소득세가 0보다 커야 함');
  eq(big.afterTax, big.severance - big.tax.total);
  assert.ok(big.afterTax < big.severance);
});

/* ============================================================
 * 5. 실업급여(구직급여)
 * ============================================================ */
section('5. 실업급여(구직급여)');
test('2027·35세·가입 36개월·8시간·3개월 900만: 하한 적용 68,480원 × 180일 = 12,326,400원', () => {
  const r = calcUnemployment({
    year: 2027,
    age: 35,
    insuredMonths: 36,
    dailyHours: 8,
    last3mTotal: 9000000,
    last3mDays: 92,
  });
  eq(r.baseDaily, 97826);
  eq(r.sixty, 58695);
  eq(r.lower, 68480);
  eq(r.upper, 70534);
  eq(r.daily, 68480);
  eq(r.bound, 'lower');
  eq(r.days, 180);
  eq(r.total, 12326400);
});
test('2026 같은 조건: 하한 66,048원 × 180일 = 11,888,640원', () => {
  const r = calcUnemployment({
    year: 2026,
    age: 35,
    insuredMonths: 36,
    dailyHours: 8,
    last3mTotal: 9000000,
    last3mDays: 92,
  });
  eq(r.daily, 66048);
  eq(r.total, 11888640);
});
test('2027 고소득: 상한 70,534원 적용 (60% 195,651원 → 상한)', () => {
  const r = calcUnemployment({
    year: 2027,
    age: 52,
    insuredMonths: 24,
    dailyHours: 8,
    last3mTotal: 30000000,
    last3mDays: 92,
  });
  eq(r.daily, 70534);
  eq(r.bound, 'upper');
  eq(r.days, 180); // 50세 이상·1~3년
});
test('단시간 4시간: 하한 34,240원, 60% 58,695원이면 58,695원', () => {
  const r = calcUnemployment({
    year: 2027,
    age: 30,
    insuredMonths: 10,
    dailyHours: 4,
    last3mTotal: 9000000,
    last3mDays: 92,
  });
  eq(r.lower, 34240);
  eq(r.daily, 58695);
  eq(r.days, 120);
});
test('소정급여일수 표 (50세 미만 / 50세 이상·장애인)', () => {
  eq(benefitDays(6, 30), 120);
  eq(benefitDays(24, 30), 150);
  eq(benefitDays(24, 55), 180);
  eq(benefitDays(48, 30), 180);
  eq(benefitDays(48, 55), 210);
  eq(benefitDays(84, 30), 210);
  eq(benefitDays(84, 55), 240);
  eq(benefitDays(120, 30), 240);
  eq(benefitDays(120, 55), 270);
  eq(benefitDays(18, 30, true), 180); // 장애인은 나이와 무관하게 50세 이상 칸
});

/* ============================================================
 * 6. 시급·주휴수당
 * ============================================================ */
section('6. 시급·주휴수당');
test('2027 최저시급 10,700원·8시간·주 5일: 주휴 85,600원, 주급 513,600원', () => {
  const r = calcWeekly({ hourly: 10700, hoursPerDay: 8, daysPerWeek: 5, year: 2027 });
  eq(r.weeklyHours, 40);
  eq(r.eligible, true);
  eq(r.holidayHours, 8);
  eq(r.weeklyHolidayPay, 85600);
  eq(r.weeklyWorkPay, 428000);
  eq(r.weeklyTotal, 513600);
  eq(r.monthlyTotal, Math.round((513600 * 365) / 84));
  eq(r.belowMinWage, false);
});
test('주 15시간 미만은 주휴수당 없음', () => {
  const r = calcWeekly({ hourly: 10700, hoursPerDay: 4, daysPerWeek: 3, year: 2027 });
  eq(r.weeklyHours, 12);
  eq(r.eligible, false);
  eq(r.weeklyHolidayPay, 0);
});
test('주 20시간(월~금 4시간): 주휴 4시간 = 42,800원', () => {
  const r = calcWeekly({ hourly: 10700, hoursPerDay: 4, daysPerWeek: 5, year: 2027 });
  eq(r.holidayHours, 4);
  eq(r.weeklyHolidayPay, 42800);
  eq(r.weeklyTotal, 20 * 10700 + 42800);
});
test('2027 최저시급 미달 경고', () => {
  const r = calcWeekly({ hourly: 10320, hoursPerDay: 8, daysPerWeek: 5, year: 2027 });
  eq(r.belowMinWage, true);
  eq(r.minWageGap, 380);
});

/* ============================================================
 * 7. 퇴사·이직 한 방 시뮬레이터
 * ============================================================ */
section('7. 퇴사·이직 한 방 시뮬레이터');
test('연봉 5,000만·근속 5년·35세·2027: 실수령·퇴직금·실업급여·식대 절세액이 한 번에 계산', () => {
  const s = calcExitSimulator({
    annual: 50000000,
    serviceMonths: 60,
    age: 35,
    year: 2027,
    nontax: 200000,
    annualBonus: 0,
  });
  eq(s.salary.net, 3556606);
  eq(s.salary2026.net, 3571586);
  eq(s.monthlyWage, 4166666);
  eq(s.eligible, true);
  // 평균임금: (4,166,666×3)/92 = 135,869 → 퇴직금 = ×30×5년 = 20,380,350
  eq(s.avgDaily, Math.floor((4166666 * 3) / 92));
  eq(s.severance, Math.floor(s.avgDaily * 30 * (1825 / 365)));
  eq(s.severance, 20380350);
  assert.ok(s.severance > 20000000 && s.severance < 21000000);
  assert.ok(s.unemployment.daily >= 68480);
  assert.ok(s.unemployment.total > 10000000);
  assert.ok(s.mealBenefit > 0, '식대 비과세 절세 효과가 계산되어야 함');
});
test('상여금이 있으면 퇴직금·실업급여 기초가 올라간다', () => {
  const base = calcExitSimulator({ annual: 50000000, serviceMonths: 60, age: 40, year: 2027, annualBonus: 0 });
  const withBonus = calcExitSimulator({
    annual: 50000000,
    serviceMonths: 60,
    age: 40,
    year: 2027,
    annualBonus: 10000000,
  });
  assert.ok(withBonus.severance > base.severance);
  assert.ok(withBonus.bonusEffectSeverance > 0);
  assert.ok(withBonus.unemployment.daily >= base.unemployment.daily);
});

/* ============================================================
 * 8. 2027 공휴일·연차
 * ============================================================ */
section('8. 2027 공휴일·연차 꿀조합');
test('2027 공휴일 24일(대체공휴일 7일 포함) — 월력요항', () => {
  eq(HOLIDAYS_2027.length, 24);
  eq(HOLIDAYS_2027.filter((h) => h.type === 'substitute').length, 7);
  for (const d of ['2027-02-09', '2027-05-03', '2027-07-19', '2027-08-16', '2027-10-04', '2027-10-11', '2027-12-27']) {
    assert.ok(HOLIDAYS_2027.some((h) => h.date === d && h.type === 'substitute'), d + ' 대체공휴일');
  }
});
test('3일 이상 연휴 10번 — 월력요항과 일치', () => {
  eq(LONG_WEEKENDS_2027.length, 10);
  const seollal = LONG_WEEKENDS_2027.find((x) => x.name === '설날');
  eq(seollal.start, '2027-02-06');
  eq(seollal.end, '2027-02-09');
  eq(seollal.days, 4);
});
test('연차 2일 → 최장 9일 연휴 (추석 9/11~9/19, 연차 9/13·9/17)', () => {
  const r = bestLeavePlan(2, HOLIDAYS_2027);
  eq(r.days, 9);
  eq(r.start, '2027-09-11');
  eq(r.end, '2027-09-19');
  eq(r.leave, 2);
  eq(JSON.stringify(r.leaveDates), JSON.stringify(['2027-09-13', '2027-09-17']));
});
test('연차 0일 → 4일 연휴 (설날 2/6~2/9)', () => {
  const r = bestLeavePlan(0, HOLIDAYS_2027);
  eq(r.days, 4);
  eq(r.start, '2027-02-06');
  eq(r.end, '2027-02-09');
});
test('연차 5일 → 12일 이상 연휴, 추천 조합 6개 모두 휴일 포함', () => {
  const r = bestLeavePlan(5, HOLIDAYS_2027);
  assert.ok(r.days >= 12, '5일이면 12일 이상 가능해야 함');
  assert.ok(r.leave <= 5);
  assert.ok(BEST_LEAVE_COMBOS_2027.length >= 6);
});
test('연차 2일 최장 연휴는 추천 조합 1번(추석 앞뒤 붙이기)과 100% 일치', () => {
  const r = bestLeavePlan(2, HOLIDAYS_2027);
  const c = BEST_LEAVE_COMBOS_2027[0];
  eq(c.name, '추석 앞뒤 붙이기');
  eq(c.start, r.start);
  eq(c.end, r.end);
  eq(c.days, r.days);
  eq(c.leave, r.leave);
  eq(JSON.stringify(c.leaveDates), JSON.stringify(r.leaveDates));
});
test('추천 조합 7개 모두 실제 달력과 일치 (일수·연차 날짜 자동 계산)', () => {
  const holidaySet = new Set(HOLIDAYS_2027.map((h) => h.date));
  const off = (iso) => {
    const d = new Date(iso + 'T00:00:00Z').getUTCDay();
    return d === 0 || d === 6 || holidaySet.has(iso);
  };
  eq(BEST_LEAVE_COMBOS_2027.length, 7);
  for (const c of BEST_LEAVE_COMBOS_2027) {
    const span = Math.round((Date.parse(c.end + 'T00:00:00Z') - Date.parse(c.start + 'T00:00:00Z')) / 86400000) + 1;
    eq(c.days, span, c.name + ' 일수');
    const expected = [];
    for (let t = Date.parse(c.start + 'T00:00:00Z'); t <= Date.parse(c.end + 'T00:00:00Z'); t += 86400000) {
      const iso = new Date(t).toISOString().slice(0, 10);
      if (!off(iso)) expected.push(iso);
    }
    eq(JSON.stringify(c.leaveDates), JSON.stringify(expected), c.name + ' 연차 날짜');
    eq(c.leave, c.leaveDates.length, c.name + ' 연차 일수');
    assert.ok(HOLIDAYS_2027.some((h) => h.date >= c.start && h.date <= c.end), c.name + ' 구간 안에 공휴일 포함');
  }
});
test('광복절 조합 8/13~8/22 · 10일 · 연차 5일 (8/13·8/17~8/20)', () => {
  const c = BEST_LEAVE_COMBOS_2027.find((x) => x.name === '광복절 앞뒤 붙이기');
  eq(c.start, '2027-08-13');
  eq(c.end, '2027-08-22');
  eq(c.days, 10);
  eq(c.leave, 5);
  eq(JSON.stringify(c.leaveDates), JSON.stringify(['2027-08-13', '2027-08-17', '2027-08-18', '2027-08-19', '2027-08-20']));
});
test('연말 성탄 조합 12/25~2028-01-03 · 10일 · 연차 5일 (12/28~12/31·1/3)', () => {
  const c = BEST_LEAVE_COMBOS_2027.find((x) => x.name === '연말 성탄·연말정산 사이');
  eq(c.start, '2027-12-25');
  eq(c.end, '2028-01-03');
  eq(c.days, 10);
  eq(c.leave, 5);
  eq(JSON.stringify(c.leaveDates), JSON.stringify(['2027-12-28', '2027-12-29', '2027-12-30', '2027-12-31', '2028-01-03']));
});
test('설날 앞 4일 조합 2/2~2/9 · 8일 · 연차 4일 (2/2~2/5)', () => {
  const c = BEST_LEAVE_COMBOS_2027.find((x) => x.name === '설날 앞 4일 붙이기');
  eq(c.start, '2027-02-02');
  eq(c.end, '2027-02-09');
  eq(c.days, 8);
  eq(c.leave, 4);
});

/* ============================================================
 * 결과
 * ============================================================ */
console.log(`\n──────────────────────────────────────────────`);
console.log(`총 ${passed + failures.length}개 테스트 · 통과 ${passed} · 실패 ${failures.length}`);
if (failures.length) {
  for (const f of failures) console.error('\nFAIL:', f.name, '\n', f.error);
  process.exit(1);
}
console.log('모든 테스트 통과 ✅');
