import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { importInbox } from '../capture/inbox';
import { allPeople, deleteBySource, insertPeople, totalCount } from './people';
import { samplePeople } from './sample';
import type { NewPerson, Person } from './types';

interface PeopleStore {
  people: Person[];
  hasSamples: boolean;
  /** Id of the most recently added person, so the drum can jump to them. */
  lastAddedId: string | null;
  add: (people: NewPerson[]) => Promise<void>;
  clearSamples: () => Promise<void>;
}

const Ctx = createContext<PeopleStore | null>(null);

export function PeopleProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [people, setPeople] = useState<Person[]>([]);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setPeople(await allPeople(db));
  }, [db]);

  const syncInbox = useCallback(async () => {
    const n = await importInbox(db);
    if (n > 0) {
      const fresh = await allPeople(db);
      setPeople(fresh);
      const newest = fresh.filter((p) => p.source === 'siri').sort((a, b) => b.createdAt - a.createdAt)[0];
      if (newest) setLastAddedId(newest.id);
    }
  }, [db]);

  useEffect(() => {
    (async () => {
      // GUESS: seed the prototype's 40 people on a fresh install so there's a drum to feel.
      // Remove before launch, or keep behind a "Show me an example" button.
      if ((await totalCount(db)) === 0) await insertPeople(db, samplePeople());
      await importInbox(db);
      await reload();
    })();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncInbox();
    });
    return () => sub.remove();
  }, [db, reload, syncInbox]);

  const add = useCallback(
    async (batch: NewPerson[]) => {
      await insertPeople(db, batch);
      const fresh = await allPeople(db);
      setPeople(fresh);
      const ids = new Set(batch.map((p) => p.id));
      const first = fresh.find((p) => ids.has(p.id));
      if (first) setLastAddedId(first.id);
    },
    [db]
  );

  const clearSamples = useCallback(async () => {
    await deleteBySource(db, 'sample');
    await reload();
  }, [db, reload]);

  const value = useMemo<PeopleStore>(
    () => ({
      people,
      hasSamples: people.some((p) => p.source === 'sample'),
      lastAddedId,
      add,
      clearSamples,
    }),
    [people, lastAddedId, add, clearSamples]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePeople(): PeopleStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePeople must be used inside <PeopleProvider>');
  return v;
}
