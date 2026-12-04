/**
 * Tells speech from room noise, frame by frame.
 * - Keeps a running "room level" that drops fast and rises slowly, so steady sounds (fan, traffic, hum) become the new normal.
 * - Speech must stand clearly above that level AND be tonal (low spectral flatness); hiss and whooshes are flat.
 * - It must last a few frames to open (a click doesn't), and stays open briefly between syllables.
 */
export function createVad({ margin = 9, maxFlat = 0.6, openMs = 40, holdMs = 350 } = {}) {
  let floor = NaN, since = -1, lastVoice = -Infinity;
  return {
    /** `db`: speech-band energy in dB. `flat`: spectral flatness 0 (tonal) … 1 (noise). Returns true while voice is present. */
    frame(db: number, flat: number, t: number): boolean {
      if (Number.isNaN(floor)) floor = db;
      const loud = db > floor + margin && flat < maxFlat;
      if (db < floor) floor += (db - floor) * 0.2;            // quiet: follow down fast
      else if (!loud) floor += (db - floor) * 0.01;           // steady louder room: learn it over a few seconds
      else if (since >= 0 && t - since > 4000) floor += (db - floor) * 0.01; // unbroken for 4 s+: speech has gaps, so it's the room
      else floor += (db - floor) * 0.0005;                    // speech: barely move
      if (loud) { if (since < 0) since = t; if (t - since >= openMs) lastVoice = t; }
      else since = -1;
      return t - lastVoice <= holdMs;
    },
  };
}
