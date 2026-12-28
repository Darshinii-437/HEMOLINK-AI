import { apiRequest, ApiError } from "../services/apiClient";

describe("apiRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("attaches Firebase Bearer token and retries once with force refresh on 401", async () => {
    const getToken = vi
      .fn()
      .mockResolvedValueOnce("stale-token")
      .mockResolvedValueOnce("fresh-token");

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { code: "auth_invalid_token", message: "expired" },
          }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const data = await apiRequest<{ status: string }>("/api/v1/health", {
      getToken,
    });

    expect(data).toEqual({ status: "ok" });
    expect(getToken).toHaveBeenNthCalledWith(1, false);
    expect(getToken).toHaveBeenNthCalledWith(2, true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>).Authorization).toBe(
      "Bearer stale-token"
    );
    expect((fetchMock.mock.calls[1]?.[1]?.headers as Record<string, string>).Authorization).toBe(
      "Bearer fresh-token"
    );
  });

  it("throws typed ApiError on 403 responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: "insufficient_role",
            message: "Verified admin role required.",
          },
        }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      )
    );

    await expect(
      apiRequest("/api/v1/admin/users", {
        getToken: vi.fn().mockResolvedValue("valid-token"),
      })
    ).rejects.toEqual(
      expect.objectContaining<Partial<ApiError>>({
        status: 403,
        code: "insufficient_role",
      })
    );
  });
});
