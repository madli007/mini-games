/* =====================================================================
   HERODLE — način Skupine 👥 (prompt 43): 16 likov razvrsti v 4 skrite skupine po 4. Ogrodje: groupsmode.js.
   ===================================================================== */
import { createGroupsMode } from './groupsmode.js';

export const { id, label, icon, isSolved, isDone, currentPool, mount, unmount, shareState } = createGroupsMode('skupine');
