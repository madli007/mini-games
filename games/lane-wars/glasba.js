// LANE WARS — glasba.js: katera skladba igra (meni ali doba); predvajalnik je skupen (shared/glasba.js).
export { createGlasba } from '../../shared/glasba.js';

export const DOBE = ['kamena', 'srednji', 'smodnik', 'moderna', 'vesolje'];
/** Kaj naj igra: v meniju svoja skladba, v partiji doba strani, ki jo gledam; naslednja = kaj pripraviti vnaprej. */
export const skladba = (meni, era) => (meni ? { id: 'meni', naslednja: null } : { id: DOBE[era], naslednja: DOBE[era + 1] || null });
