import { File, Paths } from 'expo-file-system';

import type { NewPerson, Person, Source } from './types';

/**
 * Backups are a plain JSON file the user keeps wherever they like (Files, iCloud Drive, email).
 * Restoring merges by id, so restoring the same file twice adds nothing.
 */
interface BackupFile {
  app: 'rolo';
  version: 1;
  exportedAt: string;
  people: Person[];
}

export function writeBackup(people: Person[]): File {
  const stamp = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `Rolo backup ${stamp}.json`);
  if (file.exists) file.delete();
  const body: BackupFile = { app: 'rolo', version: 1, exportedAt: new Date().toISOString(), people };
  file.create();
  file.write(JSON.stringify(body, null, 1));
  return file;
}

const SOURCES: Source[] = ['app', 'siri', 'sample'];

export function parseBackup(text: string): NewPerson[] {
  const data = JSON.parse(text) as Partial<BackupFile>;
  if (data.app !== 'rolo' || !Array.isArray(data.people)) {
    throw new Error("This file isn't a Rolo backup.");
  }
  return data.people
    .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.metAt === 'number')
    .map((p) => ({
      id: p.id,
      name: p.name,
      association: p.association ?? '',
      notes: p.notes ?? '',
      metAt: p.metAt,
      place: p.place ?? null,
      city: p.city ?? null,
      lat: p.lat ?? null,
      lng: p.lng ?? null,
      eventId: p.eventId ?? null,
      source: SOURCES.includes(p.source) ? p.source : 'app',
      createdAt: p.createdAt,
    }));
}
