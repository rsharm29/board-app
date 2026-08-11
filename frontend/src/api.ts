const base = "/api";

let token: string | null = localStorage.getItem("token");

export function setToken(t: string) {
  token = t;
  localStorage.setItem("token", t);
}

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(base + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Request failed");
  }
  return res.json();
}

export const api = {
  register: (email: string, password: string, workspaceName: string) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, workspaceName })
    }),
  login: (email: string, password: string) =>
    request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  listBoards: () => request("/boards"),
  createBoard: (title: string) =>
    request("/boards", { method: "POST", body: JSON.stringify({ title }) }),
  listCards: (boardId: string) => request(`/boards/${boardId}/cards`),
  createCard: (boardId: string, text: string) =>
    request(`/boards/${boardId}/cards`, { method: "POST", body: JSON.stringify({ text }) })
};
