#!/usr/bin/env node
'use strict';
const { extractDeadlines } = require('./index');

let input = process.argv.slice(2).join(' ');
if (!input) {
  input = require('fs').readFileSync(0, 'utf8');
}
for (const { text, date } of extractDeadlines(input)) {
  console.log(`${date.toISOString()}\t${text}`);
}
