/* =====================================================================
   HERODLE — nedeljski Mega izziv 🧩 (prompt 69): 25 likov v 5 skupin po 5, 5 življenj. Ogrodje: groupsmode.js.
   Med tednom zavihek pokaže odštevanje do nedelje in povezavo na arhiv zadnje nedelje.
   ===================================================================== */
import { createGroupsMode } from './groupsmode.js';

export const { id, label, icon, isSolved, isDone, currentPool, mount, unmount, shareState } = createGroupsMode('skupine-mega');
