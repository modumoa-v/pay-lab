/**
 * 직장인 돈 계산소 — 2026·2027 공식 요율 데이터
 * 확인 기준일: 2026-12-30 (KST)
 * 각 값의 확정 상태(status)와 출처(source)를 함께 둔다.
 * 숫자를 바꿀 때는 출처·확인일·상태도 같이 고칠 것.
 */
export const CHECKED_AT = '2026-12-30';

export const RATES = {
  2026: {
    year: 2026,
    label: '2026년',
    minWage: 10320,
    minWageMonthly: 2156880,
    minWageMonthlyHours: 209,
    pension: {
      total: 9.5,
      employee: 4.75,
      employer: 4.75,
      minBase: 410000,
      maxBase: 6590000,
      basePeriod: '2026.7.1.~2027.6.30.',
    },
    health: {
      rate: 7.19,
      employee: 3.595,
      employer: 3.595,
      capTotal: 9183480,
      floorTotal: 20160,
    },
    care: {
      rate: 0.9448,
      ratioToHealth: 13.14,
    },
    employment: {
      total: 1.8,
      employee: 0.9,
      employer: 0.9,
      employerStabilityMin: 0.25,
      employerStabilityMax: 0.85,
    },
    industrialAccident: {
      avg: 1.47,
      note: '2026년 고시 평균(업종 1.41% + 출퇴근재해 0.06%)',
    },
    mealNontax: 200000,
    localTaxPct: 10,
    taxTable: '2026-02-27 개정 간이세액표',
    taxTableProvisional: false,
    unemployment: {
      lower8: 66048, // 10,320 × 8h × 80%
      upper: 68100,
      baseCap: 113500,
      upperStatus: '확정',
    },
  },
  2027: {
    year: 2027,
    label: '2027년',
    minWage: 10700,
    minWageMonthly: 2236300,
    minWageMonthlyHours: 209,
    pension: {
      total: 10.0,
      employee: 5.0,
      employer: 5.0,
      minBase: 410000,
      maxBase: 6590000,
      basePeriod: '2026.7.1.~2027.6.30. (2027.7.1. 이후 상·하한은 2027.3.31. 고시 예정 — 미고시)',
    },
    health: {
      rate: 7.19,
      employee: 3.595,
      employer: 3.595,
      capTotal: 9431580,
      floorTotal: 20160,
    },
    care: {
      rate: 0.9994,
      ratioToHealth: 13.90,
    },
    employment: {
      total: 2.0,
      employee: 1.0,
      employer: 1.0,
      employerStabilityMin: 0.25,
      employerStabilityMax: 0.85,
    },
    industrialAccident: {
      avg: 1.47,
      note: '2027년 고시안 행정예고(2026-12-18, 평균 1.47% 동결) — 최종 고시 전',
    },
    mealNontax: 200000, // 2027년 지급분 25만 원 정부 발표(2026-12-29) — 소득세법 개정 전이라 현행 20만 원을 기본값으로 둔다.
    mealNontaxProposed: 250000,
    localTaxPct: 10,
    taxTable: '2026-02-27 개정 간이세액표 (2027년 개정표 미고시)',
    taxTableProvisional: true,
    unemployment: {
      lower8: 68480, // 10,700 × 8h × 80%
      upper: 70534, // 하한 68,480 × 103% 연동 (계산값). 시행령 공포본 금액 확인 필요.
      upperStatus: '확정 방식(의결) · 금액은 계산값',
      baseCap: null,
    },
  },
};

