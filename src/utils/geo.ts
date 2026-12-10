export interface ParsedCoordinates {
  lat: number;
  lng: number;
  latStr: string;
  lngStr: string;
}

/**
 * Formats decimal latitude & longitude into a standard display string:
 * e.g. "9.0765° N, 7.3986° E"
 */
export function formatCoordinatePair(latValue: string | number, lngValue: string | number): string | undefined {
  const lat = typeof latValue === 'number' ? latValue : parseFloat(latValue);
  const lng = typeof lngValue === 'number' ? lngValue : parseFloat(lngValue);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return undefined;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return undefined;
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

/**
 * Parses decimal or cardinal-labeled GPS strings (e.g. "11.0855° N, 7.7199° E" or "9.0765, 7.3986")
 * into signed numeric latitude and longitude coordinates.
 */
export function parseCoordinatePair(label?: string | null): ParsedCoordinates | null {
  if (!label) return null;
  const trimmed = label.trim();
  if (!trimmed) return null;

  // Match number optionally followed by degree & optional N/S/E/W hemisphere letter
  const tokenRegex = /(-?\d+(?:\.\d+)?)\s*°?\s*([NSEW])?/gi;
  const tokens: { num: number; dir?: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(trimmed)) !== null) {
    const num = parseFloat(match[1]);
    if (!Number.isNaN(num)) {
      tokens.push({ num, dir: match[2]?.toUpperCase() });
    }
    if (tokens.length === 2) break;
  }

  if (tokens.length < 2) return null;

  let lat = tokens[0].num;
  let lng = tokens[1].num;

  if (tokens[0].dir === 'S') lat = -Math.abs(lat);
  if (tokens[0].dir === 'N') lat = Math.abs(lat);
  if (tokens[1].dir === 'W') lng = -Math.abs(lng);
  if (tokens[1].dir === 'E') lng = Math.abs(lng);

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return {
    lat,
    lng,
    latStr: lat.toFixed(6),
    lngStr: lng.toFixed(6),
  };
}
