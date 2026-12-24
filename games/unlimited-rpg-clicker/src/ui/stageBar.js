import { clamp } from '../core/math.js';
import { t } from '../i18n/index.js';
import { h, setText } from './dom.js';

/** Stage number and progress: one segment per kill, or the health of the boss in a single one. */
export class StageBar {
  constructor(root) {
    this.stage = root.querySelector('#stage');
    this.goal = root.querySelector('#goal');
    this.bar = root.querySelector('#progress');
    this.fills = [];
  }

  render(game) {
    const { isBossStage, quota, progress } = game;
    const value = isBossStage ? game.bossHealth : progress.kills;
    setText(this.stage, t.hud.stage(progress.stage));
    setText(this.goal, isBossStage ? t.hud.bossTime(Math.ceil(game.bossTime)) : `${progress.kills}/${quota}`);

    if (this.fills.length !== quota) this.build(quota);
    this.bar.classList.toggle('boss', isBossStage);
    this.bar.ariaValueNow = String(Math.round((value / quota) * 100));
    this.fills.forEach((fill, i) => {
      const scale = String(clamp(value - i, 0, 1));
      if (fill.style.scale !== `${scale} 1`) fill.style.scale = `${scale} 1`;
    });
  }

  build(segments) {
    this.fills = Array.from({ length: segments }, () => h('i'));
    this.bar.replaceChildren(...this.fills.map((fill) => h('span', {}, fill)));
  }
}
