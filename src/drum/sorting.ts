import type { Person } from '../db/types';

export type SortMode = 'recent' | 'alpha' | 'city';

export const SORTS: { mode: SortMode; label: string }[] = [
  { mode: 'recent', label: 'Recent' },
  { mode: 'alpha', label: 'A–Z' },
  { mode: 'city', label: 'City' },
];

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Short codes for the rail and the card's meta line. Anything else falls back to its first letters.
const CITY_CODE: Record<string, string> = {
  'New York': 'NYC',
  'Los Angeles': 'LA',
  'San Francisco': 'SF',
  Austin: 'AUS',
  Chicago: 'CHI',
  Rome: 'ROM',
  Paris: 'PAR',
  Amsterdam: 'AMS',
  'Steamboat Springs': 'SBT',
  Montclair: 'MTC',
};

const NO_CITY = 'Somewhere';

export function cityOf(p: Person): string {
  return p.city?.trim() || NO_CITY;
}

export function cityCode(city: string): string {
  return CITY_CODE[city] ?? city.slice(0, 3).toUpperCase();
}

function initial(p: Person): string {
  const c = p.name.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}

export function sortPeople(people: Person[], mode: SortMode): Person[] {
  const list = people.slice();
  const byName = (a: Person, b: Person) => a.name.localeCompare(b.name);
  if (mode === 'recent') list.sort((a, b) => b.metAt - a.metAt || byName(a, b));
  else if (mode === 'alpha') list.sort(byName);
  else list.sort((a, b) => cityOf(a).localeCompare(cityOf(b)) || b.metAt - a.metAt);
  return list;
}

export function sectionKey(p: Person, mode: SortMode): string {
  const d = new Date(p.metAt);
  if (mode === 'recent') return `${d.getFullYear()}-${d.getMonth()}`;
  if (mode === 'alpha') return initial(p);
  return cityOf(p);
}

export function railLabel(p: Person, mode: SortMode): string {
  if (mode === 'recent') return MON[new Date(p.metAt).getMonth()].toUpperCase();
  if (mode === 'alpha') return initial(p);
  return cityCode(cityOf(p));
}

export function sectionLabel(p: Person, mode: SortMode): string {
  const d = new Date(p.metAt);
  if (mode === 'recent') return `${MON_FULL[d.getMonth()]} ${d.getFullYear()}`;
  if (mode === 'alpha') return `Names in ${initial(p)}`;
  return cityOf(p);
}

/** "Williamsburg, NYC · Mon, Aug 24" */
export function metaLine(p: Person): string {
  const d = new Date(p.metAt);
  const when = `${DAY[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  const where = [p.place, p.city ? cityCode(p.city) : null].filter(Boolean).join(', ');
  return where ? `${where}  ·  ${when}` : when;
}

export interface RailKey {
  label: string;
  index: number;
}

export function railKeys(order: Person[], mode: SortMode): RailKey[] {
  const seen = new Set<string>();
  const keys: RailKey[] = [];
  order.forEach((p, index) => {
    const k = sectionKey(p, mode);
    if (!seen.has(k)) {
      seen.add(k);
      keys.push({ label: railLabel(p, mode), index });
    }
  });
  return keys;
}

/** A card that has been handled sits a hair off-square, always the same hair. Under one degree. */
export function tiltFor(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 11) - 5) / 11;
}
