import { RARITIES } from '../content/gear/rarities.js';
import { MAPS } from '../content/maps.js';
import { MODES } from '../content/modes/index.js';
import { UPGRADES } from '../content/upgrades.js';
import { BALANCE } from './balance.js';
import { Inventory } from './inventory.js';
import { generateItem } from './items.js';
import { distance, nearest } from './math.js';
import { updateEnemies } from './systems/enemies.js';
import { updateProjectiles } from './systems/projectiles.js';
import { createEnemy, updateSpawning } from './systems/spawning.js';
import { createTank, updateTank } from './systems/tank.js';
import { constrain, createWorld } from './world.js';

const MAX_STEP = 1 / 60;

const NEW_PROGRESS = {
  gold: 0,
  stage: 1,
  maxStage: 1, // since the last restart
  bestStage: 1, // ever
  kills: 0,
  cores: 0,
  bestChain: 1,
  income: 0, // smoothed gold per second, pays the offline earnings
  levels: {},
  gear: {}, // see Inventory
};

/**
 * Rules and state of a run. Knows nothing about the DOM or PixiJS:
 * the view reads the state every frame and listens to `emit(name, data)`
 * for what is only an instant (damage, explosion, stage...).
 */
export class Game {
  /** `factors` multiplies some stats: { range: 0.5 }. */
  constructor({ modeId, viewport, progress = {}, factors = {}, rng = Math.random, emit = () => {} }) {
    this.mode = MODES[modeId];
    this.viewport = viewport;
    this.factors = factors;
    this.rng = rng;
    this.emit = emit;
    this.input = { x: 0, y: 0 }; // direction asked by the player, length 0 to 1
    this.start({ ...NEW_PROGRESS, ...progress });
  }

  start(progress) {
    this.inventory = new Inventory(progress.gear);
    this.progress = { ...progress, levels: { ...progress.levels }, gear: this.inventory };
    this.earned = 0;
    this.isOver = false; // a run that ended waits for newRun()
    this.buildWorld();
    this.tank = createTank(this.world);
    this.tank.hp = this.stat('armor');
    constrain(this.world, this.tank);
    this.clearField();
  }

  // --- Reading ---

  get isBossStage() {
    return this.progress.stage % BALANCE.bossEvery === 0;
  }

  get mapId() {
    return this.mode.maps.findLast(({ from = 1 }) => this.progress.stage >= from).map;
  }

  /** 0 to 1. A boss not there yet is a boss in full health. */
  get bossHealth() {
    const boss = this.enemies.find(({ type }) => type.boss);
    return boss ? Math.max(0, boss.hp / boss.maxHp) : 1;
  }

  get quota() {
    return this.isBossStage ? 1 : this.mode.killsPerStage;
  }

  get coresOnRestart() {
    const { fromStage, cores } = BALANCE.restart;
    return this.progress.maxStage < fromStage ? 0 : cores(this.progress.maxStage);
  }

  level(id) {
    return this.progress.levels[id] ?? 0;
  }

  stat(id) {
    const { value, boostedByCores } = UPGRADES[id];
    const boost = boostedByCores ? 1 + this.progress.cores * BALANCE.restart.damagePerCore : 1;
    return value(this.level(id)) * boost * (1 + this.inventory.bonus(id)) * (this.factors[id] ?? 1);
  }

  cost(id) {
    const { cost, growth } = UPGRADES[id];
    return Math.ceil(cost * growth ** this.level(id));
  }

  isMaxed(id) {
    return this.level(id) >= (UPGRADES[id].max ?? Infinity);
  }

  canBuy(id) {
    return !this.isMaxed(id) && this.progress.gold >= this.cost(id);
  }

  scrapValue({ level, rarity }) {
    return Math.ceil(BALANCE.enemyGold(level) * BALANCE.loot.scrapKills * RARITIES[rarity].worth);
  }

  // --- Player actions ---

  buy(id) {
    if (!this.canBuy(id)) return false;
    const before = this.stat(id);
    this.progress.gold -= this.cost(id);
    this.progress.levels[id] = this.level(id) + 1;
    if (id === 'armor') this.tank.hp += this.stat(id) - before;
    return true;
  }

  /** `reach` widens the targets: a finger is less precise than a mouse. */
  tap(point, reach = 14) {
    if (this.isOver || this.tank.tapCooldown > 0) return;
    this.tank.tapCooldown = this.mode.tapCooldown;
    this.mode.onTap(this, point, reach);
  }

