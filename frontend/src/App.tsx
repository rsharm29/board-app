import { useEffect, useState } from "react";
import { api, setToken } from "./api";

type Board = { id: string; title: string };
type Card = { id: string; text: string };

export default function App() {
  const [authed, setAuthed] = useState(!!localStorage.getItem("token"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");

  const [boards, setBoards] = useState<Board[]>([]);
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [activeBoard, setActiveBoard] = useState<Board | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [newCardText, setNewCardText] = useState("");

  useEffect(() => {
    if (authed) api.listBoards().then(setBoards).catch((e) => setError(e.message));
  }, [authed]);

  useEffect(() => {
    if (activeBoard) api.listCards(activeBoard.id).then(setCards).catch((e) => setError(e.message));
  }, [activeBoard]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const { token } =
        mode === "login"
          ? await api.login(email, password)
          : await api.register(email, password, workspaceName);
      setToken(token);
      setAuthed(true);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleCreateBoard(e: React.FormEvent) {
    e.preventDefault();
    const board = await api.createBoard(newBoardTitle);
    setBoards((b) => [board, ...b]);
    setNewBoardTitle("");
  }

  async function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBoard) return;
    const card = await api.createCard(activeBoard.id, newCardText);
    setCards((c) => [...c, card]);
    setNewCardText("");
  }

  if (!authed) {
    return (
      <main style={{ maxWidth: 360, margin: "80px auto", fontFamily: "sans-serif" }}>
        <h1>Board</h1>
        <form onSubmit={handleAuth} style={{ display: "grid", gap: 8 }}>
          <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "register" && (
            <input
              placeholder="Workspace name"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
            />
          )}
          <button type="submit">{mode === "login" ? "Log in" : "Create account"}</button>
        </form>
        <button onClick={() => setMode(mode === "login" ? "register" : "login")} style={{ marginTop: 8 }}>
          {mode === "login" ? "Need an account? Register" : "Have an account? Log in"}
        </button>
        {error && <p style={{ color: "crimson" }}>{error}</p>}
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 720, margin: "40px auto", fontFamily: "sans-serif", display: "flex", gap: 32 }}>
      <section style={{ flex: 1 }}>
        <h2>Boards</h2>
        <form onSubmit={handleCreateBoard} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input
            placeholder="New board title"
            value={newBoardTitle}
            onChange={(e) => setNewBoardTitle(e.target.value)}
          />
          <button type="submit">Add</button>
        </form>
        <ul style={{ listStyle: "none", padding: 0 }}>
          {boards.map((b) => (
            <li key={b.id}>
              <button
                onClick={() => setActiveBoard(b)}
                style={{ fontWeight: activeBoard?.id === b.id ? "bold" : "normal" }}
              >
                {b.title}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {activeBoard && (
        <section style={{ flex: 1 }}>
          <h2>{activeBoard.title}</h2>
          <form onSubmit={handleCreateCard} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input
              placeholder="New card"
              value={newCardText}
              onChange={(e) => setNewCardText(e.target.value)}
            />
            <button type="submit">Add</button>
          </form>
          <ul>
            {cards.map((c) => (
              <li key={c.id}>{c.text}</li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
