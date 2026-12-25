import { ENEMIES } from '../content/enemies.js';
import { MAPS, mapAt } from '../content/maps.js';
import { t } from '../i18n/index.js';

/** What a stage brings that the ones before did not have: a kind of enemy, or other walls. */
export const newsOf = ({ enemies }, stage) => {
  const newcomer = enemies.find(({ from }) => from === stage);
  if (newcomer) return t.news[ENEMIES[newcomer.type].sprite];
  if (mapAt(stage) === mapAt(stage - 1)) return null;
  return mapAt(stage - 1) === MAPS[0] ? t.news.walls : t.news.otherWalls;
};
