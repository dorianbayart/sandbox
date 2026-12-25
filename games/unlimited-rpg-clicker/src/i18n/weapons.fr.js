const NBSP = '\u00a0';
const plural = (count, one, many = `${one}s`) => `${count}${NBSP}${count > 1 ? many : one}`;
const percent = (share) => `${Math.round(share * 100)}${NBSP}%`;
const every = (value) => (value === 1 ? 'Toutes les secondes' : `Toutes les ${String(Number(value.toFixed(1))).replace('.', ',')}${NBSP}s`);
const byRank = (words, step) => words[Math.min(words.length, Math.max(1, Math.round(step))) - 1];

/** Same keys as weapons.en.js. « Puissance du canon » : its damage per second. */
export const weapons = {
  twin: { label: 'Tir jumelé', text: ({ front }) => `${plural(front, 'canon')} de plus à l’avant` },
  allRound: { label: 'Tir en croix', text: ({ rear }) => `${plural(rear, 'canon')} de plus à gauche, à droite et à l’arrière` },
  buckshot: { label: 'Chevrotine', text: ({ every: shots, pellets }) => `Un tir sur ${shots} crache en plus ${pellets}${NBSP}plombs en éventail` },
  burst: { label: 'Rafale', text: ({ chance }) => `Chaque tir a ${percent(chance)} de chances de partir deux fois` },
  overdrive: { label: 'Surrégime', text: ({ bonus }) => `Le canon tire ${percent(bonus)} plus vite` },
  heavy: { label: 'Gros calibre', text: ({ every: shots, factor, through }) => `Un tir sur ${shots} ajoute un obus énorme${NBSP}: dégâts ×${factor}, à travers ${through}${NBSP}ennemis` },
  rail: { label: 'Canon électrique', text: ({ every: shots, factor }) => `Un tir sur ${shots} ajoute un rayon qui transperce tout, même les murs${NBSP}: dégâts ×${factor}` },

  piercing: { label: 'Tir perforant', text: ({ pierce }) => `Les obus traversent ${pierce}${NBSP}ennemis` },
  bouncing: { label: 'Rebond', text: ({ bounces, bounceBonus }) => `Les obus traversent un ennemi de plus et rebondissent ${bounces}${NBSP}fois sur les murs et les bords, avec ${percent(bounceBonus)} de dégâts en plus à chaque rebond` },
  homing: { label: 'Tête chercheuse', text: ({ turn, shellBonus }) => `Les obus virent ${byRank(['', 'sec ', 'très sec '], turn / 4)}vers les ennemis et font ${percent(shellBonus)} de dégâts en plus` },
  ricochet: { label: 'Ricochet', text: ({ jumps, share }) => `Un obus qui touche repart vers ${jumps > 1 ? `${jumps}${NBSP}autres ennemis à la suite` : 'un autre ennemi'}, avec ${percent(share)} de ses dégâts` },
  fragments: { label: 'Fragmentation', text: ({ count, share }) => `Un obus qui touche éclate en ${count}${NBSP}morceaux, à ${percent(share)} de ses dégâts` },
  explosive: { label: 'Obus explosifs', text: ({ share }) => `Les obus explosent et infligent ${percent(share)} de leurs dégâts alentour` },
  frost: { label: 'Givre', text: ({ slow, weakness }) => `Les ennemis touchés ralentissent de ${percent(slow)} et subissent ${percent(weakness)} de dégâts en plus` },
  burn: { label: 'Obus incendiaires', text: ({ share, seconds }) => `Les ennemis touchés brûlent pendant ${seconds}${NBSP}s, à ${percent(share)} de la puissance du canon` },
  execute: { label: 'Coup de grâce', text: ({ below }) => `Un obus achève un ennemi à moins de ${percent(below)} de vie, deux fois moins pour un boss` },
  precision: { label: 'Point faible', text: ({ chance, factor }) => `Un obus a ${percent(chance)} de chances de frapper ${factor}${NBSP}fois plus fort` },
  knockback: { label: 'Obus de choc', text: ({ length, shellBonus }) => `Les obus repoussent ${byRank(['', 'fort ', 'très fort '], length / 5)}les ennemis et font ${percent(shellBonus)} de dégâts en plus` },

  drones: { label: 'Drones', text: ({ count, share }) => (count > 1 ? `${count}${NBSP}drones t’escortent et tirent, chacun à ${percent(share)} de la puissance du canon` : `Un drone t’escorte et tire, à ${percent(share)} de la puissance du canon`) },
  saws: { label: 'Scies', text: ({ count }) => `${count}${NBSP}scies tournent autour du tank et découpent les ennemis les plus proches` },
  boomerang: { label: 'Boomerang', text: ({ interval, share }) => `${every(interval)}, une lame part et revient en traversant tout, à ${percent(share)} de la puissance du canon` },
  lightning: { label: 'Foudre', text: ({ interval, count }) => `${every(interval)}, la foudre frappe ${count}${NBSP}ennemis à portée, même derrière un mur` },
  missiles: { label: 'Missiles', text: ({ interval, count }) => `${every(interval)}, ${count}${NBSP}missiles guidés passent au-dessus des murs et explosent` },
  mortar: { label: 'Mortier', text: ({ interval, share }) => `${every(interval)}, une bombe tombe sur le plus gros groupe, à ${percent(share)} de la puissance du canon` },
  bombing: { label: 'Bombardement', text: ({ interval, count }) => `${every(interval)}, ${count}${NBSP}bombes tombent à la file` },
  sentry: { label: 'Tourelle', text: ({ interval, seconds, share }) => `${every(interval)}, le tank pose une tourelle qui tire pendant ${seconds}${NBSP}s, à ${percent(share)} de la puissance du canon` },
  vortex: { label: 'Trou noir', text: ({ interval, share }) => `${every(interval)}, il aspire tout un groupe puis implose, à ${percent(share)} de la puissance du canon` },
  charges: { label: 'Charges piégées', text: ({ interval, share }) => `${every(interval)}, le tank lâche une charge qui explose au contact, à ${percent(share)} de la puissance du canon` },

  conductor: { label: 'Arc électrique', text: ({ count, share }) => `Tes frappes ricochent sur ${count}${NBSP}autres ennemis, à ${percent(share)} de leur force` },
  echo: { label: 'Écho', text: ({ share }) => `Chaque frappe touche une deuxième fois, à ${percent(share)} de sa force` },
  quake: { label: 'Secousse', text: ({ share }) => `Tes frappes blessent aussi les ennemis autour, à ${percent(share)} de leur force` },
  ghost: { label: 'Main fantôme', text: ({ perSecond }) => `Elle frappe à ta place l’ennemi le plus proche, ${perSecond}${NBSP}fois par seconde` },
  pulse: { label: 'Pulsation', text: ({ interval, share }) => `${every(interval)}, une onde de choc part toute seule, avec ${percent(share)} de la puissance du canon en plus` },

  overload: { label: 'Surcharge', text: ({ chance, cannon }) => `Un ennemi abattu a ${percent(chance)} de chances d’exploser avec la force de ${cannon}${NBSP}obus` },
  fury: { label: 'Frénésie', text: ({ bonus, seconds, limit }) => `Chaque ennemi abattu accélère le canon de ${percent(bonus)} pendant ${seconds}${NBSP}s, jusqu’à ${percent(limit)}` },
  fireworks: { label: 'Bouquet final', text: ({ chance, count }) => `Un ennemi abattu a ${percent(chance)} de chances de lâcher ${count}${NBSP}obus tout autour` },

  interceptor: { label: 'Interception', text: ({ interval }) => `Détruit un tir ennemi ${every(interval).toLowerCase()}` },
  reactive: { label: 'Blindage réactif', text: ({ share }) => `Quand le tank est touché, tout explose autour de lui, à ${percent(share)} de la puissance du canon` },
};
