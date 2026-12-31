import type { BloodRequest } from "../types/domain";
import { evaluateRequestSla, formatElapsed } from "../utils/requestSla";

function makeReq(overrides: Partial<BloodRequest> = {}): BloodRequest {
  return {
    id: "req-1",
    requesterUserId: "u1",
    bloodGroup: "O+",
    componentCode: "prbc",
    unitsNeeded: 1,
    urgency: "critical",
    hospitalName: "City Hospital",
    city: "Coimbatore",
    status: "searching",
    matchingBankCount: 0,
    matchingDonorCount: 0,
    dataFreshnessNote: "Checked live",
    expiresAt: "2026-12-31T18:00:00Z",
    createdAt: "2026-12-31T16:00:00Z",
    updatedAt: "2026-12-31T16:00:00Z",
    ...overrides,
  };
}

describe("requestSla", () => {
  it("formats elapsed durations cleanly", () => {
    expect(formatElapsed(0)).toBe("<1m");
    expect(formatElapsed(18)).toBe("18m");
    expect(formatElapsed(60)).toBe("1h");
    expect(formatElapsed(95)).toBe("1h 35m");
  });

  it("escalates critical requests at 15m warning and 30m escalate", () => {
    const base = new Date("2026-12-31T16:00:00Z").getTime();
    expect(evaluateRequestSla(makeReq(), base + 5 * 60000).level).toBe("normal");
    expect(evaluateRequestSla(makeReq(), base + 15 * 60000).level).toBe("warning");
    expect(evaluateRequestSla(makeReq(), base + 35 * 60000).level).toBe("escalate");
    expect(
      evaluateRequestSla(makeReq({ status: "confirmed" }), base + 45 * 60000).level
    ).toBe("none");
  });
});
