// The welcome animation plays once each time the app starts. This flag lives only in
// memory, so it resets when the app is closed and opened again.
let played = false;

export function introPlayed() {
  return played;
}

export function markIntroPlayed() {
  played = true;
}