/** 요율표 페이지에 그대로 뿌리는 항목별 기준 (상태 배지·근거 링크 포함) */
export const RATE_ROWS = [
  {
    group: '최저임금',
    item: '시간급',
    value2026: '10,320원',
    value2027: '10,700원 (+3.7%)',
    status: '확정',
    statusTone: 'ok',
    basis: '고용노동부고시 제2025-47호(2025-08-05) / 제2026-60호(2026-08-05)',
    url: 'https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000283564',
    note: '2027년 월 환산액 2,236,300원(주 40시간·209시간)',
  },
  {
    group: '최저임금',
    item: '월 환산액 (209시간)',
    value2026: '2,156,880원',
    value2027: '2,236,300원',
    status: '확정',
    statusTone: 'ok',
    basis: '최저임금위원회 연도별 결정현황·2027년 고시',
    url: 'http://minimumwage.go.kr/minWage/policy/decisionMain.do',
    note: '인상액 +79,420원',
  },
  {
    group: '국민연금',
    item: '보험료율 (전체 / 근로자)',
    value2026: '9.5% / 4.75%',
    value2027: '10.0% / 5.0%',
    status: '확정(법률)',
    statusTone: 'ok',
    basis: '국민연금법 법률 제20903호(2025-04-02 공포) 부칙 제4조 — 2027년 1만분의 500',
    url: 'https://www.law.go.kr/LSW/lsRvsDocInfoR.do?lsiSeq=270511',
    note: '2026~2032년 매년 0.5%p 인상, 2033년 13%',
  },
  {
    group: '국민연금',
    item: '기준소득월액 하·상한',
    value2026: '41만 ~ 659만 원',
    value2027: '41만 ~ 659만 원 (1~6월) / 7월 이후 미고시',
    status: '2026.7~2027.6 확정 · 2027.7~ 미고시',
    statusTone: 'warn',
    basis: '보건복지부 고시(2026년도 기준소득월액)·4대사회보험 정보연계센터',
    url: 'https://www.4insure.or.kr/pbiz/feii/inscIntroView.do',
    note: '매년 3월 31일까지 고시, 7월 1일부터 1년간 적용',
  },
  {
    group: '건강보험',
    item: '보험료율 (전체 / 근로자)',
    value2026: '7.19% / 3.595%',
    value2027: '7.19% / 3.595% (동결)',
    status: '확정(의결·공단 고지)',
    statusTone: 'ok',
    basis: '2026년 제15차 건강보험정책심의위원회 의결(2026-09-08) · 국민건강보험공단 2027년도 보험료율 안내',
    url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148971474',
    note: '지역가입자 재산 부과점수당 211.5원 동결',
  },
  {
    group: '건강보험',
    item: '보수월액보험료 상한 / 하한 (노사 합산)',
    value2026: '9,183,480원 / 20,160원',
    value2027: '9,431,580원 / 20,160원',
    status: '확정(고시)',
    statusTone: 'ok',
    basis: '보건복지부 고시 제2026-280호(2026-12-28) 「월별 건강보험료액의 상한과 하한에 관한 고시」',
    url: 'https://longevityjournalkorea.com/news/364-health-insurance-premium-monthly-cap-2027',
    note: '근로자 본인 몫은 절반(2027년 상한 4,715,790원·하한 10,080원)',
  },
  {
    group: '장기요양',
    item: '보험료율 (소득 대비 / 건강보험료 대비)',
    value2026: '0.9448% / 13.14%',
    value2027: '0.9994% / 13.90%',
    status: '확정(시행령 공포)',
    statusTone: 'ok',
    basis: '노인장기요양보험법 시행령 대통령령 제37003호(2026-12-29 공포, 2027-01-01 시행) 제4조',
    url: 'https://www.law.go.kr/LSW/lsLinkProc.do?efYd=20270101&joNo=000400&lsNm=%EB%85%B8%EC%9D%B8%EC%9E%A5%EA%B8%B0%EC%9A%94%EC%96%91%EB%B3%B4%ED%97%98%EB%B2%95+%EC%8B%9C%ED%96%89%EB%A0%B9&mode=11',
    note: '근로자는 건강보험료의 절반에 다시 13.90%를 곱해 부담',
  },
  {
    group: '고용보험',
    item: '실업급여 보험료율 (전체 / 근로자)',
    value2026: '1.8% / 0.9%',
    value2027: '2.0% / 1.0%',
    status: '의결(시행 2027-01-01·공포 전)',
    statusTone: 'warn',
    basis: '고용보험법 시행령 개정안 국무회의 의결(2026-12-29, 시행 2027-01-01) · 고용노동부 보도자료 — 공포 전',
    url: 'https://moel.go.kr/news/enews/report/enewsView.do?news_seq=20490',
    note: '근로자·사업주 각 0.1%p 인상. 시행령 공포본 확인 후 확정 전환. 고용안정·직업능력개발(사업주 0.25~0.85%)은 별도',
  },
  {
    group: '산재보험',
    item: '평균 요율 (사업주 전액)',
    value2026: '1.47%',
    value2027: '1.47% (고시안 동결)',
    status: '2027 고시안(행정예고)',
    statusTone: 'warn',
    basis: '고용노동부 공고 제2026-584호(2026-12-18) 「2027년도 사업종류별 산재보험료율」 고시안',
    url: 'https://moel.go.kr/info/lawinfo/lawmaking/view.do?bbs_seq=20261200937',
    note: '업종별 28개 요율 모두 2026년과 동일(업종 평균 1.41% + 출퇴근재해 0.06%)',
  },
  {
    group: '근로소득세',
    item: '근로소득 간이세액표',
    value2026: '2026-02-27 개정표',
    value2027: '2026-02-27 개정표 (2027년 개정표 미고시)',
    status: '2027 미고시',
    statusTone: 'warn',
    basis: '소득세법 시행령 [별표 2] 근로소득 간이세액표 <개정 2026. 2. 27.>',
    url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=164357181&bylClsCd=110201',
    note: '2027년 1~2월은 2026년 표 적용, 개정표는 통상 2월 말 고시·3월 급여부터 적용',
  },
  {
    group: '근로소득세',
    item: '8~20세 자녀 세액공제 (간이세액표 반영)',
    value2026: '1명 20,830원 / 2명 45,830원 / 3명 이상 +33,330원',
    value2027: '동일 (2026년 표 기준)',
    status: '2027 개정표 미고시',
    statusTone: 'warn',
    basis: '소득세법 시행령 [별표 2] 제3호',
    url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=164357181&bylClsCd=110201',
    note: '소득세 과표구간 하위 2구간 상향(2027 소득분)은 2026-12-29 정부 발표·법 개정 전',
  },
  {
    group: '비과세',
    item: '식대 비과세 한도 (월)',
    value2026: '20만 원',
    value2027: '20만 원 (현행) / 25만 원 정부 발표(법 개정 전)',
    status: '25만 원은 정부 발표(미확정)',
    statusTone: 'warn',
    basis: '소득세법 제12조 제3호 러목 · 정부 「월급방위대」 1호 과제 발표(2026-12-29)',
    url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148978926',
    note: '2027년 지급분부터 25만 원 적용 목표, 소득세법 개정안 국회 제출 예정',
  },
  {
    group: '실업급여(구직급여)',
    item: '1일 하한액 (8시간 기준)',
    value2026: '66,048원',
    value2027: '68,480원',
    status: '확정',
    statusTone: 'ok',
    basis: '고용보험법 제45조 제4항·제46조 · 2027년 최저임금 고시 제2026-60호',
    url: 'https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000283564',
    note: '이직일 당시 최저임금 × 1일 소정근로시간 × 80% (단시간은 시간 비례)',
  },
  {
    group: '실업급여(구직급여)',
    item: '1일 상한액',
    value2026: '68,100원',
    value2027: '70,534원 (하한의 103% 연동, 계산값)',
    status: '확정 방식(국무회의 의결) · 금액은 계산값',
    statusTone: 'warn',
    basis: '고용보험법 시행령 개정안 국무회의 의결(2026-12-29) — 상한액을 하한액의 103%에 연동',
    url: 'https://moel.go.kr/news/enews/report/enewsView.do?news_seq=20490',
    note: '68,480×103%=70,534.4원. 공포된 시행령 원문의 최종 금액 확인 필요',
  },
  {
    group: '실업급여(구직급여)',
    item: '소정급여일수',
    value2026: '120~270일',
    value2027: '120~270일 (동일)',
    status: '확정(법령 유지)',
    statusTone: 'ok',
    basis: '고용보험법 제50조·시행령 별표 1',
    url: 'https://www.law.go.kr/lsLinkProc.do?joNo=006800&lsClsCd=L&lsNm=%EA%B3%A0%EC%9A%A9%EB%B3%B4%ED%97%98%EB%B2%95+%EC%8B%9C%ED%96%89%EB%A0%B9&mode=11',
    note: '가입기간·나이(50세 이상·장애인)에 따라 120/150/180/210/240/270일',
  },
];

