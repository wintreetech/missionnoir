export async function post<T = { message?: string }>(path: string, body: object): Promise<T> {
  const response = await fetch(path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "The request could not be completed.");
  return data as T;
}

export function action<T = { message?: string }>(name: string, body: object) {
  return post<T>(`/api/actions/${name}`, body);
}