  /** Sells an item of the bag. */
  scrap(item) {
    if (!this.inventory.remove(item)) return false;
    this.progress.gold += this.scrapValue(item);
    return true;
  }

  /** Back to stage 1 without gold, upgrades nor bag, for a permanent damage bonus. The gear worn is kept. */
  restart() {
    if (!this.coresOnRestart) return false;
    this.startOver();
    return true;
  }

  startOver() {
    const { cores, bestStage, bestChain } = this.progress;
    const gear = { equipped: this.inventory.equipped };
    this.start({ ...NEW_PROGRESS, cores: cores + this.coresOnRestart, bestStage, bestChain, gear });
  }

  newRun() {
    this.isOver = false;
  }

  // --- Offline earnings, improved by the gear ---

  /** Share of the income, never better than playing. */
  get offlineRate() {
    return Math.min(1, BALANCE.offline.rate * (1 + this.inventory.bonus('offlineRate')));
  }

  get offlineMaxSeconds() {
    return BALANCE.offline.maxSeconds * (1 + this.inventory.bonus('offlineTime'));
  }

  grantOffline(seconds) {
    const gold = this.progress.income * this.offlineRate * Math.min(Math.max(0, seconds), this.offlineMaxSeconds);
    this.progress.gold += gold;
    return gold;
  }

  resize(viewport) {
    this.viewport = viewport;
    this.buildWorld();
    for (const body of [this.tank, ...this.enemies]) constrain(this.world, body);
  }

  // --- Building blocks for modes and projectiles ---

  /** Damage of one tap on the enemy under `point`, if there is one. */
  tapEnemy(point, reach) {
    const enemy = nearest(this.enemies, point);
    if (!enemy || distance(enemy, point) > enemy.radius + reach) return;
    this.strike(enemy, this.stat('click'));
  }

  /** Destroys the enemy projectile under `point`. Returns false if there is none. */
  tapShot(point, reach) {
    const shot = nearest(this.shotsWithin(point, reach), point);
    if (shot) this.destroyShot(shot);
    return Boolean(shot);
  }

  /** The enemy projectiles that touch a circle. */
  shotsWithin(point, radius) {
    return this.projectiles.filter((shot) => shot.type.hostile && distance(shot, point) <= shot.radius + radius);
  }

  destroyShot(shot) {
    this.projectiles.splice(this.projectiles.indexOf(shot), 1);
    this.emit('explosion', { x: shot.x, y: shot.y, radius: shot.radius * 2 });
  }

  /** Without a position, away from the tank. */
  spawn(typeId, position) {
    this.enemies.push(createEnemy(this, typeId, position));
  }

  damageTank(amount) {
    this.tank.hp -= amount;
    this.emit('tankHit', { x: this.tank.x, y: this.tank.y - this.tank.radius, amount });
  }

  /** Damage of a tap: may be critical, and triggers the powers. */
  strike(enemy, base) {
    const { chance, multiplier } = BALANCE.crit;
    const crit = this.rng() < chance + this.inventory.bonus('critChance');
    const amount = base * (crit ? multiplier * (1 + this.inventory.bonus('critPower')) : 1);
    this.damage(enemy, amount, { crit });
    this.trigger('onTapHit', enemy, amount);
  }

  /** Calls a hook of the legendary powers worn. */
  trigger(hook, ...args) {
    for (const power of this.inventory.powers) power[hook]?.(this, ...args);
  }

  damage(enemy, amount, { crit = false, chain = 1 } = {}) {
    // One hit can reach several enemies, and the first deaths can end the stage: the others are not there any more.
    if (enemy.hp <= 0 || !this.enemies.includes(enemy)) return;
    if (enemy.type.boss) amount *= 1 + this.inventory.bonus('boss');
    enemy.hp -= amount;
    enemy.flash = 0.08;
    enemy.chain = Math.max(enemy.chain, chain);
    this.emit('damage', { x: enemy.x, y: enemy.y - enemy.radius, amount, crit });
    if (enemy.hp <= 0) this.kill(enemy);
  }

  enemiesWithin(point, radius) {
    return this.enemies.filter((enemy) => distance(enemy, point) < radius);
  }

