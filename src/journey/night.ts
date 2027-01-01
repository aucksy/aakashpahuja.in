// Some scenes are black in both worlds (the watch wall, the rocket). While one of
// them fills the screen, the fixed labels and switches turn light.
const on = new Set<string>();

export function setNight(scene: string, dark: boolean) {
  if (on.has(scene) === dark) return;
  if (dark) on.add(scene);
  else on.delete(scene);
  document.documentElement.toggleAttribute('data-night', on.size > 0);
}
