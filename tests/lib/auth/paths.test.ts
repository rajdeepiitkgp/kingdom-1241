import { describe, expect, it } from "vitest";
import { adminAddressFor, adminPath, loginPath, safeNextPath } from "@/lib/auth/paths";

describe("admin paths", () => {
  it("builds admin and login paths", () => {
    expect(adminPath("en")).toBe("/en/admin");
    expect(adminPath("en", "/kvk")).toBe("/en/admin/kvk");
    expect(loginPath("en")).toBe("/en/admin/login");
    expect(loginPath("en", "/en/admin/kvk")).toBe("/en/admin/login?next=%2Fen%2Fadmin%2Fkvk");
  });

  it("has one admin area, in English, whatever language is asked for", () => {
    expect(adminPath("de")).toBe("/en/admin");
    expect(adminPath("de", "/kvk")).toBe("/en/admin/kvk");
    expect(loginPath("ar", "/en/admin/kvk")).toBe("/en/admin/login?next=%2Fen%2Fadmin%2Fkvk");
  });

  it("leads an admin address in another language to the English one", () => {
    expect(adminAddressFor("/de/admin")).toBe("/en/admin");
    expect(adminAddressFor("/zh-TW/admin/kvk/abc/leaders")).toBe("/en/admin/kvk/abc/leaders");
    expect(adminAddressFor("/de/admin/")).toBe("/en/admin");
    expect(adminAddressFor("/en/admin/kvk")).toBeNull();
    expect(adminAddressFor("/de/kvk")).toBeNull();
    expect(adminAddressFor("/de/administration")).toBeNull();
    expect(adminAddressFor("/admin")).toBeNull();
    expect(adminAddressFor("/")).toBeNull();
  });

  it("only accepts same-site relative destinations", () => {
    expect(safeNextPath("/en/admin/kvk", "/en/admin")).toBe("/en/admin/kvk");
    expect(safeNextPath("https://evil.example", "/en/admin")).toBe("/en/admin");
    expect(safeNextPath("//evil.example", "/en/admin")).toBe("/en/admin");
    expect(safeNextPath("/\\evil.example", "/en/admin")).toBe("/en/admin");
    expect(safeNextPath("/en/admin\r\nSet-Cookie: x", "/en/admin")).toBe("/en/admin");
    expect(safeNextPath(null, "/en/admin")).toBe("/en/admin");
    // Never back to the login page: a `next` of the login page would loop.
    expect(safeNextPath("/en/admin/login", "/en/admin")).toBe("/en/admin");
    expect(safeNextPath("/de/admin/login?next=%2Fde%2Fadmin", "/de/admin")).toBe("/de/admin");
    expect(safeNextPath("/en/admin/logins", "/en/admin")).toBe("/en/admin/logins");
  });
});
