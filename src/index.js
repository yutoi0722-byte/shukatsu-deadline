'use strict';

/**
 * Parse a Japanese deadline expression into a Date.
 * Supports: 2026年12月18日13時 / 12/18 13:00 / 12月18日（金）13:00 /
 * 明日17時 / 今週金曜23:59 / 12/24 23:59まで
 */
function parseDeadline(text, now = new Date()) {
  if (!text) return null;
  const t = String(text).replace(/\s+/g, ' ');

  const time = t.match(/(\d{1,2})[:時](\d{2})?/);
  const hour = time ? Number(time[1]) : 23;
  const minute = time && time[2] ? Number(time[2]) : (time ? 0 : 59);

  let m = t.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (m) return make(+m[1], +m[2], +m[3], hour, minute);

  m = t.match(/(\d{1,2})月(\d{1,2})日/) || t.match(/(\d{1,2})\/(\d{1,2})/);
  if (m) {
    let year = now.getFullYear();
    let d = make(year, +m[1], +m[2], hour, minute);
    if (d < startOfDay(now)) d = make(year + 1, +m[1], +m[2], hour, minute);
    return d;
  }

  const rel = { '今日': 0, '明日': 1, '明後日': 2 };
  for (const [word, add] of Object.entries(rel)) {
    if (t.includes(word)) {
      const d = new Date(now);
      d.setDate(d.getDate() + add);
      return make(d.getFullYear(), d.getMonth() + 1, d.getDate(), hour, minute);
    }
  }

  const weekdays = { '日': 0, '月': 1, '火': 2, '水': 3, '木': 4, '金': 5, '土': 6 };
  m = t.match(/(今週|来週)?([日月火水木金土])曜/);
  if (m) {
    const target = weekdays[m[2]];
    let add = (target - now.getDay() + 7) % 7;
    if (m[1] === '来週') add += 7;
    const d = new Date(now);
    d.setDate(d.getDate() + add);
    return make(d.getFullYear(), d.getMonth() + 1, d.getDate(), hour, minute);
  }
  return null;
}

function make(y, mo, d, h, mi) { return new Date(y, mo - 1, d, h, mi, 0, 0); }
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

/** Extract every deadline-like expression from a block of text (e.g. an email). */
function extractDeadlines(text, now = new Date()) {
  const patterns = [
    /\d{4}年\d{1,2}月\d{1,2}日(?:（[日月火水木金土]）)?(?:\s*\d{1,2}[:時]\d{0,2})?/g,
    /\d{1,2}月\d{1,2}日(?:（[日月火水木金土]）)?(?:\s*\d{1,2}[:時]\d{0,2})?/g,
    /\d{1,2}\/\d{1,2}(?:\s*\d{1,2}:\d{2})?/g,
    /(?:今日|明日|明後日)(?:\s*\d{1,2}[:時]\d{0,2})?/g,
    /(?:今週|来週)[日月火水木金土]曜(?:日)?(?:\s*\d{1,2}[:時]\d{0,2})?/g,
  ];
  const found = [];
  const spans = [];
  for (const p of patterns) {
    for (const match of String(text).matchAll(p)) {
      const start = match.index;
      const end = start + match[0].length;
      // A full date also matches the shorter month/day pattern; keep the longest.
      if (spans.some(([s, e]) => start >= s && end <= e)) continue;
      const date = parseDeadline(match[0], now);
      if (date) {
        spans.push([start, end]);
        found.push({ text: match[0].trim(), date });
      }
    }
  }
  return found.sort((a, b) => a.date - b.date);
}

module.exports = { parseDeadline, extractDeadlines };
