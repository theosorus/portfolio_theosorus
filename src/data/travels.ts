/** Countries visited, in display order. Names and details: `aboutme.travel.places` in the translations. */
export const TRAVELS = [
  { key: 'japan', lat: 35.68, lon: 139.69 }, // Tokyo
  { key: 'nepal', lat: 28.2, lon: 84.6 },
  { key: 'china', lat: 39.9, lon: 116.4 }, // Beijing
  { key: 'iceland', lat: 64.9, lon: -18.6 },
  { key: 'england', lat: 51.51, lon: -0.13 }, // London
  { key: 'spain', lat: 40.2, lon: -3.6 },
  { key: 'croatia', lat: 44.7, lon: 15.6 },
  { key: 'sardinia', lat: 40.1, lon: 9.0 },
  { key: 'belgium', lat: 50.44, lon: 5.97 }, // Spa-Francorchamps
  { key: 'germany', lat: 48.27, lon: 7.72 }, // Europa-Park, Rust
  { key: 'hungary', lat: 47.58, lon: 19.25 }, // Hungaroring
] as const;

/** Where the trips start from. */
export const HOME = { lat: 43.6, lon: 1.44 }; // Toulouse
