import type { SQLiteDatabase } from 'expo-sqlite';

import { newId } from './id';
import type { NewPerson, Person, Source } from './types';

interface Row {
  id: string;
  name: string;
  association: string;
  met_at: number;
  place: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  event_id: string | null;
  source: Source;
  created_at: number;
}

function fromRow(r: Row): Person {
  return {
    id: r.id,
    name: r.name,
    association: r.association,
    metAt: r.met_at,
    place: r.place,
    city: r.city,
    lat: r.lat,
    lng: r.lng,
    eventId: r.event_id,
    source: r.source,
    createdAt: r.created_at,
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
           (id, name, association, met_at, place, city, lat, lng, event_id, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.id ?? newId(),
        p.name,
        p.association,
        p.metAt,
        p.place,
        p.city,
        p.lat,
        p.lng,
        p.eventId,
        p.source,
        now
      );
      inserted += result.changes;
    }
  });
  return inserted;
}

export async function countBySource(db: SQLiteDatabase, source: Source): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM people WHERE source = ?',
    source
  );
  return row?.n ?? 0;
}

export async function deleteBySource(db: SQLiteDatabase, source: Source): Promise<void> {
  await db.runAsync('DELETE FROM people WHERE source = ?', source);
}

export async function totalCount(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM people');
  return row?.n ?? 0;
}
