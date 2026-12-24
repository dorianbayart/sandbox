const FUSE = 0.12;
const BLAST_DAMAGE = 0.6; // share of the exploding mine's health
const GOLD = 0.3; // mines are many, each pays less
const CHAIN_BONUS = 0.25;

const explode = (game, mine) => {
  const radius = game.stat('blast');
  game.emit('explosion', { x: mine.x, y: mine.y, radius });
  for (const enemy of game.enemiesWithin(mine, radius)) {
    game.damage(enemy, mine.maxHp * BLAST_DAMAGE, { chain: mine.chain + 1 });
  }
};

export const chainReaction = {
  label: 'Chain Reaction',
  tagline: 'Blow up the mines', // the rule in short, for the menu on phones
  rule: 'Mines blow up their neighbours, and long chains pay more. Choose which one to pop.',
  icon: ['mine'],
  map: 'field',
  control: 'auto',
  projectile: 'shell',
  enemies: [{ type: 'mine', weight: 1 }],
  boss: 'bossMine',
  crowd: 20,
  killsPerStage: 24,
  tapCooldown: 0,
  shop: ['damage', 'click', 'speed', 'blast'],

  onTap: (game, point, reach) => game.tapEnemy(point, reach),
  onKill: (game, mine) => game.schedule(FUSE, () => explode(game, mine)),
  reward: (mine) => GOLD * (1 + CHAIN_BONUS * (mine.chain - 1)),
};
