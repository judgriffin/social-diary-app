import * as Location from 'expo-location';

export interface Here {
  place: string | null;
  city: string | null;
  lat: number;
  lng: number;
}

/**
 * Where you are right now, as a name you'd recognise later. Best effort: returns null if
 * location is off or slow. Only ever asks for "when in use".
 *
 * GUESS / TODO: this uses the system reverse geocoder, which gives a neighbourhood or street,
 * not the venue. The concept calls for a short pick list of nearby venues (MapKit points of
 * interest), which needs a small native module. Siri capture already does the venue lookup
 * natively (native/ios/RoloCapture.swift).
 */
export async function whereAmI(): Promise<Here | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;

    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 150 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    const { latitude: lat, longitude: lng } = pos.coords;

    const [addr] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    return {
      lat,
      lng,
      place: addr?.district ?? addr?.street ?? addr?.name ?? null,
      city: addr?.city ?? addr?.subregion ?? null,
    };
  } catch (e) {
    console.warn('whereAmI failed', e);
    return null;
  }
}
