import { weapons } from './weapons.fr.js';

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
    return power ? `${name} (${weapons[power].label})` : name;
  },

  weapons,

  arsenal: {
    title: 'Armes spéciales',
    choose: 'Choisis une arme',
    more: (count) => `Encore ${count} à choisir après celle-ci.`,
    fresh: 'Nouvelle',
    rank: (rank) => `Rang${NBSP}${rank}`,
    upgrade: (from, to) => `Rang${NBSP}${from} → ${to}`,
    owned: 'Tes armes',
    none: 'Chaque boss vaincu te laisse choisir une arme spéciale. Elles se cumulent, jusqu’au prochain nouveau départ.',
    button: (count) => `Armes spéciales${NBSP}: ${count}`,
    close: 'Fermer',
  },

  menu: {
    language: 'Langue',
    newGame: 'Nouvelle partie',
    progress: (stage, best) => `Niveau${NBSP}${stage}, record${NBSP}${best}`,
    saves: 'Mes parties',
    install: 'Installer',
    update: 'Mettre à jour',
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

  saves: {
    title: 'Mes parties',
    none: 'Pas encore commencé',
    erase: 'Effacer',
    eraseAll: 'Tout effacer',
    ask: (mode) => `Effacer ${mode}${NBSP}?`,
    askAll: `Effacer toutes tes parties${NBSP}?`,
    loss: `Tu vas tout perdre${NBSP}: niveau, record, équipement et bonus de dégâts.`,
    cancel: 'Annuler',
    move: `Pour jouer sur un autre appareil${NBSP}:`,
    copy: 'Copier un code',
    copied: `C’est copié${NBSP}!`,
    byHand: `Copie le texte sélectionné${NBSP}:`,
    paste: 'Coller un code',
    import: `Pour récupérer tes parties, colle un code ici${NBSP}:`,
    invalid: `Ce code ne marche pas. Est-il complet${NBSP}?`,
    game: (mode, stage) => `${mode}${NBSP}: niveau ${stage}`,
    confirm: 'Remplacer mes parties',
    close: 'Fermer',
  },

  install: {
    title: 'Installer le jeu',
    text: `Dans Safari, touche le bouton Partager, puis «${NBSP}Sur l’écran d’accueil${NBSP}». L’application démarre sans tes parties${NBSP}: passe par le bouton «${NBSP}Mes parties${NBSP}» pour les retrouver.`,
    close: 'Compris',
  },

  restart: {
    button: (gain) => `Nouveau départ${NBSP}: dégâts ×${gain}`,
    locked: (stage) => `Nouveau départ possible au niveau ${stage}`,
    title: `Prendre un nouveau départ${NBSP}?`,
    text: (gain) =>
      `Tu reviens au niveau 1, sans ton or, tes améliorations, tes armes spéciales ni le contenu de ton sac. En échange, tu gardes l’équipement que tu portes, tes dégâts sont multipliés par ${gain} pour toujours, et d’autres armes t’attendent.`,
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
    powerGained: (power) => `Arme gagnée${NBSP}: ${weapons[power].label}`,
    powerLost: (power) => `Arme perdue${NBSP}: ${weapons[power].label}`,
    noChange: 'Aucune différence',
    discard: 'Jeter',
  },
};
