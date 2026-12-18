import { Directory, File, Paths } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { insertPeople } from '../db/people';
import type { NewPerson } from '../db/types';

/**
 * Siri saves each capture as a JSON file in Documents/rolo-inbox (see native/ios/RoloCapture.swift).
 * This moves them into SQLite. Runs on launch and whenever the app comes to the foreground.
 */
interface InboxCapture {
  id: string;
  name: string;
  association: string;
  metAt: number;
  place?: string | null;
  city?: string | null;
  lat?: number | null;
  lng?: number | null;
  source?: string;
}

export async function importInbox(db: SQLiteDatabase): Promise<number> {
  if (Platform.OS !== 'ios') return 0;
  const dir = new Directory(Paths.document, 'rolo-inbox');
  if (!dir.exists) return 0;

  const files = dir.list().filter((f): f is File => f instanceof File && f.name.endsWith('.json'));
  if (files.length === 0) return 0;

  const people: NewPerson[] = [];
  const done: File[] = [];
  for (const file of files) {
    try {
      const c = JSON.parse(await file.text()) as InboxCapture;
      if (!c.id || !c.name?.trim()) {
        done.push(file);
        continue;
      }
      people.push({
        id: c.id,
        name: c.name.trim(),
        association: (c.association ?? '').trim(),
        metAt: c.metAt,
        place: c.place ?? null,
        city: c.city ?? null,
        lat: c.lat ?? null,
        lng: c.lng ?? null,
        eventId: null,
        source: 'siri',
      });
      done.push(file);
    } catch (e) {
      // Leave unreadable files for the next pass (e.g. still being written).
      console.warn('rolo-inbox: skipped', file.name, e);
    }
  }

  const inserted = await insertPeople(db, people);
  for (const file of done) file.delete();
  return inserted;
}
