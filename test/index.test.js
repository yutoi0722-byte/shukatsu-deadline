'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { parseDeadline, extractDeadlines } = require('../src/index');

const now = new Date(2026, 11, 14, 0, 0); // 2026-12-14

test('full date with time', () => {
  const d = parseDeadline('2026年12月18日13時', now);
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 18);
  assert.equal(d.getHours(), 13);
});

test('month/day defaults to end of day', () => {
  const d = parseDeadline('12月24日（木）23:59', now);
  assert.equal(d.getDate(), 24);
  assert.equal(d.getHours(), 23);
  assert.equal(d.getMinutes(), 59);
});

test('slash date rolls to next year when past', () => {
  const d = parseDeadline('1/5 08:59', now);
  assert.equal(d.getFullYear(), 2027);
});

test('relative day', () => {
  const d = parseDeadline('明日17時まで', now);
  assert.equal(d.getDate(), 15);
  assert.equal(d.getHours(), 17);
});

test('extract from email text, sorted', () => {
  const mail = 'ES締切は12月24日23:59です。面接は12月16日11:00から。';
  const found = extractDeadlines(mail, now);
  assert.equal(found.length, 2);
  assert.equal(found[0].date.getDate(), 16);
  assert.equal(found[1].date.getDate(), 24);
});

test('extract does not duplicate a full date', () => {
  const found = extractDeadlines('ES締切は2026年12月18日13時です。', now);
  assert.equal(found.length, 1);
  assert.equal(found[0].date.getHours(), 13);
});

test('extract picks up relative expressions', () => {
  const found = extractDeadlines('明日17時までに提出してください。', now);
  assert.equal(found.length, 1);
  assert.equal(found[0].date.getDate(), 15);
  assert.equal(found[0].date.getHours(), 17);
});

// Formats seen in real job-hunting emails. "now" is Thu 2026-12-24 09:00.
const thu = new Date(2026, 11, 24, 9, 0);
const formats = [
  // slash dates with a year
  ['2026/12/28 12:00', new Date(2026, 11, 28, 12, 0)],
  ['2027/1/8（金）12:00', new Date(2027, 0, 8, 12, 0)],
  // weekday annotations must not swallow the time
  ['12/28(月) 12:00', new Date(2026, 11, 28, 12, 0)],
  ['12/28（月）12:00', new Date(2026, 11, 28, 12, 0)],
  ['12月28日(月) 12:00', new Date(2026, 11, 28, 12, 0)],
  ['12月28日 (月曜日) 12:00', new Date(2026, 11, 28, 12, 0)],
  ['1月11日（月・祝）12:00', new Date(2027, 0, 11, 12, 0)],
  // time notations
  ['12/28 12時', new Date(2026, 11, 28, 12, 0)],
  ['12月28日の17時', new Date(2026, 11, 28, 17, 0)],
  ['12月28日13時5分', new Date(2026, 11, 28, 13, 5)],
  ['12月28日13時半', new Date(2026, 11, 28, 13, 30)],
  ['12月28日（月）午後5時', new Date(2026, 11, 28, 17, 0)],
  ['12月28日 午前9:30', new Date(2026, 11, 28, 9, 30)],
  ['12月28日 午後0時', new Date(2026, 11, 28, 12, 0)],
  ['12月28日 正午', new Date(2026, 11, 28, 12, 0)],
  ['12月28日24:00', new Date(2026, 11, 29, 0, 0)],
  // full-width characters
  ['１２月２８日 １２：００', new Date(2026, 11, 28, 12, 0)],
  ['２０２６／１２／２８　１２：００', new Date(2026, 11, 28, 12, 0)],
  // weeks run Monday to Sunday
  ['来週月曜12時', new Date(2026, 11, 28, 12, 0)],
  ['来週の金曜日17:00', new Date(2027, 0, 1, 17, 0)],
  ['来週日曜17:00', new Date(2027, 0, 3, 17, 0)],
  ['再来週月曜12時', new Date(2027, 0, 4, 12, 0)],
  ['今週金曜17:00', new Date(2026, 11, 25, 17, 0)],
  ['今週日曜17:00', new Date(2026, 11, 27, 17, 0)],
  ['今週水曜17:00', new Date(2026, 11, 23, 17, 0)],
];

for (const [text, expected] of formats) {
  test(`format: ${text}`, () => {
    assert.deepEqual(parseDeadline(text, thu), expected);
    assert.deepEqual(extractDeadlines(`締切は${text}までです。`, thu), [{ text, date: expected }]);
  });
}

test('next week is correct from every day of the week', () => {
  for (let day = 21; day <= 27; day++) { // Mon 12/21 .. Sun 12/27
    const d = parseDeadline('来週月曜12時', new Date(2026, 11, day, 9, 0));
    assert.deepEqual(d, new Date(2026, 11, 28, 12, 0), `from 12/${day}`);
  }
});

test('bare weekday means its next occurrence', () => {
  assert.deepEqual(parseDeadline('水曜17時', thu), new Date(2026, 11, 30, 17, 0));
});

test('impossible dates are ignored', () => {
  assert.equal(parseDeadline('13/45', thu), null);
  assert.equal(parseDeadline('2月30日', thu), null);
  assert.deepEqual(extractDeadlines('https://example.com/2026/99/12/24/', thu), []);
});

test('a time does not absorb the start of the next date', () => {
  const found = extractDeadlines('12月28日17時12月29日18時', thu);
  assert.deepEqual(found.map((f) => f.date), [
    new Date(2026, 11, 28, 17, 0),
    new Date(2026, 11, 29, 18, 0),
  ]);
});
