import type { NewPerson } from './types';

// The 40 people from the HTML prototype, so the drum has something to spin on first launch.
// Stored with source = 'sample' and removable from the app ("Clear samples").
// [name, association, place, city, date]
const ROWS: [string, string, string, string, string][] = [
  ["Marcus Oyelaran", "runs the coffee cart on Kent, remembers my order", "Williamsburg", "New York", "2026-08-24"],
  ["Priya Raghunathan", "Dana's climbing partner, orthopedic PA", "Gowanus", "New York", "2026-08-22"],
  ["Tobias Lindqvist", "sat next to me at Frenchette, builds sailboats", "Tribeca", "New York", "2026-08-19"],
  ["Elena Márquez", "florist on Bedford, cut me a deal on ranunculus", "Williamsburg", "New York", "2026-08-15"],
  ["Ray Petrosyan", "Dana's brother, just moved back from Yerevan", "Sunset Park", "New York", "2026-08-11"],
  ["Nkechi Adeyemi", "sommelier at Rolo's, poured the Etna Rosso", "Ridgewood", "New York", "2026-07-30"],
  ["Hollis Byrne", "photographer, shot the Duffy wedding", "Fort Greene", "New York", "2026-07-25"],
  ["Sam Okonkwo", "sound engineer, out on tour with Yaya Bey", "Bushwick", "New York", "2026-07-18"],
  ["Margit Halvorsen", "landlord's daughter, studying hydrology", "Greenpoint", "New York", "2026-07-12"],
  ["Desmond Achebe", "barber on Franklin, ruthless about Arsenal", "Crown Heights", "New York", "2026-07-04"],
  ["Ingrid Solheim", "sat behind me at the Bergman retrospective", "Film Forum", "New York", "2026-06-27"],
  ["Cal Whitmore", "runs a bike co-op, offered me a spare frame", "East Austin", "Austin", "2026-06-20"],
  ["Rosalie Duchamp", "Cal's roommate, makes the hot sauce", "East Austin", "Austin", "2026-06-20"],
  ["Teddy Nakamura", "met at Radio Coffee, works on lidar", "South Austin", "Austin", "2026-06-18"],
  ["Yusuf Demirci", "cab from the airport, from Gaziantep, pistachios", "Riverside", "Austin", "2026-06-17"],
  ["Junia Ferreira", "Portuguese teacher, Wednesdays at seven", "Park Slope", "New York", "2026-05-28"],
  ["Aleks Nowicki", "plumber, fixed the riser, plays chess in the park", "Greenpoint", "New York", "2026-05-21"],
  ["Delphine Moreau", "gallerist, walked me through the Nengudi", "Chelsea", "New York", "2026-05-14"],
  ["Bo Ferrante", "Delphine's assistant, MFA at Hunter", "Chelsea", "New York", "2026-05-14"],
  ["Winnie Chow", "pediatrician, Ray's ex, extremely funny", "Cobble Hill", "New York", "2026-05-02"],
  ["Emeka Nwosu", "hosted the panel, teaches at Northwestern", "Streeterville", "Chicago", "2026-04-24"],
  ["Sylvie Bergeron", "next to me at Kasama, pastry chef", "Ukrainian Village", "Chicago", "2026-04-23"],
  ["Harold Pace", "cab driver, forty years in the city, Bears tix", "West Loop", "Chicago", "2026-04-22"],
  ["Anika Bhattacharya", "structural engineer, would not stop about Salk", "West Loop", "Chicago", "2026-04-22"],
  ["Lorenzo Ferri", "espresso at Sant'Eustachio, told me to skip the sugar", "Sant'Eustachio", "Rome", "2026-03-19"],
  ["Giulia Ricci", "Lorenzo's cousin, restores frescoes", "Trastevere", "Rome", "2026-03-19"],
  ["Malik Touré", "helped me with the ticket machine at Gare de Lyon", "Gare de Lyon", "Paris", "2026-03-15"],
  ["Astrid Vandenberg", "hotel desk, sent me to the Vermeer instead", "Jordaan", "Amsterdam", "2026-03-11"],
  ["Corinne Mbeki", "hygienist at the dentist, from Durban", "Midtown", "New York", "2026-02-26"],
  ["Jonah Steinberg", "record store on Avenue A, held the Alice Coltrane", "East Village", "New York", "2026-02-14"],
  ["Perla Vasquez", "runs the bodega, the cat is named Migo", "Greenpoint", "New York", "2026-02-07"],
  ["Gus Karlsson", "ski instructor, from Umeå, terrible jokes", "Steamboat", "Steamboat Springs", "2026-01-24"],
  ["Naomi Feldman", "chairlift, works at NOAA in Boulder", "Steamboat", "Steamboat Springs", "2026-01-23"],
  ["Vikram Sethi", "New Year's at Dana's, wants a squash partner", "Boerum Hill", "New York", "2026-01-01"],
  ["Beatrix Kovács", "Dana's aunt, Budapest, made the dobos torte", "Boerum Hill", "New York", "2025-12-25"],
  ["Otis Grant", "mailroom downstairs, from Trinidad", "Midtown", "New York", "2025-12-11"],
  ["Michael John", "designs stage rigs, knows Priya somehow", "Greenpoint", "New York", "2025-11-28"],
  ["Saoirse Gallagher", "Michael's partner, veterinary school at Cornell", "Greenpoint", "New York", "2025-11-28"],
  ["Lucia Ortiz", "Thanksgiving at the Duffys', teaches ceramics", "Montclair", "Montclair", "2025-11-27"],
  ["Farid Haddad", "framer on Manhattan Ave, from Beirut", "Greenpoint", "New York", "2025-11-15"],
];

export function samplePeople(): NewPerson[] {
  // People met at the same place on the same day were one group capture: give them an event id.
  const groups = new Map<string, number>();
  for (const r of ROWS) groups.set(r[2] + '|' + r[4], (groups.get(r[2] + '|' + r[4]) ?? 0) + 1);

  return ROWS.map(([name, association, place, city, date], i) => {
    const key = place + '|' + date;
    return {
      id: `sample-${i}`,
      name,
      association,
      metAt: new Date(`${date}T12:00:00`).getTime(),
      place,
      city,
      lat: null,
      lng: null,
      eventId: (groups.get(key) ?? 0) > 1 ? `sample-event-${key}` : null,
      source: 'sample',
    };
  });
}
