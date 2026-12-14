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
