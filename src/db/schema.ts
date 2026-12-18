import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'rolo.db';

// Append-only. Each entry moves the database from version i to i + 1.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE people (
    id          TEXT PRIMARY KEY NOT NULL,
    name        TEXT NOT NULL,
    association TEXT NOT NULL DEFAULT '',
    met_at      INTEGER NOT NULL,
    place       TEXT,
    city        TEXT,
    lat         REAL,
    lng         REAL,
    event_id    TEXT,
    source      TEXT NOT NULL DEFAULT 'app',
    created_at  INTEGER NOT NULL
  );
  CREATE INDEX people_met_at ON people (met_at);
  CREATE INDEX people_event_id ON people (event_id);
  `,
  // v2: longer notes for people you want to remember more about.
  `
  ALTER TABLE people ADD COLUMN notes TEXT NOT NULL DEFAULT '';
  ALTER TABLE people ADD COLUMN updated_at INTEGER;
  `,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
