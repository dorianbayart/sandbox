import { weapons } from './weapons.en.js';

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

const gear = {
  bases: {
    barrel: 'Barrel',
    glove: 'Glove',
    loader: 'Loader',
    scope: 'Scope',
    fuse: 'Fuse',
    plate: 'Plate',
    battery: 'Battery',
    autopilot: 'Autopilot',
    magnet: 'Magnet',
  },
  affixes: {
    damage: { label: 'cannon', prefix: 'Heavy', suffix: 'of Ruin' },
    click: { label: 'tap', prefix: 'Eager', suffix: 'of the Fist' },
    speed: { label: 'fire rate', prefix: 'Swift', suffix: 'of Haste' },
    range: { label: 'range', prefix: 'Keen', suffix: 'of the Hawk' },
    blast: { label: 'blast radius', prefix: 'Volatile', suffix: 'of Thunder' },
    armor: { label: 'armor', prefix: 'Sturdy', suffix: 'of the Bear' },
    critChance: { label: 'critical chance', prefix: 'Lucky', suffix: 'of Fortune' },
    critPower: { label: 'critical damage', prefix: 'Cruel', suffix: 'of Pain' },
    boss: { label: 'damage to bosses', prefix: 'Royal', suffix: 'of the Hunter' },
    offlineTime: { label: 'offline time', prefix: 'Patient', suffix: 'of the Long Night' },
    offlineRate: { label: 'offline gold', prefix: 'Tireless', suffix: 'of the Sleeper' },
    gold: { label: 'gold', prefix: 'Gilded', suffix: 'of Greed' },
  },
  rarities: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
};

const reasons = { tank: 'Tank destroyed', boss: 'The boss got away' };

