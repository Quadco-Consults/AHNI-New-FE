/**
 * Import a project's activity list, pasted in the AHNi accounting format:
 *
 *   GF NAHI-102308.003.001.003                         <- project (heading, skipped)
 *   GF NAHI-102308.003.001.003:01-GF NAHI  -  HQ       <- group (heading, skipped)
 *   GF NAHI-102308.003.001.003:01-GF NAHI  -  HQ:100   <- activity "100" in group "01-GF NAHI - HQ"
 *   SPEED-002420-01-00:SPEED ODC 5.1                   <- activity with no group
 *
 * A line is a heading when other lines continue it ("<line>:..."). Each group is
 * matched to an AHNi location (or "All locations") before importing.
 */

export type LocationOption = { id: string; name: string };

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

export type ParsedList = {
  prefix: string;
  activities: { group: string; name: string }[];
  groups: { group: string; count: number }[];
};

export function parseActivityList(text: string): ParsedList {
  const lines = text
    .split(/\r?\n/)
    .map(l => l.split(':').map(clean).join(':'))
    .filter(l => l && l.toUpperCase() !== 'NAME');
  const unique = Array.from(new Set(lines));
  const anyNested = unique.some(l => l.includes(':'));
  const isHeading = (l: string) =>
    (anyNested && !l.includes(':')) || unique.some(o => o !== l && o.startsWith(`${l}:`));

  const activities: { group: string; name: string }[] = [];
  const prefixes = new Map<string, number>();
  for (const l of unique) {
    if (isHeading(l)) continue;
    const segs = l.split(':');
    if (segs.length === 1) {
      activities.push({ group: '', name: segs[0] });
      continue;
    }
    prefixes.set(segs[0], (prefixes.get(segs[0]) || 0) + 1);
    activities.push({ group: segs.slice(1, -1).join(' : '), name: segs[segs.length - 1] });
  }
  const counts = new Map<string, number>();
  activities.forEach(a => counts.set(a.group, (counts.get(a.group) || 0) + 1));
  const prefix = Array.from(prefixes.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  return { prefix, activities, groups: Array.from(counts, ([group, count]) => ({ group, count })) };
}

/** Best guess of the AHNi location a group heading refers to. */
export function guessLocation(group: string, locations: LocationOption[]): string | null {
  const g = group.toLowerCase();
  const find = (pred: (n: string) => boolean) => locations.find(l => pred(l.name.toLowerCase()))?.id ?? null;
  if (!g) return null;
  if (/\bhq\b|head ?quarter|\babuja\b/.test(g)) return find(n => n.includes('headquarters'));
  if (/adamawa\s*pho|acebay\s*pho/.test(g)) return find(n => n === 'acebay pho');
  if (/adamawa\s*(so|state)/.test(g)) return find(n => n === 'ahni adamawa state office');
  if (/ace\s*pho/.test(g)) return find(n => n === 'ace pho');
  // e.g. "02-GF NAHI - Anambra" -> "Anambra State Office"
  const office = locations.find(l => {
    const n = l.name.toLowerCase();
    if (n.includes('(external)')) return false;
    const core = n.replace(/^ahni\s+/, '').replace(/\s+(state\s+)?office$/, '').trim();
    return core.length > 2 && new RegExp(`\\b${core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(g);
  });
  return office?.id ?? null;
}

