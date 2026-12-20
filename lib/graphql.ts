import { API_URL } from "@/lib/api";
import { readToken } from "@/lib/session";

export type GraphQLError = {
  message: string;
  path?: (string | number)[];
};

export class GraphQLRequestError extends Error {
  errors: GraphQLError[];

  constructor(errors: GraphQLError[]) {
    super(errors.map((error) => error.message).join("; "));
    this.name = "GraphQLRequestError";
    this.errors = errors;
  }
}

export async function gql<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const token = await readToken();
  const res = await fetch(`${API_URL}/graphql`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const body = (await res.json()) as {
    data: T | null;
    errors?: GraphQLError[];
  };
  if (body.errors?.length) throw new GraphQLRequestError(body.errors);
  return body.data as T;
}