export const en = {
  locale: 'en',
  name: 'English',
  percent: (value) => `${value}%`,

  /** 45 min, 1h, 2h 30. */
  duration: (hours, minutes) => {
    if (!hours) return `${minutes} min`;
    return minutes ? `${hours}h ${String(minutes).padStart(2, '0')}` : `${hours}h`;
  },

  itemName: ({ base, prefix, suffix, power }) =>
    [
      prefix && gear.affixes[prefix].prefix,
      gear.bases[base],
      suffix && gear.affixes[suffix].suffix,
      power && `(${weapons[power].label})`,
    ]
      .filter(Boolean)
      .join(' '),

  weapons,

  /** The special weapons of the run, chosen after the bosses. */
  arsenal: {
    title: 'Special weapons',
    choose: 'Choose a weapon',
    more: (count) => `${count} more to choose after this one.`,
    fresh: 'New',
    rank: (rank) => `Rank ${rank}`,
    upgrade: (from, to) => `Rank ${from} → ${to}`,
    owned: 'Your weapons',
    none: 'Each boss you beat lets you choose a special weapon. They add up, until you restart.',
    button: (count) => `Special weapons: ${count}`,
    close: 'Close',
  },

  menu: {
    language: 'Language',
    newGame: 'New game',
    progress: (stage, best) => `Stage\u00a0${stage}, best\u00a0${best}`,
    saves: 'My games',
    install: 'Install',
    update: 'Update',
  },

  /** tagline: a few words for the menu. rule: shown when the mode opens. */
  modes: {
    'boss-rush': {
      label: 'Boss Rush',
      tagline: 'Bosses shoot back',
      rule: 'Tap the enemies and their shots. A boss comes every 5 stages: you have 30 seconds to beat it.',
    },
    'chain-reaction': {
      label: 'Chain Reaction',
      tagline: 'Blow it all up',
      rule: 'A mine takes its neighbours with it: the longer the chain, the more it pays.',
    },
    survivor: {
      label: 'Survivor',
      tagline: 'Dodge and survive',
      rule: 'Drive your tank, everything hunts you. Tap anywhere to push the enemies back. One defeat ends the run.',
    },
  },

  /** Said the first time a stage brings something new. The enemies are named by their sprite. */
  news: {
    walls: 'Walls! They stop every shot.',
    otherWalls: 'New ground: the walls have moved.',
    cluster: 'New enemy, the cluster: it bursts into three.',
    brute: 'New enemy, the brute: slow, but tough.',
    gunner: 'New enemy, the gunner: tap to destroy its shots.',
  },

  upgrades: {
    damage: 'Cannon',
    click: 'Tap',
    speed: 'Fire rate',
    range: 'Range',
    blast: 'Blast radius',
    armor: 'Armor',
  },

  hud: {
    back: '← Modes',
    stage: (stage) => `Stage ${stage}`,
    stageProgress: 'Stage progress',
    bossTime: (seconds) => `Boss ${seconds}s`,
    bossArrives: 'Boss!',
    gold: 'gold',
    level: (level, value) => `Lv ${level}, ${value}`,
    max: 'Max',
    legendary: (name, power) => `Legendary! ${name}: ${power.toLowerCase()}`,
  },

  defeat: {
    reasons,
    stages: (from, to) => `Stage ${from} → ${to}`,
    lost: (count) => (count ? `You lost ${plural(count, 'stage')}.` : 'You start the stage again.'),
    gameOver: 'Game over',
    at: (reason, stage) => `${reasons[reason]} at stage ${stage}`,
    record: 'Your best run so far.',
    best: (stage) => `Your best: stage ${stage}.`,
    stronger: (gain) => `Your damage is multiplied by ${gain} for the next runs.`,
    gearKept: 'You keep the gear you wear.',
    newRun: 'New run',
  },

  away: {
    title: 'Welcome back',
    gold: (gold) => `+${gold} gold`,
    text: ({ away, paid, rate }) =>
      `While you were away (${away}), your tank kept going at ${rate} of its usual pace${paid ? `, for ${paid} at most` : ''}. Some gear improves these gains.`,
    continue: 'Continue',
  },

  /** Moving the games to another device, or to the installed app. */
  saves: {
    title: 'My games',
    none: 'Not started yet',
    erase: 'Erase',
    eraseAll: 'Erase everything',
    ask: (mode) => `Erase ${mode}?`,
    askAll: 'Erase all your games?',
    loss: 'You will lose everything: stage, record, gear and damage bonus.',
    cancel: 'Cancel',
    move: 'To play on another device:',
    copy: 'Copy a code',
    copied: 'Copied',
    byHand: 'Copy the selected text:',
    paste: 'Paste a code',
    import: 'To bring your games back, paste a code here:',
    invalid: 'This code does not work. Is it complete?',
    game: (mode, stage) => `${mode}: stage ${stage}`,
    confirm: 'Replace my games',
    close: 'Close',
  },

  install: {
    title: 'Install the game',
    text: 'In Safari, tap the Share button, then “Add to Home Screen”. The app starts with its own saves: use the “My games” button to bring yours.',
    close: 'Got it',
  },

  restart: {
    button: (gain) => `Restart for ×${gain} damage`,
    locked: (stage) => `Restart bonus from stage ${stage}`,
    title: 'Restart this mode?',
    text: (gain) =>
      `You go back to stage 1 and lose your gold, your upgrades, your special weapons and your bag. You keep the gear you wear, your damage is multiplied by ${gain} for good, and there will be other weapons to choose.`,
    cancel: 'Keep playing',
    confirm: 'Restart',
    done: 'Back to stage 1, stronger.',
  },

  gear: {
    ...gear,
    title: 'Gear',
    close: 'Close',
    bag: 'Bag',
    fresh: (count) => `${count} new`,
    worn: 'You wear',
    swapWith: 'Swap it with',
    hint: 'Tap an item to compare it with what you wear.',
    empty: 'Your bag is empty. Enemies drop items, and bosses always do.',
    emptySlot: 'Empty slot',
    rarityLevel: (rarity, level) => `${gear.rarities[rarity]}, level ${level}`,
    swap: 'Swap',
    equip: 'Equip',
    swapLabel: (worn, item) => `Swap ${worn} for ${item}`,
    equipLabel: (item) => `Equip ${item}`,
    powerGained: (power) => `Weapon: ${weapons[power].label}`,
    powerLost: (power) => `Weapon lost: ${weapons[power].label}`,
    noChange: 'No change',
    discard: 'Throw away',
  },
};
