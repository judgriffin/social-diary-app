export type Source = 'app' | 'siri' | 'sample';

/** A person you met. The person is the unit; a group meet is several people sharing an eventId. */
export interface Person {
  id: string;
  name: string;
  /** One line that makes the name stick: "runs the coffee cart on Kent". */
  association: string;
  /** When you met, ms since epoch. Captured automatically. */
  metAt: number;
  /** Venue or neighborhood name, never raw coordinates. Captured automatically. */
  place: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  /** Shared by everyone saved in the same capture ("met alongside Dana and Ray"). */
  eventId: string | null;
  /** Optional longer notes (family, what you talked about, follow-ups). */
  notes: string;
  source: Source;
  createdAt: number;
  updatedAt: number | null;
}

export type NewPerson = Omit<Person, 'id' | 'createdAt' | 'updatedAt' | 'notes'> & {
  id?: string;
  notes?: string;
  createdAt?: number;
};

export type PersonPatch = Partial<
  Pick<Person, 'name' | 'association' | 'notes' | 'place' | 'city' | 'metAt'>
>;
