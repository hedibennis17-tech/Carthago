// Project roles. The environment administrator is the owner of every project
// until member sign-in exists; project_members already stores the other people.

export const ROLES = ["owner", "admin", "editor", "department", "viewer"];

const PERMISSIONS = {
  owner: ["project.read", "project.create", "project.update", "project.archive", "members.manage", "records.read", "records.write", "records.delete", "integrations.manage"],
  admin: ["project.read", "project.create", "project.update", "members.manage", "records.read", "records.write", "records.delete", "integrations.manage"],
  editor: ["project.read", "records.read", "records.write"],
  department: ["project.read", "records.read", "records.write:department"],
  viewer: ["project.read", "records.read"],
};

export function can(role, action, { department = null, departments = [] } = {}) {
  const granted = PERMISSIONS[role];
  if (!granted) return false;
  if (granted.includes(action)) return true;
  if (action === "records.write" && granted.includes("records.write:department")) {
    return Boolean(department) && departments.includes(department);
  }
  return false;
}

export function roleForSession(session, member = null) {
  const adminEmail = String(globalThis.process?.env?.ADMIN_EMAIL || "").trim().toLowerCase();
  if (session?.email && adminEmail && session.email.toLowerCase() === adminEmail) return "owner";
  if (member && member.active !== false && ROLES.includes(member.role)) return member.role;
  return null;
}