export const SOURCES = [
  {
    title: '2027년 적용 최저임금 고시 (고용노동부고시 제2026-60호)',
    org: '국가법령정보센터',
    url: 'https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000283564',
  },
  {
    title: '2026년 적용 최저임금 고시 (고용노동부고시 제2025-47호)',
    org: '국가법령정보센터',
    url: 'https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000262710&chrClsCd=010201',
  },
  {
    title: '국민연금법 [법률 제20903호, 2025-04-02] 부칙 제4조 — 2027년 5.0%',
    org: '국가법령정보센터',
    url: 'https://www.law.go.kr/LSW/lsRvsDocInfoR.do?lsiSeq=270511',
  },
  {
    title: '2027년도 건강보험료율 7.19% 동결 (2026-09-08 건정심)',
    org: '대한민국 정책브리핑',
    url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148971474',
  },
  {
    title: '노인장기요양보험법 시행령 제4조 (대통령령 제37003호, 2026-12-29 공포) — 100만분의 9,994',
    org: '국가법령정보센터',
    url: 'https://www.law.go.kr/LSW/lsLinkProc.do?efYd=20270101&joNo=000400&lsNm=%EB%85%B8%EC%9D%B8%EC%9E%A5%EA%B8%B0%EC%9A%94%EC%96%91%EB%B3%B4%ED%97%98%EB%B2%95+%EC%8B%9C%ED%96%89%EB%A0%B9&mode=11',
  },
  {
    title: '「고용보험법 시행령」 등 고용노동부 소관 시행령안 6건 국무회의 의결 (2026-12-29) — 실업급여 보험료율 2.0%, 상한 하한 연동 103%',
    org: '고용노동부 보도자료',
    url: 'https://moel.go.kr/news/enews/report/enewsView.do?news_seq=20490',
  },
  {
    title: '2027년도 사업종류별 산재보험료율 고시안 행정예고 (공고 제2026-584호, 2026-12-18)',
    org: '고용노동부',
    url: 'https://moel.go.kr/info/lawinfo/lawmaking/view.do?bbs_seq=20261200937',
  },
  {
    title: '소득세법 시행령 [별표 2] 근로소득 간이세액표 <개정 2026-02-27>',
    org: '국가법령정보센터',
    url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=164357181&bylClsCd=110201',
  },
  {
    title: '2027년도 건강보험료율·장기요양보험료율 안내 (건강보험료율 7.19% 동결, 장기요양 0.9994%)',
    org: '한국요양보호협회 공지(2026-12-16)',
    url: 'https://www.silvercare.org/info/notice_view.asp?b_idx=17458',
  },
  {
    title: '2027년 건강보험료 상한 고시 (보건복지부 고시 제2026-280호, 2026-12-28)',
    org: '롱제비티저널 보도',
    url: 'https://longevityjournalkorea.com/news/364-health-insurance-premium-monthly-cap-2027',
  },
  {
    title: '4대사회보험 정보연계센터 — 4대보험료 모의계산 (2026년 기준)',
    org: '4대사회보험 정보연계센터',
    url: 'https://www.4insure.or.kr/pbiz/ntcn/inscSmlCalcView.do',
  },
  {
    title: '2027년 적용 식대 비과세 25만 원·소득세 과표구간 상향 발표 (2026-12-29)',
    org: '대한민국 정책브리핑',
    url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148978926',
  },
  {
    title: '2027년 월력요항 (2026-06-29, 공휴일·대체공휴일·연휴)',
    org: '우주항공청 보도자료',
    url: 'https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=431',
  },
  {
    title: '2026년 기준 4대보험 요율 (국민연금공단 안내)',
    org: '국민연금공단',
    url: 'https://www.nps.or.kr/pnsinfo/ntpsklg/getOHAF0097M0.do',
  },
];

