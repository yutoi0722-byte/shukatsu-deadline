# shukatsu-deadline

Parse Japanese job-hunting deadline expressions （就活メールのES締切・面接日時） into JavaScript `Date` objects.

Job-hunting emails in Japan scatter deadlines across formats like
`2026年12月18日13時`, `12/24 23:59`, `12月16日（水）11:00`, `明日17時まで`.
This tiny zero-dependency library normalizes them so you can sort, remind,
and never miss an entry-sheet deadline again.

## Install

```sh
npm install shukatsu-deadline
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
echo "ES締切は12月24日23:59です" | npx shukatsu-deadline
```

## Supported formats

- `2026年12月18日13時` / `2026年12月18日 13:00`
- `12月24日` / `12月24日（木）23:59` (defaults to 23:59)
- `12/24 23:59`
- `今日` / `明日` / `明後日` with optional time
- `今週金曜` / `来週月曜` with optional time

## License

MIT
