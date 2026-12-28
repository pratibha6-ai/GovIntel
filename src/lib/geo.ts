export interface StateGeo { code: string; name: string; lat: number; lon: number }

/** Internal point / centroid per state, used to place Leaflet markers. */
export const STATE_GEO: StateGeo[] = [
  { code: 'AL', name: 'Alabama', lat: 32.8067, lon: -86.7911 },
  { code: 'AK', name: 'Alaska', lat: 61.3707, lon: -152.4044 },
  { code: 'AZ', name: 'Arizona', lat: 33.7298, lon: -111.4312 },
  { code: 'AR', name: 'Arkansas', lat: 34.9697, lon: -92.3731 },
  { code: 'CA', name: 'California', lat: 36.1162, lon: -119.6816 },
  { code: 'CO', name: 'Colorado', lat: 39.0598, lon: -105.3111 },
  { code: 'CT', name: 'Connecticut', lat: 41.5978, lon: -72.7554 },
  { code: 'DE', name: 'Delaware', lat: 39.3185, lon: -75.5071 },
  { code: 'DC', name: 'District of Columbia', lat: 38.8974, lon: -77.0268 },
  { code: 'FL', name: 'Florida', lat: 27.7663, lon: -81.6868 },
  { code: 'GA', name: 'Georgia', lat: 33.0406, lon: -83.6431 },
  { code: 'HI', name: 'Hawaii', lat: 21.0943, lon: -157.4983 },
  { code: 'ID', name: 'Idaho', lat: 44.2405, lon: -114.4788 },
  { code: 'IL', name: 'Illinois', lat: 40.3495, lon: -88.9861 },
  { code: 'IN', name: 'Indiana', lat: 39.8494, lon: -86.2583 },
  { code: 'IA', name: 'Iowa', lat: 42.0115, lon: -93.2105 },
  { code: 'KS', name: 'Kansas', lat: 38.5266, lon: -96.7265 },
  { code: 'KY', name: 'Kentucky', lat: 37.6681, lon: -84.6701 },
  { code: 'LA', name: 'Louisiana', lat: 31.1695, lon: -91.8678 },
  { code: 'ME', name: 'Maine', lat: 44.6939, lon: -69.3819 },
  { code: 'MD', name: 'Maryland', lat: 39.0639, lon: -76.8021 },
  { code: 'MA', name: 'Massachusetts', lat: 42.2302, lon: -71.5301 },
  { code: 'MI', name: 'Michigan', lat: 43.3266, lon: -84.5361 },
  { code: 'MN', name: 'Minnesota', lat: 45.6945, lon: -93.9002 },
  { code: 'MS', name: 'Mississippi', lat: 32.7416, lon: -89.6787 },
  { code: 'MO', name: 'Missouri', lat: 38.4561, lon: -92.2884 },
  { code: 'MT', name: 'Montana', lat: 46.9219, lon: -110.4544 },
  { code: 'NE', name: 'Nebraska', lat: 41.1254, lon: -98.2681 },
  { code: 'NV', name: 'Nevada', lat: 38.3135, lon: -117.0554 },
  { code: 'NH', name: 'New Hampshire', lat: 43.4525, lon: -71.5639 },
  { code: 'NJ', name: 'New Jersey', lat: 40.2989, lon: -74.5210 },
  { code: 'NM', name: 'New Mexico', lat: 34.8405, lon: -106.2485 },
  { code: 'NY', name: 'New York', lat: 42.1657, lon: -74.9481 },
  { code: 'NC', name: 'North Carolina', lat: 35.6301, lon: -79.8064 },
  { code: 'ND', name: 'North Dakota', lat: 47.5289, lon: -99.7840 },
  { code: 'OH', name: 'Ohio', lat: 40.3888, lon: -82.7649 },
  { code: 'OK', name: 'Oklahoma', lat: 35.5653, lon: -96.9289 },
  { code: 'OR', name: 'Oregon', lat: 44.5720, lon: -122.0709 },
  { code: 'PA', name: 'Pennsylvania', lat: 40.5908, lon: -77.2098 },
  { code: 'RI', name: 'Rhode Island', lat: 41.6809, lon: -71.5118 },
  { code: 'SC', name: 'South Carolina', lat: 33.8569, lon: -80.9450 },
  { code: 'SD', name: 'South Dakota', lat: 44.2998, lon: -99.4388 },
  { code: 'TN', name: 'Tennessee', lat: 35.7478, lon: -86.6923 },
  { code: 'TX', name: 'Texas', lat: 31.0545, lon: -97.5635 },
  { code: 'UT', name: 'Utah', lat: 40.1500, lon: -111.8624 },
  { code: 'VT', name: 'Vermont', lat: 44.0459, lon: -72.7107 },
  { code: 'VA', name: 'Virginia', lat: 37.7693, lon: -78.1700 },
  { code: 'WA', name: 'Washington', lat: 47.4009, lon: -121.4905 },
  { code: 'WV', name: 'West Virginia', lat: 38.4912, lon: -80.9545 },
  { code: 'WI', name: 'Wisconsin', lat: 44.2685, lon: -89.6165 },
  { code: 'WY', name: 'Wyoming', lat: 42.7560, lon: -107.3025 },
];

export const STATE_BY_CODE: Record<string, StateGeo> = Object.fromEntries(STATE_GEO.map((s) => [s.code, s]));
export const STATE_NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  STATE_GEO.map((s) => [s.name.toUpperCase(), s.code]),
);

/** Standardise whatever a source gives us ("texas", "TX", "Washington DC") to a 2-letter code. */
export function toStateCode(input: string | null | undefined): string | null {
  if (!input) return null;
  const v = input.trim().toUpperCase();
  if (v.length === 2 && STATE_BY_CODE[v]) return v;
  if (STATE_NAME_TO_CODE[v]) return STATE_NAME_TO_CODE[v];
  if (v === 'WASHINGTON DC' || v === 'WASHINGTON, DC' || v === 'D.C.' || v === 'DISTRICT OF COLUMBIA') return 'DC';
  return null;
}
