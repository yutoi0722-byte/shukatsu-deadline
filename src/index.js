'use strict';

// Building blocks. All patterns run on normalize()d text, so they only need
// to handle half-width digits, colons, slashes and parentheses.
const WEEKDAY_NOTE = '(?:\\s*\\([日月火水木金土](?:曜日?)?(?:[・、,\\/]?祝日?)?\\))?';
const FULL_DATE = '(\\d{4})[年\\/](\\d{1,2})[月\\/](\\d{1,2})(?!\\d)日?';
const MONTH_DAY = '(?<!\\d)(\\d{1,2})月(\\d{1,2})日';
const SLASH_DATE = '(?<![\\d\\/])(\\d{1,2})\\/(\\d{1,2})(?![\\d\\/])';
const RELATIVE_DAY = '(明後日|明日|今日)';
const WEEK = '(再来週|来週|今週)の?';
const WEEKDAY = '([日月火水木金土])曜日?';
// 13:00 / 13時 / 13時30分 / 13時半 / 午後1時 / 正午. "24時間" is a duration, and
// in "17時12月29日" the 12 belongs to the next date.
const TIME =
  '(?:(?<noon>正午)|(?<ampm>午前|午後)?\\s*(?<hour>\\d{1,2})' +
  '(?::(?<min>\\d{2})|時(?!間)(?:(?<minJa>\\d{1,2})分|(?<minBare>\\d{2})(?![\\d年月時:\\/])|(?<half>半))?))';

const WEEK_OFFSET = { '今週': 0, '来週': 7, '再来週': 14 };
const DAY_OFFSET = { '今日': 0, '明日': 1, '明後日': 2 };
const WEEKDAYS = '月火水木金土日'; // Weeks run Monday to Sunday.

/**
 * Parse a Japanese deadline expression into a Date.
 * Supports: 2026年12月18日13時 / 2026/12/18 13:00 / 12月18日（金）13:00 /
 * 12/24 23:59まで / 明日17時 / 今週金曜23:59 / 来週の月曜 正午
 * Returns null when no valid date is found. Without a time, 23:59 is assumed.
 */
function parseDeadline(text, now = new Date()) {
  if (!text) return null;
  const t = normalize(text);
  const time = parseTime(t);

  let m = t.match(new RegExp(FULL_DATE));
  if (m) return make(+m[1], +m[2], +m[3], time);

  m = t.match(new RegExp(MONTH_DAY)) || t.match(new RegExp(SLASH_DATE));
  if (m) {
    const year = now.getFullYear();
    const d = make(year, +m[1], +m[2], time);
    return d && d >= startOfDay(now) ? d : make(year + 1, +m[1], +m[2], time);
  }

  m = t.match(new RegExp(RELATIVE_DAY));
  if (m) return daysFrom(now, DAY_OFFSET[m[1]], time);

  m = t.match(new RegExp(`(?:${WEEK})?${WEEKDAY}`));
  if (m) {
    const diff = WEEKDAYS.indexOf(m[2]) - (now.getDay() + 6) % 7;
    // 今週/来週 name a calendar week; a bare weekday means its next occurrence.
    return daysFrom(now, m[1] ? diff + WEEK_OFFSET[m[1]] : (diff + 7) % 7, time);
  }
  return null;
}

/** Convert full-width characters to half-width, keeping every index unchanged. */
function normalize(text) {
  return String(text).replace(/[０-９：／（）]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
}

function parseTime(t) {
  const m = t.match(new RegExp(TIME));
  if (!m) return { hour: 23, minute: 59 };
  const { noon, ampm, half } = m.groups;
  if (noon) return { hour: 12, minute: 0 };
  let hour = Number(m.groups.hour);
  if (ampm === '午後' && hour < 12) hour += 12;
  if (ampm === '午前' && hour === 12) hour = 0;
  const minute = half ? 30 : Number(m.groups.min || m.groups.minJa || m.groups.minBare || 0);
  return { hour, minute };
}

/** Build a Date, or null if the calendar has no such day (e.g. 13/45, 2月30日). */
function make(y, mo, d, { hour, minute }) {
  const day = new Date(y, mo - 1, d);
  if (day.getMonth() !== mo - 1 || day.getDate() !== d) return null;
  return new Date(y, mo - 1, d, hour, minute, 0, 0);
}
function daysFrom(now, days, { hour, minute }) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, minute, 0, 0);
}
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

const EXTRACT_PATTERNS = [
  FULL_DATE,
  MONTH_DAY,
  SLASH_DATE,
  RELATIVE_DAY,
  WEEK + WEEKDAY,
].map((date) => new RegExp(`${date}${WEEKDAY_NOTE}(?:\\s*の?\\s*${TIME})?`, 'g'));

/** Extract every deadline-like expression from a block of text (e.g. an email). */
function extractDeadlines(text, now = new Date()) {
  const original = String(text);
  const t = normalize(original);
  const found = [];
  const spans = [];
  for (const p of EXTRACT_PATTERNS) {
    for (const match of t.matchAll(p)) {
      const start = match.index;
      const end = start + match[0].length;
      // A full date also matches the shorter month/day pattern; keep the longest.
      if (spans.some(([s, e]) => start >= s && end <= e)) continue;
      const date = parseDeadline(match[0], now);
      if (date) {
        spans.push([start, end]);
        found.push({ text: original.slice(start, end).trim(), date });
      }
    }
  }
  return found.sort((a, b) => a.date - b.date);
}

module.exports = { parseDeadline, extractDeadlines };
