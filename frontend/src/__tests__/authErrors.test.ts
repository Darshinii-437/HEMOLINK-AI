import { mapAuthError } from "../utils/authErrors";

describe("mapAuthError", () => {
  it("explains unauthorized-domain clearly without port/protocol confusion", () => {
    const res = mapAuthError({ code: "auth/unauthorized-domain" });
    expect(res.code).toBe("auth/unauthorized-domain");
    expect(res.message).toMatch(/Authorized domains/i);
    expect(res.isSilentDismiss).toBe(false);
  });

  it("marks popup-closed-by-user as a silent dismissal", () => {
    const res = mapAuthError({ code: "auth/popup-closed-by-user" });
    expect(res.isSilentDismiss).toBe(true);
  });

  it("handles unknown errors safely", () => {
    const res = mapAuthError(null);
    expect(res.code).toBe("unknown_error");
    expect(res.message.length).toBeGreaterThan(10);
  });
});
