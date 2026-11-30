export interface GraphQLErrorResponse {
  message: string;
}

export async function graphQL<T>(
  document: string,
  token?: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const response = await fetch("/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: document, variables }),
  });

  const result = (await response.json()) as {
    data?: T;
    errors?: GraphQLErrorResponse[];
  };
  if (!response.ok) {
    throw new Error(`GraphQL request failed (${response.status})`);
  }
  if (result.errors?.length) {
    throw new Error(result.errors[0]?.message ?? "The request could not be completed");
  }
  if (result.data === undefined) {
    throw new Error("The server returned no data");
  }
  return result.data;
}
