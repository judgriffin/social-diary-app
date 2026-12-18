import type { SQLiteDatabase } from 'expo-sqlite';

import { newId } from './id';
import type { NewPerson, Person, PersonPatch, Source } from './types';

interface Row {
  id: string;
  name: string;
  association: string;
  notes: string;
  met_at: number;
  place: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  event_id: string | null;
  source: Source;
  created_at: number;
  updated_at: number | null;
}

function fromRow(r: Row): Person {
  return {
    id: r.id,
    name: r.name,
    association: r.association,
    notes: r.notes ?? '',
    metAt: r.met_at,
    place: r.place,
    city: r.city,
    lat: r.lat,
    lng: r.lng,
    eventId: r.event_id,
    source: r.source,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function allPeople(db: SQLiteDatabase): Promise<Person[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM people ORDER BY met_at DESC');
  return rows.map(fromRow);
}

/** Inserts people; an id that already exists is skipped, so importing twice is harmless. */
export async function insertPeople(db: SQLiteDatabase, people: NewPerson[]): Promise<number> {
  if (people.length === 0) return 0;
  const now = Date.now();
  let inserted = 0;
  await db.withTransactionAsync(async () => {
    for (const p of people) {
      const result = await db.runAsync(
        `INSERT OR IGNORE INTO people
           (id, name, association, notes, met_at, place, city, lat, lng, event_id, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.id ?? newId(),
        p.name,
        p.association,
        p.notes ?? '',
        p.metAt,
        p.place,
        p.city,
        p.lat,
        p.lng,
        p.eventId,
        p.source,
        p.createdAt ?? now
      );
      inserted += result.changes;
    }
  });
  return inserted;
}

const COLUMNS: Record<keyof PersonPatch, string> = {
  name: 'name',
  association: 'association',
  notes: 'notes',
  place: 'place',
  city: 'city',
  metAt: 'met_at',
};

export async function updatePerson(db: SQLiteDatabase, id: string, patch: PersonPatch): Promise<void> {
  const keys = (Object.keys(patch) as (keyof PersonPatch)[]).filter((k) => patch[k] !== undefined);
  if (keys.length === 0) return;
  const sets = keys.map((k) => `${COLUMNS[k]} = ?`).join(', ');
  const values = keys.map((k) => patch[k] as string | number | null);
  await db.runAsync(`UPDATE people SET ${sets}, updated_at = ? WHERE id = ?`, ...values, Date.now(), id);
}

export async function deletePerson(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM people WHERE id = ?', id);
}

export async function deleteBySource(db: SQLiteDatabase, source: Source): Promise<void> {
  await db.runAsync('DELETE FROM people WHERE source = ?', source);
}

export async function totalCount(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM people');
  return row?.n ?? 0;
}
