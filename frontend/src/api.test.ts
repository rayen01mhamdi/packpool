import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { graphQL } from "./api";

describe("GraphQL client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("sends variables and a bearer token and returns response data", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: { health: "ok" } })));

    const result = await graphQL<{ health: string }>(
      "query { health }",
      "test-token",
      { include: true },
    );

    expect(result.health).toBe("ok");
    const [url, options] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/graphql");
    expect(options?.headers).toMatchObject({
      Authorization: "Bearer test-token",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(String(options?.body))).toEqual({
      query: "query { health }",
      variables: { include: true },
    });
  });

  it("surfaces GraphQL errors instead of treating them as successful data", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      errors: [{ message: "Sign in to continue" }],
    })));

    await expect(graphQL("query { me { id } }", "expired-token"))
      .rejects.toThrow("Sign in to continue");
  });

  it("rejects a response without data", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({})));

    await expect(graphQL("query { health }")).rejects.toThrow("The server returned no data");
  });
});
