interface AssigneeFields {
  assignedToId?: string;
  assignedToName?: string;
}

interface AdminIdentity {
  _id?: string;
  name?: string;
  username?: string;
}

function sameText(left?: string, right?: string) {
  const a = String(left || '').trim().toLowerCase();
  const b = String(right || '').trim().toLowerCase();
  return Boolean(a) && a === b;
}

/** True when this note or seva task is assigned to the admin who is signed in. */
export function isAssignedToAdmin(item: AssigneeFields, admin?: AdminIdentity | null) {
  if (!admin) return false;
  const assignedId = String(item.assignedToId || '');
  if (assignedId && admin._id && assignedId === String(admin._id)) return true;

  return [admin.name, admin.username].some((value) => sameText(value, item.assignedToName));
}
