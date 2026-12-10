import { describe, expect, it } from "vitest";
import { canEditContent, canManageUsers, hasRole, higherRole, parseRole, storedRole } from "@/lib/auth/roles";

describe("roles", () => {
  it("parses known roles and falls back otherwise", () => {
    expect(parseRole("admin")).toBe("admin");
    expect(parseRole("moderator")).toBe("moderator");
    expect(parseRole("owner")).toBe("member");
    expect(parseRole(undefined, "moderator")).toBe("moderator");
  });

  it("ranks admin above moderator above member", () => {
    expect(hasRole("admin", "moderator")).toBe(true);
    expect(hasRole("moderator", "admin")).toBe(false);
    expect(hasRole("member", "member")).toBe(true);
    expect(higherRole("member", "moderator")).toBe("moderator");
    expect(higherRole("admin", "moderator")).toBe("admin");
  });

  it("splits content editing from user management", () => {
    expect(canEditContent("moderator")).toBe(true);
    expect(canEditContent("member")).toBe(false);
    expect(canManageUsers("moderator")).toBe(false);
    expect(canManageUsers("admin")).toBe(true);
  });
});

describe("owner rules", () => {
  it("protects the owner and reserves administrator changes for the owner", async () => {
    const { grantProblem, roleChangeProblem } = await import("@/lib/auth/roles");
    const base = { actorIsOwner: false, actorIsTarget: false, targetIsOwner: false };
    expect(roleChangeProblem({ ...base, from: "member", to: "moderator" })).toBeNull();
    expect(roleChangeProblem({ ...base, from: "moderator", to: "member" })).toBeNull();
    expect(roleChangeProblem({ ...base, from: "member", to: "admin" })).toMatch(/owner/);
    expect(roleChangeProblem({ ...base, from: "admin", to: "moderator" })).toMatch(/owner/);
    expect(roleChangeProblem({ ...base, actorIsOwner: true, from: "member", to: "admin" })).toBeNull();
    expect(roleChangeProblem({ ...base, actorIsOwner: true, actorIsTarget: true, from: "admin", to: "member" })).toMatch(/own role/);
    expect(roleChangeProblem({ ...base, actorIsOwner: true, targetIsOwner: true, from: "admin", to: "member" })).toMatch(/owner/);
    expect(grantProblem({ actorIsOwner: false, role: "admin" })).toMatch(/owner/);
    expect(grantProblem({ actorIsOwner: false, role: "moderator" })).toBeNull();
    expect(grantProblem({ actorIsOwner: true, role: "admin" })).toBeNull();
  });
});

describe("removeAccountProblem", () => {
  it("protects the owner, the actor and administrators (unless the owner acts)", async () => {
    const { removeAccountProblem } = await import("@/lib/auth/roles");
    const base = { actorIsOwner: false, actorIsTarget: false, targetIsOwner: false, targetRole: "moderator" as const };
    expect(removeAccountProblem(base)).toBeNull();
    expect(removeAccountProblem({ ...base, targetIsOwner: true })).toMatch(/owner/);
    expect(removeAccountProblem({ ...base, actorIsTarget: true })).toMatch(/own account/);
    expect(removeAccountProblem({ ...base, targetRole: "admin" })).toMatch(/Only the owner/);
    expect(removeAccountProblem({ ...base, targetRole: "admin", actorIsOwner: true })).toBeNull();
  });
});

describe("grantsFor", () => {
  it("matches pre-authorisations by Discord handle or e-mail only", async () => {
    const { grantsFor } = await import("@/lib/auth/roles");
    const grants = [
      { id: "1", discordUsername: "cleo", email: null },
      { id: "2", discordUsername: null, email: "cleo@x.y" },
      { id: "3", discordUsername: "other", email: null },
      { id: "4", discordUsername: null, email: null },
    ];
    expect(grantsFor(grants, { discordUsername: "cleo", email: "cleo@x.y" }).map((g) => g.id)).toEqual(["1", "2"]);
    expect(grantsFor(grants, { discordUsername: null, email: null })).toEqual([]);
  });

  it("matches a used Discord grant by the account that used it, never by the name somebody else holds now", async () => {
    const { grantsFor, grantApplies } = await import("@/lib/auth/roles");
    const used = { id: "1", discordUsername: "bob", email: null, claimedDiscordId: "111" };
    // The person renamed: the grant still applies to their account.
    expect(grantApplies(used, { discordId: "111", discordUsername: "bob2", email: null })).toBe(true);
    // Somebody registered the free name: nothing.
    expect(grantApplies(used, { discordId: "222", discordUsername: "bob", email: null })).toBe(false);
    expect(grantApplies(used, { discordUsername: "bob", email: null })).toBe(false);
    // An unused grant still waits for its name; an e-mail grant for its address.
    expect(grantApplies({ discordUsername: "cleo", email: null, claimedDiscordId: null }, { discordId: "9", discordUsername: "cleo", email: null })).toBe(true);
    expect(grantApplies({ discordUsername: null, email: "a@b.c", claimedDiscordId: "9" }, { discordId: "8", discordUsername: null, email: "a@b.c" })).toBe(true);
    // Revoking on a demotion finds the grant by the account even after a rename.
    expect(grantsFor([used], { discordId: "111", discordUsername: "bob2", email: null }).map((g) => g.id)).toEqual(["1"]);
  });
});

describe("grantsToClaim", () => {
  it("claims the unused Discord grants of the name a Discord account signed in with", async () => {
    const { grantsToClaim } = await import("@/lib/auth/roles");
    const grants = [
      { id: "1", discordUsername: "bob", email: null, claimedDiscordId: null },
      { id: "2", discordUsername: "bob", email: null, claimedDiscordId: "111" },
      { id: "3", discordUsername: null, email: "bob@x.y", claimedDiscordId: null },
      { id: "4", discordUsername: "other", email: null, claimedDiscordId: null },
    ];
    expect(grantsToClaim(grants, { discordId: "111", discordUsername: "bob", email: "bob@x.y" }).map((g) => g.id)).toEqual(["1"]);
    expect(grantsToClaim(grants, { discordId: null, discordUsername: "bob", email: null })).toEqual([]);
  });
});

describe("storedRole (what a sign-in writes to the profile)", () => {
  it("keeps a role set by hand and lets a pre-authorisation only raise it", () => {
    expect(storedRole("admin", null, false)).toBe("admin");
    expect(storedRole("member", "moderator", false)).toBe("moderator");
    expect(storedRole("admin", "moderator", false)).toBe("admin");
    expect(storedRole(undefined, null, false)).toBe("member");
  });

  it("never stores the owner's elevation, and heals a row that holds it", () => {
    // The owner is an administrator by configuration; the row says member (or the grant).
    expect(storedRole(undefined, null, true)).toBe("member");
    expect(storedRole("admin", null, true)).toBe("member");
    expect(storedRole("admin", "moderator", true)).toBe("moderator");
  });
});
