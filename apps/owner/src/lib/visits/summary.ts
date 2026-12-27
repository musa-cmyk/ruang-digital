export interface VisitRow { day: string; path: string; visitors: number }
export interface VisitSummary { today: number; average: number; labels: string[]; values: number[]; works: Array<{ slug: string; page: number; opened: number }>; pages: Array<{ path: string; visitors: number }> }

const LABEL = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The last `count` days ending today (Jakarta, YYYY-MM-DD). '*' rows are the whole site; the rest are single pages and clicks. */
export function summarizeVisits(rows: VisitRow[], today: string, count = 30): VisitSummary {
  const days = Array.from({ length: count }, (_, index) => new Date(Date.parse(today) - (count - 1 - index) * 86_400_000).toISOString().slice(0, 10));
  const recent = rows.filter((row) => row.day >= days[0]! && row.day <= today);
  const values = days.map((day) => recent.find((row) => row.day === day && row.path === '*')?.visitors ?? 0);
  const total = new Map<string, number>();
  for (const row of recent) total.set(row.path, (total.get(row.path) ?? 0) + row.visitors);
  const slugs = new Set([...total.keys()].flatMap((path) => /^(?:\/portfolio\/|klik\/(?!beli-))(.+)$/.exec(path)?.[1] ?? []));
  // Counting started on the first day with a row; days before that are unknown, not empty.
  const first = recent.reduce((day, row) => (row.day < day ? row.day : day), today);
  const known = Math.min(7, count, days.length - days.indexOf(first));
  return {
    today: values.at(-1) ?? 0,
    average: values.slice(-known).reduce((sum, value) => sum + value, 0) / known,
    labels: days.map((day) => LABEL.format(new Date(day))),
    values,
    works: [...slugs].map((slug) => ({ slug, page: total.get(`/portfolio/${slug}`) ?? 0, opened: total.get(`klik/${slug}`) ?? 0 })).sort((a, b) => b.page + b.opened - a.page - a.opened),
    pages: [...total].filter(([path]) => (path.startsWith('/') && !path.startsWith('/portfolio/')) || path.startsWith('klik/beli-')).map(([path, visitors]) => ({ path, visitors })).sort((a, b) => b.visitors - a.visitors),
  };
}