  /** Runs `action` later, unless the field is cleared in the meantime. */
  schedule(delay, action) {
    this.scheduled.push({ delay, action });
  }

  /** The tank is destroyed or the boss got away: same price. reason: 'tank' or 'boss'. */
  lose(reason) {
    const { stage, bestStage } = this.progress;
    if (this.mode.endsOnDefeat) {
      const cores = this.coresOnRestart;
      this.startOver(); // at once, so that closing the page does not save the run
      this.isOver = true;
      this.emit('gameOver', { reason, stage, bestStage, cores });
      return;
    }
    this.tank.hp = reason === 'tank' ? this.stat('armor') : this.tank.hp;
    this.clearField();
    this.enterStage(Math.max(1, stage - BALANCE.stagesLostOnDefeat));
    this.spawnDelay = BALANCE.respiteAfterDefeat;
    this.emit('defeat', { reason, from: stage, to: this.progress.stage });
  }

  // --- Stages ---

  kill(enemy) {
    const { progress, mode } = this;
    this.enemies.splice(this.enemies.indexOf(enemy), 1);
    const gold = enemy.gold * (mode.reward?.(enemy) ?? 1) * (1 + this.inventory.bonus('gold'));
    progress.gold += gold;
    this.earned += gold;
    progress.bestChain = Math.max(progress.bestChain, enemy.chain);
    progress.kills++;
    this.emit('kill', { x: enemy.x, y: enemy.y, enemy });
    mode.onKill?.(this, enemy);
    enemy.type.onDeath?.(this, enemy);
    this.trigger('onKill', enemy);
    this.dropLoot(enemy);
    if (progress.kills >= this.quota) this.enterStage(progress.stage + 1);
  }

  dropLoot({ x, y, type }) {
    if (!type.boss && this.rng() >= BALANCE.loot.perStage / this.mode.killsPerStage) return;
    const item = generateItem({ mode: this.mode, level: this.progress.stage, fromBoss: type.boss, rng: this.rng });
    const discarded = this.inventory.add(item);
    if (discarded) this.progress.gold += this.scrapValue(discarded);
    if (discarded !== item) this.emit('loot', { x, y, item });
  }

  enterStage(stage) {
    const { progress } = this;
    const leavingBoss = this.isBossStage;
    const oldMap = this.mapId;
    progress.stage = stage;
    progress.maxStage = Math.max(progress.maxStage, stage);
    progress.bestStage = Math.max(progress.bestStage, stage);
    progress.kills = 0;
    const isNewMap = this.mapId !== oldMap;
    if (isNewMap) {
      this.buildWorld();
      constrain(this.world, this.tank);
    }
    // Between two normal stages the field stays, so that a chain is never cut.
    if (this.isBossStage || leavingBoss || isNewMap) this.clearField();
    this.emit('stage', { stage, boss: this.isBossStage, newMap: isNewMap ? this.mapId : null });
  }

  buildWorld() {
    this.world = createWorld(MAPS[this.mapId], this.viewport);
  }

  clearField() {
    this.enemies = [];
    this.projectiles = [];
    this.scheduled = [];
    this.spawnDelay = 0;
    this.bossTime = BALANCE.bossTime;
  }

  // --- Time ---

  update(elapsed) {
    const steps = Math.ceil(elapsed / MAX_STEP);
    for (let i = 0; i < steps && !this.isOver; i++) this.step(elapsed / steps);
  }

  step(dt) {
    updateSpawning(this, dt);
    updateTank(this, dt);
    updateProjectiles(this, dt);
    updateEnemies(this, dt);
    this.runScheduled(dt);
    this.updateBossTimer(dt);
    this.updateIncome(dt);
  }

  runScheduled(dt) {
    for (const task of this.scheduled) task.delay -= dt;
    const due = this.scheduled.filter((task) => task.delay <= 0);
    this.scheduled = this.scheduled.filter((task) => task.delay > 0);
    for (const task of due) task.action();
  }

  updateBossTimer(dt) {
    if (!this.isBossStage || !this.enemies.length) return; // the clock waits for the boss
    this.bossTime -= dt;
    if (this.bossTime <= 0) this.lose('boss');
  }

  updateIncome(dt) {
    this.progress.income += (this.earned / dt - this.progress.income) * Math.min(1, dt / 30);
    this.earned = 0;
  }
}
