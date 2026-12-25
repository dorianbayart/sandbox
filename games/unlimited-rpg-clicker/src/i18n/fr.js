const NBSP = '\u00a0';

const plural = (count, one, many = `${one}s`) => `${count}${NBSP}${count > 1 ? many : one}`;

/**
 * Written for French, not translated word for word.
 * Adjectives follow the name and agree with it: [masculine, feminine], or one form for both.
 */
const gear = {
  bases: {
    barrel: 'Canon',
    glove: 'Gant',
    loader: 'Chargeur',
    scope: 'Viseur',
    fuse: 'Mèche',
    plate: 'Cuirasse',
    battery: 'Batterie',
    autopilot: 'Autopilote',
    magnet: 'Aimant',
  },
  // The labels come after a percentage: +12 % de portée.
  affixes: {
    damage: { label: 'de dégâts du canon', prefix: ['lourd', 'lourde'], suffix: 'du Carnage' },
    click: { label: 'de force de frappe', prefix: ['nerveux', 'nerveuse'], suffix: 'du Cogneur' },
    speed: { label: 'de cadence de tir', prefix: ['fulgurant', 'fulgurante'], suffix: 'de l’Éclair' },
    range: { label: 'de portée', prefix: ['vigilant', 'vigilante'], suffix: 'du Faucon' },
    blast: { label: 'de rayon d’explosion', prefix: 'instable', suffix: 'du Tonnerre' },
    armor: { label: 'de blindage', prefix: 'robuste', suffix: 'de l’Ours' },
    critChance: { label: 'de chances de critique', prefix: ['chanceux', 'chanceuse'], suffix: 'de la Fortune' },
    critPower: { label: 'de dégâts critiques', prefix: ['cruel', 'cruelle'], suffix: 'du Bourreau' },
    boss: { label: 'de dégâts contre les boss', prefix: 'régicide', suffix: 'du Chasseur' },
    offlineTime: { label: 'de durée des gains hors ligne', prefix: ['patient', 'patiente'], suffix: 'de l’Hibernation' },
    offlineRate: { label: 'de gains hors ligne', prefix: 'infatigable', suffix: 'du Rentier' },
    gold: { label: 'd’or', prefix: ['doré', 'dorée'], suffix: 'du Pactole' },
  },
  powers: {
    twin: { label: 'Tir jumelé', text: 'Tire un obus de plus' },
    piercing: { label: 'Tir perforant', text: `Les obus traversent 2${NBSP}ennemis` },
    explosive: { label: 'Obus explosifs', text: `Les obus explosent et infligent 40${NBSP}% de leurs dégâts alentour` },
    conductor: { label: 'Arc électrique', text: `Tes frappes ricochent sur 2${NBSP}autres ennemis, à 50${NBSP}% de leur force` },
    overload: { label: 'Surcharge', text: `Un ennemi abattu a 15${NBSP}% de chances d’exploser avec la force de 3${NBSP}obus` },
  },
  rarities: { common: 'Commun', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' },
};

const FEMININE = new Set(['fuse', 'plate', 'battery']);

const agree = (adjective, base) => (Array.isArray(adjective) ? adjective[FEMININE.has(base) ? 1 : 0] : adjective);

const reasons = { tank: 'Tank détruit', boss: 'Le boss t’a échappé' };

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
    language: 'Langue',
    newGame: 'Nouvelle partie',
    progress: (stage, best) => `Niveau${NBSP}${stage}, record${NBSP}${best}`,
  },

  /** The names of the modes stay in English, as players know them. */
  modes: {
    'boss-rush': {
      label: 'Boss Rush',
      tagline: 'Les boss ripostent',
      rule: `Tape sur les ennemis et sur leurs tirs. Un boss débarque tous les 5${NBSP}niveaux${NBSP}: tu as 30${NBSP}secondes pour l’abattre.`,
    },
    'chain-reaction': {
      label: 'Chain Reaction',
      tagline: 'Fais tout sauter',
      rule: `Une mine qui saute emporte ses voisines${NBSP}: plus la chaîne est longue, plus ça rapporte.`,
    },
    survivor: {
      label: 'Survivor',
      tagline: 'Esquive et survis',
      rule: 'Pilote ton tank, ils sont tous à tes trousses. Tape n’importe où pour les repousser. Une seule défaite et c’est fini.',
    },
  },

  /** Said the first time a stage brings something new. The enemies are named by their sprite. */
  news: {
    walls: `Des murs${NBSP}! Ils arrêtent tous les tirs.`,
    otherWalls: `Nouveau terrain${NBSP}: les murs ont changé de place.`,
    cluster: `Nouvel ennemi, la grappe${NBSP}: elle éclate en trois.`,
    brute: `Nouvel ennemi, le blindé${NBSP}: lent, mais coriace.`,
    gunner: `Nouvel ennemi, le tireur${NBSP}: tape pour détruire ses tirs.`,
  },

  upgrades: {
    damage: 'Canon',
    click: 'Frappe',
    speed: 'Cadence',
    range: 'Portée',
    blast: 'Explosion',
    armor: 'Blindage',
  },

  hud: {
    back: '← Modes',
    stage: (stage) => `Niveau ${stage}`,
    stageProgress: 'Progression du niveau',
    bossTime: (seconds) => `Boss ${seconds}${NBSP}s`,
    bossArrives: `Un boss arrive${NBSP}!`,
    gold: 'or',
    level: (level, value) => `Rang${NBSP}${level}, ${value}`, // "niveau" is the stage
    max: 'Max',
    legendary: (name, power) => `Objet légendaire${NBSP}! ${name}${NBSP}: ${power.toLowerCase()}`,
  },

  defeat: {
    reasons,
    stages: (from, to) => `Niveau ${from} → ${to}`,
    lost: (count) => (count ? `Tu recules de ${plural(count, 'niveau', 'niveaux')}.` : 'Tu reprends ce niveau au début.'),
    gameOver: 'Game over',
    at: (reason, stage) => `${reasons[reason]} au niveau ${stage}`,
    record: `Ta meilleure partie${NBSP}!`,
    best: (stage) => `Ton record${NBSP}: niveau ${stage}.`,
    stronger: (gain) => `Tes dégâts sont multipliés par ${gain} pour les prochaines parties.`,
    gearKept: 'L’équipement que tu portes est conservé.',
    newRun: 'Rejouer',
  },

  away: {
    title: `Te revoilà${NBSP}!`,
    gold: (gold) => `+${gold} d’or`,
    text: ({ away, paid, rate }) =>
      `En ton absence (${away}), ton tank a tourné à ${rate} de son rythme habituel${paid ? `, pendant ${paid} au maximum` : ''}. Certains équipements améliorent ces gains.`,
    continue: 'Continuer',
  },

  restart: {
    button: (gain) => `Nouveau départ${NBSP}: dégâts ×${gain}`,
    locked: (stage) => `Nouveau départ possible au niveau ${stage}`,
    title: `Prendre un nouveau départ${NBSP}?`,
    text: (gain) =>
      `Tu reviens au niveau 1, sans ton or, tes améliorations ni le contenu de ton sac. En échange, tu gardes l’équipement que tu portes, et tes dégâts sont multipliés par ${gain} pour toujours.`,
    cancel: 'Pas maintenant',
    confirm: 'Repartir de zéro',
    done: `Retour au niveau 1, mais plus fort${NBSP}!`,
  },

  gear: {
    ...gear,
    title: 'Équipement',
    close: 'Fermer',
    bag: 'Sac',
    fresh: (count) => (count > 1 ? `${count} nouveaux` : `${count} nouveau`),
    worn: 'Équipé',
    swapWith: 'Équiper à la place de',
    hint: 'Touche un objet pour le comparer à ton équipement.',
    empty: 'Ton sac est vide. Les ennemis laissent parfois tomber un objet, les boss à tous les coups.',
    emptySlot: 'Emplacement libre',
    rarityLevel: (rarity, level) => `${gear.rarities[rarity]}, niveau ${level}`,
    swap: 'Remplacer',
    equip: 'Équiper',
    swapLabel: (worn, item) => `Remplacer ${worn} par ${item}`,
    equipLabel: (item) => `Équiper ${item}`,
    powerGained: (power) => `Pouvoir gagné${NBSP}: ${gear.powers[power].label}`,
    powerLost: (power) => `Pouvoir perdu${NBSP}: ${gear.powers[power].label}`,
    noChange: 'Aucune différence',
    discard: 'Jeter',
  },
};
