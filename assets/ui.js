/**
 * 직장인 돈 계산소 — 공용 UI 도우미 (의존성 0)
 */
import { won, wonShort } from './calc.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** 숫자만 남겨 정수로 */
export function digits(v) {
  return String(v ?? '').replace(/[^0-9]/g, '');
}
export function num(id, fallback = 0) {
  const el = typeof id === 'string' ? document.getElementById(id) : id;
  if (!el) return fallback;
  const d = digits(el.value);
  return d === '' ? fallback : Number(d);
}
export function comma(n) {
  return Math.round(Number(n) || 0).toLocaleString('ko-KR');
}

/** 금액 입력칸: 입력 중 천 단위 쉼표를 넣는다 */
export function moneyInput(el, initial) {
  if (!el) return;
  const set = (v) => {
    el.value = v === '' || v == null ? '' : comma(v);
  };
  if (initial != null) set(initial);
  el.addEventListener('input', () => {
    const d = digits(el.value);
    el.value = d ? comma(Number(d)) : '';
  });
  el.addEventListener('focus', () => setTimeout(() => el.select(), 0));
  return set;
}

/** 해시(#a=1&b=2) 대신 쿼리스트링 읽기 */
export function params() {
  return new URLSearchParams(location.search);
}

/** 현재 경로 + 쿼리 링크 복사 */
export async function copyShareLink(obj = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  }
  const url = location.origin + location.pathname + (p.toString() ? '?' + p.toString() : '');
  try {
    await navigator.clipboard.writeText(url);
    toast('결과 링크를 복사했어요');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast('결과 링크를 복사했어요');
  }
  return url;
}

export async function copyText(text, msg = '결과를 복사했어요') {
  try {
    await navigator.clipboard.writeText(text);
    toast(msg);
  } catch {
    toast('복사에 실패했어요. 길게 눌러 복사해 주세요.');
  }
}

let toastTimer;
export function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/**
 * 결과 카드를 PNG 이미지로 저장 (1080×1350)
 * @param {{tag:string, title:string, highlightLabel:string, highlight:string,
 *          rows:Array<{k:string,v:string,accent?:string}>, note?:string, filename?:string}} c
 */
export function saveResultPNG(c) {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

  // 배경
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f4f7ff');
  bg.addColorStop(1, '#e8efff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 카드
  const pad = 74;
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 44);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#dfe6f5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 상단 브랜드
  let y = pad + 86;
  roundRect(ctx, pad + 54, y - 46, 58, 58, 16);
  const logo = ctx.createLinearGradient(pad + 54, y - 46, pad + 112, y + 12);
  logo.addColorStop(0, '#1f5fe0'); logo.addColorStop(1, '#6d9bff');
  ctx.fillStyle = logo;
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('₩', pad + 83, y - 4);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#101828';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('직장인 돈 계산소', pad + 130, y - 12);
  ctx.fillStyle = '#667085';
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText(c.tag || '2027 요율 기준', pad + 130, y + 20);

  // 제목
  y += 120;
  ctx.fillStyle = '#101828';
  ctx.font = `800 50px ${FONT}`;
  ctx.fillText(c.title, pad + 54, y);

  // 강조 금액 박스
  y += 44;
  roundRect(ctx, pad + 54, y, W - pad * 2 - 108, 218, 28);
  ctx.fillStyle = '#eef4ff';
  ctx.fill();
  ctx.fillStyle = '#1f5fe0';
  ctx.font = `700 27px ${FONT}`;
  ctx.fillText(c.highlightLabel, pad + 90, y + 58);
  ctx.fillStyle = '#0b2d7a';
  ctx.font = `800 ${c.highlight && c.highlight.length > 15 ? 58 : 76}px ${FONT}`;
  ctx.fillText(c.highlight, pad + 90, y + 152);
  if (c.highlightSub) {
    ctx.fillStyle = '#5a6b8c';
    ctx.font = `600 25px ${FONT}`;
    ctx.fillText(c.highlightSub, pad + 90, y + 192);
  }

  // 행 목록
  y += 286;
  const rows = c.rows || [];
  ctx.font = `600 29px ${FONT}`;
  for (const row of rows.slice(0, 8)) {
    ctx.fillStyle = '#667085';
    ctx.textAlign = 'left';
    ctx.fillText(row.k, pad + 58, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = row.accent === 'neg' ? '#b42318' : row.accent === 'pos' ? '#067647' : '#101828';
    ctx.font = `700 31px ${FONT}`;
    ctx.fillText(row.v, W - pad - 58, y);
    ctx.font = `600 29px ${FONT}`;
    ctx.strokeStyle = '#eef1f6';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pad + 58, y + 20); ctx.lineTo(W - pad - 58, y + 20); ctx.stroke();
    y += 62;
  }

  // 푸터
  ctx.textAlign = 'left';
  ctx.fillStyle = '#667085';
  ctx.font = `500 22px ${FONT}`;
  if (c.note) ctx.fillText(c.note, pad + 58, H - pad - 108);
  ctx.fillStyle = '#98a2b3';
  ctx.font = `500 21px ${FONT}`;
  ctx.fillText('요율 기준 2026-12-30 · 참고용 (실제 금액과 다를 수 있음)', pad + 58, H - pad - 68);
  ctx.fillStyle = '#1f5fe0';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('pay.modumoai.com 예정 · 모두모아', pad + 58, H - pad - 30);

  cv.toBlob((blob) => {
    if (!blob) { toast('이미지 생성에 실패했어요'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (c.filename || 'pay-lab-result') + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('결과 카드를 이미지(PNG)로 저장했어요');
  }, 'image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 상단 내비 현재 페이지 표시 */
export function markActiveNav() {
  const path = location.pathname.replace(/\/index\.html$/, '/');
  $$('.site-nav a').forEach((a) => {
    const href = a.getAttribute('href');
    if (!href) return;
    const resolved = new URL(href, location.href).pathname.replace(/\/index\.html$/, '/');
    if (resolved === path) a.classList.add('active');
  });
}

/** 접근성: 탭 세그먼트 초기화 */
export function initSeg(container) {
  const btns = $$('button', container);
  const get = () => btns.find((b) => b.classList.contains('active'))?.dataset.value;
  const set = (v) => btns.forEach((b) => b.classList.toggle('active', b.dataset.value === String(v)));
  const onChange = [];
  btns.forEach((b) => b.addEventListener('click', () => {
    set(b.dataset.value);
    onChange.forEach((fn) => fn(b.dataset.value));
  }));
  return { get, set, onChange: (fn) => onChange.push(fn) };
}

/** 결과 요약 텍스트 (복사용) */
export function summaryText(lines) {
  return lines.filter(Boolean).join('\n');
}

export { won, wonShort };
