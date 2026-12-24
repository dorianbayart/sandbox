const NBSP = '\u00a0';

const plural = (count, word) => `${count}${NBSP}${word}${count > 1 ? 's' : ''}`;

/** Adjectives follow the name and agree with it: [masculine, feminine], or one form for both. */
const gear = {
  bases: {
    barrel: 'Canon',
    glove: 'Gant',
    loader: 'Chargeur',
    scope: 'Viseur',
    fuse: 'Mèche',
    plate: 'Plaque',
    battery: 'Batterie',
    autopilot: 'Autopilote',
    magnet: 'Aimant',
  },
  affixes: {
    damage: { label: 'canon', prefix: ['lourd', 'lourde'], suffix: 'de la Ruine' },
    click: { label: 'tap', prefix: ['zélé', 'zélée'], suffix: 'du Poing' },
    speed: { label: 'cadence de tir', prefix: 'rapide', suffix: 'de la Hâte' },
    range: { label: 'portée', prefix: ['perçant', 'perçante'], suffix: 'du Faucon' },
    blast: { label: 'rayon d’explosion', prefix: ['volatil', 'volatile'], suffix: 'du Tonnerre' },
    armor: { label: 'blindage', prefix: 'robuste', suffix: 'de l’Ours' },
    critChance: { label: 'chances de critique', prefix: ['chanceux', 'chanceuse'], suffix: 'de la Fortune' },
    critPower: { label: 'dégâts critiques', prefix: ['cruel', 'cruelle'], suffix: 'de la Douleur' },
    boss: { label: 'dégâts aux boss', prefix: ['royal', 'royale'], suffix: 'du Chasseur' },
    offlineTime: { label: 'durée hors ligne', prefix: ['patient', 'patiente'], suffix: 'de la Longue Nuit' },
    offlineRate: { label: 'or hors ligne', prefix: 'infatigable', suffix: 'du Dormeur' },
    gold: { label: 'or', prefix: ['doré', 'dorée'], suffix: 'de l’Avarice' },
  },
  powers: {
    twin: { label: 'Jumeau', text: 'Tire un obus de plus' },
    piercing: { label: 'Transpercement', text: `Les obus traversent 2${NBSP}ennemis` },
    explosive: { label: 'Explosion', text: `Les obus explosent pour 40${NBSP}% de leurs dégâts` },
    conductor: { label: 'Conduction', text: `Les taps rebondissent sur 2${NBSP}autres ennemis pour 50${NBSP}%` },
    overload: { label: 'Surcharge', text: `Un ennemi tué a 15${NBSP}% de chances d’exploser pour 3${NBSP}tirs de canon` },
  },
  rarities: { common: 'Commun', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' },
};

const FEMININE = new Set(['fuse', 'plate', 'battery']);

const agree = (adjective, base) => (Array.isArray(adjective) ? adjective[FEMININE.has(base) ? 1 : 0] : adjective);

const reasons = { tank: 'Tank détruit', boss: 'Le boss s’est enfui' };

export const fr = {
  locale: 'fr',
  name: 'Français',
  percent: (value) => `${value}${NBSP}%`,

  duration: (hours, minutes) => {
    if (!hours) return `${minutes}${NBSP}min`;
    return minutes ? `${hours}${NBSP}h${NBSP}${String(minutes).padStart(2, '0')}` : `${hours}${NBSP}h`;
  },

  itemName: ({ base, prefix, suffix, power }) => {
    const name = [
      gear.bases[base],
      prefix && agree(gear.affixes[prefix].prefix, base),
      suffix && gear.affixes[suffix].suffix,
    ]
      .filter(Boolean)
      .join(' ');
    return power ? `${name} (${gear.powers[power].label})` : name;
  },

  menu: {
    intro: 'Choisis un mode. Chacun garde sa propre progression, et rapporte un peu d’or en ton absence.',
    language: 'Langue',
    newGame: 'Nouvelle partie',
    progress: (stage, best) => `Étape ${stage}, record ${best}`,
  },

  modes: {
    'boss-rush': {
      label: 'Boss Rush',
      tagline: 'Bats les boss',
      rule: `Tape les ennemis pour aider ton tank. Toutes les 5${NBSP}étapes, un boss${NBSP}: bats-le en 30${NBSP}secondes, et tape ses tirs avant qu’ils te touchent.`,
    },
    'chain-reaction': {
      label: 'Réaction en chaîne',
      tagline: 'Fais sauter les mines',
      rule: 'Les mines font exploser leurs voisines, et les longues chaînes rapportent plus. À toi de choisir laquelle déclencher.',
    },
    survivor: {
      label: 'Survie',
      tagline: 'Pilote et reste en vie',
      rule: 'Pilote le tank, tout le monde te chasse. Tape n’importe où pour repousser les ennemis. Une défaite termine la partie.',
    },
  },

  upgrades: {
    damage: 'Canon',
    click: 'Tap',
    speed: 'Cadence',
    range: 'Portée',
    blast: 'Explosion',
    armor: 'Blindage',
  },

  hud: {
    back: '← Modes',
    stage: (stage) => `Étape ${stage}`,
    stageProgress: 'Progression de l’étape',
    bossTime: (seconds) => `Boss ${seconds}${NBSP}s`,
    bossArrives: `Boss${NBSP}!`,
    gold: 'or',
    level: (level, value) => `Niv.${NBSP}${level}, ${value}`,
    max: 'Max',
    legendary: (name, power) => `Légendaire${NBSP}! ${name}${NBSP}: ${power.toLowerCase()}`,
  },

  defeat: {
    reasons,
    stages: (from, to) => `Étape ${from} → ${to}`,
    lost: (count) => (count ? `Tu perds ${plural(count, 'étape')}.` : 'Tu recommences l’étape.'),
    gameOver: 'Partie terminée',
    at: (reason, stage) => `${reasons[reason]} à l’étape ${stage}`,
    record: 'Ta meilleure partie jusqu’ici.',
    best: (stage) => `Ton record${NBSP}: étape ${stage}.`,
    cores: (count) => `Tu gagnes ${count}${NBSP}${count > 1 ? 'noyaux' : 'noyau'} pour les prochaines parties.`,
    gearKept: 'Tu gardes l’équipement que tu portes.',
    newRun: 'Nouvelle partie',
  },

  away: {
    title: 'Te revoilà',
    gold: (gold) => `+${gold} or`,
    text: ({ away, paid, rate }) =>
      `Gagné pendant ton absence de ${away}${paid ? ` (${paid} payée au maximum)` : ''}, à ${rate} de tes gains. Certains équipements améliorent la durée et le taux.`,
    continue: 'Continuer',
  },

  restart: {
    button: (cores) => `Recommencer pour +${cores}${NBSP}${cores > 1 ? 'noyaux' : 'noyau'}`,
    locked: (stage) => `Bonus de redémarrage dès l’étape ${stage}`,
    title: `Recommencer ce mode${NBSP}?`,
    text: (damage) =>
      `Tu repars à l’étape 1 et tu perds ton or, tes améliorations et ton sac. Tu gardes l’équipement que tu portes, et +${damage} de dégâts pour toujours.`,
    cancel: 'Continuer à jouer',
    confirm: 'Recommencer',
    done: 'Retour à l’étape 1, en plus fort.',
  },

  gear: {
    ...gear,
    title: 'Équipement',
    close: 'Fermer',
    bag: 'Sac',
    fresh: (count) => (count > 1 ? `${count} nouveaux` : `${count} nouveau`),
    worn: 'Tu portes',
    swapWith: 'L’échanger avec',
    hint: 'Tape un objet pour le comparer à ce que tu portes.',
    empty: 'Ton sac est vide. Les ennemis laissent tomber des objets, et les boss à chaque fois.',
    emptySlot: 'Emplacement vide',
    rarityLevel: (rarity, level) => `${gear.rarities[rarity]}, niveau ${level}`,
    swap: 'Échanger',
    equip: 'Équiper',
    swapLabel: (worn, item) => `Échanger ${worn} contre ${item}`,
    equipLabel: (item) => `Équiper ${item}`,
    powerGained: (power) => `Pouvoir ${gear.powers[power].label}`,
    powerLost: (power) => `Pouvoir ${gear.powers[power].label} perdu`,
    noChange: 'Aucun changement',
    scrap: 'Recycler',
    scrapGold: (gold) => `+${gold} or`,
  },
};