/** 2027년 공휴일·대체공휴일 — 우주항공청 「2027년 월력요항」(2026-06-29) + 관공서의 공휴일에 관한 규정 */
export const HOLIDAYS_2027 = [
  { date: '2027-01-01', name: '신정', type: 'holiday' },
  { date: '2027-02-06', name: '설날 연휴', type: 'holiday' },
  { date: '2027-02-07', name: '설날', type: 'holiday' },
  { date: '2027-02-08', name: '설날 연휴', type: 'holiday' },
  { date: '2027-02-09', name: '대체공휴일(설날)', type: 'substitute' },
  { date: '2027-03-01', name: '3·1절', type: 'holiday' },
  { date: '2027-05-01', name: '노동절', type: 'holiday' },
  { date: '2027-05-03', name: '대체공휴일(노동절)', type: 'substitute' },
  { date: '2027-05-05', name: '어린이날', type: 'holiday' },
  { date: '2027-05-13', name: '부처님오신날', type: 'holiday' },
  { date: '2027-06-06', name: '현충일', type: 'holiday' },
  { date: '2027-07-17', name: '제헌절', type: 'holiday' },
  { date: '2027-07-19', name: '대체공휴일(제헌절)', type: 'substitute' },
  { date: '2027-08-15', name: '광복절', type: 'holiday' },
  { date: '2027-08-16', name: '대체공휴일(광복절)', type: 'substitute' },
  { date: '2027-09-14', name: '추석 연휴', type: 'holiday' },
  { date: '2027-09-15', name: '추석', type: 'holiday' },
  { date: '2027-09-16', name: '추석 연휴', type: 'holiday' },
  { date: '2027-10-03', name: '개천절', type: 'holiday' },
  { date: '2027-10-04', name: '대체공휴일(개천절)', type: 'substitute' },
  { date: '2027-10-09', name: '한글날', type: 'holiday' },
  { date: '2027-10-11', name: '대체공휴일(한글날)', type: 'substitute' },
  { date: '2027-12-25', name: '기독탄신일(성탄절)', type: 'holiday' },
  { date: '2027-12-27', name: '대체공휴일(기독탄신일)', type: 'substitute' },
];

