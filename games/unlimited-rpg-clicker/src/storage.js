const PREFIX = 'unlimited-rpg-clicker:v1:';
const LANGUAGE = `${PREFIX}language`;

const key = (modeId) => `${PREFIX}${modeId}`;

/** A damaged save must never break the game: numbers have to be sane. Items are checked by isItem. */
const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .map(([name, item]) => [name, clean(item)])
        .filter(([, item]) => item !== undefined),
    );
  }
  return Number.isFinite(value) && value >= 0 ? value : undefined;
};

/** { progress, savedAt } or null. */
export const loadSave = (modeId) => {
  try {
    const save = clean(JSON.parse(localStorage.getItem(key(modeId))));
    return save?.progress ? { savedAt: Date.now(), ...save } : null;
  } catch {
    return null; // storage blocked or unreadable
  }
};

export const writeSave = (modeId, progress) => {
  try {
    localStorage.setItem(key(modeId), JSON.stringify({ progress, savedAt: Date.now() }));
  } catch {
    // Private mode or full storage: the game goes on without saving.
  }
};

export const eraseSave = (modeId) => {
  try {
    localStorage.removeItem(key(modeId));
  } catch {
    // Storage blocked: there was nothing to erase.
  }
};

const CODE = 'URPG1:';

/** All the games in one text, empty if there is none. Only numbers and ids inside: btoa is enough. */
export const exportSaves = (modeIds) => {
  const saves = Object.fromEntries(modeIds.map((id) => [id, loadSave(id)]).filter(([, save]) => save));
  return Object.keys(saves).length ? CODE + btoa(JSON.stringify(saves)) : '';
};

/** { modeId: save } or null. Spaces and line breaks may have been added on the way. */
export const readCode = (code, modeIds) => {
  try {
    const text = code.replace(/\s/g, '');
    if (!text.startsWith(CODE)) return null;
    const saves = clean(JSON.parse(atob(text.slice(CODE.length))));
    const known = modeIds.filter((id) => saves[id]?.progress?.stage >= 1).map((id) => [id, saves[id]]);
    return known.length ? Object.fromEntries(known) : null;
  } catch {
    return null;
  }
};

export const importSaves = (saves) => {
  for (const [modeId, { progress }] of Object.entries(saves)) writeSave(modeId, progress);
};

/** The language picked by the player, or null. */
export const loadLanguage = () => {
  try {
    return localStorage.getItem(LANGUAGE);
  } catch {
    return null;
  }
};

export const writeLanguage = (id) => {
  try {
    localStorage.setItem(LANGUAGE, id);
  } catch {
    // Same as writeSave.
  }
};
