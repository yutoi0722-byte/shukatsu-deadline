# shukatsu-deadline

Parse Japanese job-hunting deadline expressions （就活メールのES締切・面接日時） into JavaScript `Date` objects.

Job-hunting emails in Japan scatter deadlines across formats like
`2026年12月18日13時`, `12/24 23:59`, `12月16日（水）11:00`, `明日17時まで`.
This tiny zero-dependency library normalizes them so you can sort, remind,
and never miss an entry-sheet deadline again.

## Install

Not published to npm yet, so install it from GitHub:

```sh
npm install github:yutoi0722-byte/shukatsu-deadline
```

## Usage

```js
const { parseDeadline, extractDeadlines } = require('shukatsu-deadline');

parseDeadline('12月24日（木）23:59');
// => Date for Dec 24, 23:59 (rolls to next year if already past)

extractDeadlines(emailText);
// => [{ text: '12月16日11:00', date: Date }, ...] sorted by date
```

## CLI

```sh
echo "ES締切は12月24日23:59です" | npx github:yutoi0722-byte/shukatsu-deadline
```

## Supported formats

Dates:

- `2026年12月18日` / `2026/12/18`
- `12月24日` / `12/24` (rolls to next year if already past)
- `今日` / `明日` / `明後日`
- `今週金曜` / `来週月曜` / `来週の月曜日` / `再来週月曜` (weeks run Monday to Sunday)

A weekday note such as `（木）`, `(木)` or `（月・祝）` may follow the date.

Times (23:59 is assumed when there is none):

- `13:00` / `13時` / `13時30分` / `13時半`
- `午前9時` / `午後5時` / `正午`

Full-width characters (`１２月２４日 １２：００`) work too.
Impossible dates such as `2月30日` are ignored.

## License

MIT