export const LONG_WEEKENDS_2027 = [
  { name: '신정', start: '2027-01-01', end: '2027-01-03', days: 3, leave: 0, leaveDates: [] },
  { name: '설날', start: '2027-02-06', end: '2027-02-09', days: 4, leave: 0, leaveDates: [] },
  { name: '3·1절', start: '2027-02-27', end: '2027-03-01', days: 3, leave: 0, leaveDates: [] },
  { name: '노동절', start: '2027-05-01', end: '2027-05-03', days: 3, leave: 0, leaveDates: [] },
  { name: '제헌절', start: '2027-07-17', end: '2027-07-19', days: 3, leave: 0, leaveDates: [] },
  { name: '광복절', start: '2027-08-14', end: '2027-08-16', days: 3, leave: 0, leaveDates: [] },
  { name: '추석', start: '2027-09-14', end: '2027-09-16', days: 3, leave: 0, leaveDates: [] },
  { name: '개천절', start: '2027-10-02', end: '2027-10-04', days: 3, leave: 0, leaveDates: [] },
  { name: '한글날', start: '2027-10-09', end: '2027-10-11', days: 3, leave: 0, leaveDates: [] },
  { name: '기독탄신일', start: '2027-12-25', end: '2027-12-27', days: 3, leave: 0, leaveDates: [] },
];

/** 날짜 구간의 달력 일수와 필요한 연차(평일 중 공휴일·대체공휴일 제외)를 2027 공휴일 달력에서 계산한다. */
function leaveCombo(name, start, end) {
  const holidaySet = new Set(HOLIDAYS_2027.map((h) => h.date));
  const leaveDates = [];
  let days = 0;
  for (let t = Date.parse(start + 'T00:00:00Z'); t <= Date.parse(end + 'T00:00:00Z'); t += 86400000) {
    days++;
    const d = new Date(t);
    const dow = d.getUTCDay();
    const iso = d.toISOString().slice(0, 10);
    if (dow !== 0 && dow !== 6 && !holidaySet.has(iso)) leaveDates.push(iso);
  }
  return { name, start, end, days, leave: leaveDates.length, leaveDates };
}

/** 추천 연차 조합 — 일수·연차 날짜는 위 공휴일 달력에서 계산하므로 달력과 어긋나지 않는다. */
export const BEST_LEAVE_COMBOS_2027 = [
  leaveCombo('추석 앞뒤 붙이기', '2027-09-11', '2027-09-19'),
  leaveCombo('설날 뒤 3일 붙이기', '2027-02-06', '2027-02-14'),
  leaveCombo('노동절·어린이날 사이 붙이기', '2027-05-01', '2027-05-09'),
  leaveCombo('설날 앞 4일 붙이기', '2027-02-02', '2027-02-09'),
  leaveCombo('개천절·한글날 4일 연차', '2027-10-02', '2027-10-11'),
  leaveCombo('광복절 앞뒤 붙이기', '2027-08-13', '2027-08-22'),
  leaveCombo('연말 성탄·연말정산 사이', '2027-12-25', '2028-01-03'),
];
