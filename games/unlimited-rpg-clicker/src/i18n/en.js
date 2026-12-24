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
  powers: {
    twin: { label: 'Twin', text: 'Fires one more shell' },
    piercing: { label: 'Piercing', text: 'Shells go through 2 enemies' },
    explosive: { label: 'Explosive', text: 'Shells explode for 40% of their damage' },
    conductor: { label: 'Conductor', text: 'Taps jump to 2 more enemies for 50%' },
    overload: { label: 'Overload', text: 'Kills have a 15% chance to explode for 3 cannon hits' },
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
      power && gear.powers[power].label,
      prefix && gear.affixes[prefix].prefix,
      gear.bases[base],
      suffix && gear.affixes[suffix].suffix,
    ]
      .filter(Boolean)
      .join(' '),

  menu: {
    intro: 'Pick a mode. Each one keeps its own progress, and earns a little gold while you are away.',
    language: 'Language',
    newGame: 'New game',
    progress: (stage, best) => `Stage ${stage}, best ${best}`,
  },

  /** tagline: the rule in short, for the menu on phones. */
  modes: {
    'boss-rush': {
      label: 'Boss Rush',
      tagline: 'Beat the bosses',
      rule: 'Tap the enemies to help your tank. Every 5th stage is a boss: beat it in 30 seconds, and tap its shots before they hit you.',
    },
    'chain-reaction': {
      label: 'Chain Reaction',
      tagline: 'Blow up the mines',
      rule: 'Mines blow up their neighbours, and long chains pay more. Choose which one to pop.',
    },
    survivor: {
      label: 'Survivor',
      tagline: 'Drive and stay alive',
      rule: 'Drive the tank, everything hunts you. Tap anywhere to push the enemies away. One defeat ends the run.',
    },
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
    cores: (count) => `You earn ${plural(count, 'core')} for the next runs.`,
    gearKept: 'You keep the gear you wear.',
    newRun: 'New run',
  },

  away: {
    title: 'Welcome back',
    gold: (gold) => `+${gold} gold`,
    text: ({ away, paid, rate }) =>
      `Earned while you were away for ${away}${paid ? `, paid for ${paid} at most` : ''}, at ${rate} of your income. Some gear improves both.`,
    continue: 'Continue',
  },

  restart: {
    button: (cores) => `Restart for +${plural(cores, 'core')}`,
    locked: (stage) => `Restart bonus from stage ${stage}`,
    title: 'Restart this mode?',
    text: (damage) =>
      `You go back to stage 1 and lose your gold, your upgrades and your bag. You keep the gear you wear, and +${damage} damage for good.`,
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
    powerGained: (power) => `${gear.powers[power].label} power`,
    powerLost: (power) => `${gear.powers[power].label} power lost`,
    noChange: 'No change',
    scrap: 'Scrap',
    scrapGold: (gold) => `+${gold} gold`,
  },
};
