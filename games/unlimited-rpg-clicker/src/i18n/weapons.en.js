const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;
const percent = (share) => `${Math.round(share * 100)}%`;
const seconds = (value) => (value === 1 ? 'Every second' : `Every ${Number(value.toFixed(1))} seconds`);
/** The first of these words at rank 1, the second at rank 2, the last one from then on. */
const byRank = (words, step) => words[Math.min(words.length, Math.max(1, Math.round(step))) - 1];

/**
 * The special weapons (content/weapons). text() gets the numbers of a rank, those of at().
 * "Cannon power" is the damage per second of the plain cannon.
 */
export const weapons = {
  twin: { label: 'Twin Cannon', text: ({ front }) => `${plural(front, 'more barrel')} at the front` },
  allRound: { label: 'All-Round Fire', text: ({ rear }) => `${plural(rear, 'more barrel')} on the left, on the right and at the back` },
  buckshot: { label: 'Buckshot', text: ({ every, pellets }) => `One shot in ${every} also spits a fan of ${pellets} pellets` },
  burst: { label: 'Burst', text: ({ chance }) => `Each shot has a ${percent(chance)} chance to go off twice` },
  overdrive: { label: 'Overdrive', text: ({ bonus }) => `The cannon fires ${percent(bonus)} faster` },
  heavy: { label: 'Heavy Shells', text: ({ every, factor, through }) => `One shot in ${every} adds a huge shell: ${factor} times the damage, through ${through} enemies` },
  rail: { label: 'Railgun', text: ({ every, factor }) => `One shot in ${every} adds a beam that goes through everything, even walls, for ${factor} times the damage` },

  piercing: { label: 'Piercing', text: ({ pierce }) => `Shells go through ${pierce} enemies` },
  bouncing: { label: 'Bouncing', text: ({ bounces, bounceBonus }) => `Shells go through one more enemy and bounce ${byRank(['once', 'twice', `${bounces} times`], bounces)} off walls and edges, for ${percent(bounceBonus)} more damage each time` },
  homing: { label: 'Homing Shells', text: ({ turn, shellBonus }) => `Shells ${byRank(['curve', 'turn sharply', 'swerve'], turn / 4)} towards enemies and do ${percent(shellBonus)} more damage` },
  ricochet: { label: 'Ricochet', text: ({ jumps, share }) => `A shell that hits jumps to ${jumps > 1 ? `${jumps} more enemies in a row` : 'another enemy'}, keeping ${percent(share)} of its damage` },
  fragments: { label: 'Fragments', text: ({ count, share }) => `A shell that hits breaks into ${count} pieces, for ${percent(share)} of its damage` },
  explosive: { label: 'Explosive Shells', text: ({ share }) => `Shells explode for ${percent(share)} of their damage` },
  frost: { label: 'Frost', text: ({ slow, weakness }) => `Shells slow enemies down by ${percent(slow)}, and they take ${percent(weakness)} more damage` },
  burn: { label: 'Incendiary', text: ({ share, seconds: time }) => `Shells set enemies on fire for ${time} seconds, at ${percent(share)} of the cannon power` },
  execute: { label: 'Finishing Blow', text: ({ below }) => `A shell finishes off an enemy with less than ${percent(below)} of its health, or a boss at half that` },
  precision: { label: 'Weak Spot', text: ({ chance, factor }) => `Shells have a ${percent(chance)} chance to do ${factor} times the damage` },
  knockback: { label: 'Shock Shells', text: ({ length, shellBonus }) => `Shells push enemies back${byRank(['', ' hard', ' very hard'], length / 5)} and do ${percent(shellBonus)} more damage` },

  drones: { label: 'Drones', text: ({ count, share }) => `${plural(count, 'drone')} at your side, ${count > 1 ? 'each ' : ''}with ${percent(share)} of the cannon power` },
  saws: { label: 'Saws', text: ({ count }) => `${count} saws circle the tank and cut the enemies that come closest` },
  boomerang: { label: 'Boomerang', text: ({ interval, share }) => `${seconds(interval)}, a blade goes out and comes back through everything, with ${percent(share)} of the cannon power` },
  lightning: { label: 'Lightning', text: ({ interval, count }) => `${seconds(interval)}, lightning strikes ${count} enemies within range, even behind a wall` },
  missiles: { label: 'Missiles', text: ({ interval, count }) => `${seconds(interval)}, ${count} homing missiles fly over the walls and explode` },
  mortar: { label: 'Mortar', text: ({ interval, share }) => `${seconds(interval)}, a bomb falls on the largest group, with ${percent(share)} of the cannon power` },
  bombing: { label: 'Bombing Run', text: ({ interval, count }) => `${seconds(interval)}, ${count} bombs fall in a row` },
  sentry: { label: 'Sentry', text: ({ interval, seconds: time, share }) => `${seconds(interval)}, drops a turret that fires for ${time} seconds, with ${percent(share)} of the cannon power` },
  vortex: { label: 'Black Hole', text: ({ interval, share }) => `${seconds(interval)}, pulls a whole group together, then implodes with ${percent(share)} of the cannon power` },
  charges: { label: 'Charges', text: ({ interval, share }) => `${seconds(interval)}, drops a charge that goes off when touched, with ${percent(share)} of the cannon power` },

  conductor: { label: 'Conductor', text: ({ count, share }) => `Taps jump to ${count} more enemies, for ${percent(share)}` },
  echo: { label: 'Echo', text: ({ share }) => `Each tap hits a second time, for ${percent(share)}` },
  quake: { label: 'Quake', text: ({ share }) => `Taps also hurt the enemies around, for ${percent(share)}` },
  ghost: { label: 'Ghost Hand', text: ({ perSecond }) => `Taps the closest enemy for you, ${perSecond} times a second` },
  pulse: { label: 'Pulse', text: ({ interval, share }) => `${seconds(interval)}, a wave goes off by itself, with ${percent(share)} of the cannon power on top` },

  overload: { label: 'Overload', text: ({ chance, cannon }) => `Kills have a ${percent(chance)} chance to explode for ${cannon} cannon hits` },
  fury: { label: 'Fury', text: ({ bonus, seconds: time, limit }) => `Each kill speeds up the cannon by ${percent(bonus)} for ${time} seconds, up to ${percent(limit)}` },
  fireworks: { label: 'Fireworks', text: ({ chance, count }) => `Kills have a ${percent(chance)} chance to send ${count} shells all around` },

  interceptor: { label: 'Interceptor', text: ({ interval }) => `Destroys an enemy shot ${interval === 1 ? 'every second' : `every ${Number(interval.toFixed(1))} seconds`}` },
  reactive: { label: 'Reactive Armor', text: ({ share }) => `When the tank is hit, everything around it blows up, with ${percent(share)} of the cannon power` },
};
