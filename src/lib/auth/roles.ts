/**
 * Roles of signed-in accounts. Visitors without a login see the public site
 * only. `member` is what everyone gets on first sign-in until an admin (or a
 * pre-authorisation in `role_grants`) raises them.
 */
export type Role = "admin" | "moderator" | "member";

export const ROLES: readonly Role[] = ["admin", "moderator", "member"];

/** Roles that can be handed out ahead of a first sign-in (see role_grants). */
export const GRANTABLE_ROLES: readonly Exclude<Role, "member">[] = ["admin", "moderator"];

const RANK: Record<Role, number> = { member: 0, moderator: 1, admin: 2 };

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  moderator: "Moderator",
  member: "Member (no admin access)",
};

export function parseRole(value: unknown, fallback: Role = "member"): Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value) ? (value as Role) : fallback;
}

/** `role` is at least as powerful as `required`. */
export function hasRole(role: Role, required: Role): boolean {
  return RANK[role] >= RANK[required];
}

/**
 * The role written to a profile at sign-in: a pre-authorisation can only raise
 * the stored role, never lower one an admin set by hand, and the configured
 * owner's row never holds the owner's own elevation (an owner is an
 * administrator by configuration, `isOwner`; a row that said "admin" because
 * the account was once an owner in a local setup would otherwise stay a
 * password-only administrator in production).
 */
export function storedRole(existing: unknown, granted: Role | null, owner: boolean): Role {
  const base: Role = owner ? "member" : parseRole(existing);
  return granted ? higherRole(base, granted) : base;
}

export function higherRole(a: Role, b: Role): Role {
  return RANK[a] >= RANK[b] ? a : b;
}

/** Content and the battle plan: moderators and admins. */
export function canEditContent(role: Role): boolean {
  return hasRole(role, "moderator");
}

/** Roles, pre-authorisations and deleting whole plans: admins only. */
export function canManageUsers(role: Role): boolean {
  return role === "admin";
}

/** Why a role change is not allowed, or null when it is. */
export function roleChangeProblem(change: {
  actorIsOwner: boolean;
  actorIsTarget: boolean;
  targetIsOwner: boolean;
  from: Role;
  to: Role;
}): string | null {
  if (change.targetIsOwner) return "The owner is always an administrator; that can't be changed here.";
  if (change.actorIsTarget) return "You can't change your own role.";
  if ((change.to === "admin" || change.from === "admin") && !change.actorIsOwner) {
    return "Only the owner can appoint or remove administrators.";
  }
  return null;
}

/** A pre-authorisation as the matching rules see it. */
export interface GrantMatch {
  discordUsername: string | null;
  email: string | null;
  /** The Discord account that first signed in with the grant's username (migration 0041); null while unused. */
  claimedDiscordId?: string | null;
}

/** An account as the matching rules see it. */
export interface GrantIdentity {
  discordId?: string | null;
  discordUsername: string | null;
  email: string | null;
}

/**
 * Does a pre-authorisation apply to this account? By e-mail; by Discord
 * username while no account has used the grant; once one has, by that
 * account's Discord id only, so a username given up and registered by
 * somebody else never carries the role to them.
 */
export function grantApplies(grant: GrantMatch, identity: GrantIdentity): boolean {
  if (grant.email !== null && grant.email === identity.email) return true;
  if (grant.discordUsername === null) return false;
  if (grant.claimedDiscordId) return Boolean(identity.discordId) && grant.claimedDiscordId === identity.discordId;
  return grant.discordUsername === identity.discordUsername;
}

/**
 * The Discord-username grants this sign-in claims: the ones that apply to it
 * and that no account has used yet. E-mail grants need no claim (an e-mail
 * address is the account's own), nor does an account without a Discord id.
 */
export function grantsToClaim<T extends GrantMatch>(grants: readonly T[], identity: GrantIdentity): T[] {
  if (!identity.discordId) return [];
  return grants.filter((grant) => grant.discordUsername !== null && !grant.claimedDiscordId && grant.discordUsername === identity.discordUsername);
}

/** Pre-authorisations that apply to an account (`grantApplies`): they re-apply on every sign-in. */
export function grantsFor<T extends GrantMatch>(grants: readonly T[], identity: GrantIdentity): T[] {
  return grants.filter((grant) => grantApplies(grant, identity));
}

/** Why removing an account (sign-in and profile) is not allowed, or null when it is. */
export function removeAccountProblem(removal: { actorIsOwner: boolean; actorIsTarget: boolean; targetIsOwner: boolean; targetRole: Role }): string | null {
  if (removal.targetIsOwner) return "The owner's account can't be removed.";
  if (removal.actorIsTarget) return "You can't remove your own account; ask another administrator.";
  if (removal.targetRole === "admin" && !removal.actorIsOwner) return "Only the owner can remove an administrator.";
  return null;
}

/** Why a pre-authorisation can't be created, or null when it can. */
export function grantProblem(grant: { actorIsOwner: boolean; role: Role }): string | null {
  if (grant.role === "admin" && !grant.actorIsOwner) return "Only the owner can pre-authorise administrators.";
  return null;
}
