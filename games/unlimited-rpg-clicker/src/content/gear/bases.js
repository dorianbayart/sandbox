/** Families of items. `main` is the affix they always have, stronger than the others. */
export const BASES = {
  barrel: { label: 'Barrel', sprite: 'barrel', main: 'damage' },
  glove: { label: 'Glove', sprite: 'glove', main: 'click' },
  loader: { label: 'Loader', sprite: 'loader', main: 'speed' },
  scope: { label: 'Scope', sprite: 'scope', main: 'critChance' },
  fuse: { label: 'Fuse', sprite: 'fuse', main: 'blast' },
  plate: { label: 'Plate', sprite: 'plate', main: 'armor' },
  battery: { label: 'Battery', sprite: 'battery', main: 'offlineTime' },
  autopilot: { label: 'Autopilot', sprite: 'autopilot', main: 'offlineRate' },
  magnet: { label: 'Magnet', sprite: 'magnet', main: 'gold' },
};
