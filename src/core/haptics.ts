import { useSettings } from './settings';
/** Short vibration (Android). iPhone browsers ignore it. */
export function buzz(ms = 6) {
  try { if (useSettings.getState().haptics && 'vibrate' in navigator) navigator.vibrate(ms); } catch { /* not allowed */ }
}
