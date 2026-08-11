import { Router } from "express";
import { pool } from "../db.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";

export const boardsRouter = Router();
boardsRouter.use(requireAuth);

// Every query below filters on workspace_id -- this is the multi-tenant
// isolation boundary. In stage 2+, this same filter is what a Postgres
// row-level security policy would enforce at the database layer instead.
boardsRouter.get("/", async (req: AuthedRequest, res) => {
  const result = await pool.query(
    "SELECT id, title, created_at FROM boards WHERE workspace_id = $1 ORDER BY created_at DESC",
    [req.workspaceId]
  );
  res.json(result.rows);
});

boardsRouter.post("/", async (req: AuthedRequest, res) => {
  const { title } = req.body ?? {};
  if (!title) return res.status(400).json({ error: "title is required" });
  const result = await pool.query(
    "INSERT INTO boards (title, workspace_id) VALUES ($1, $2) RETURNING id, title, created_at",
    [title, req.workspaceId]
  );
  res.status(201).json(result.rows[0]);
});

boardsRouter.get("/:boardId/cards", async (req: AuthedRequest, res) => {
  const result = await pool.query(
    `SELECT c.id, c.text, c.created_at FROM cards c
     JOIN boards b ON b.id = c.board_id
     WHERE c.board_id = $1 AND b.workspace_id = $2
     ORDER BY c.created_at ASC`,
    [req.params.boardId, req.workspaceId]
  );
  res.json(result.rows);
});

boardsRouter.post("/:boardId/cards", async (req: AuthedRequest, res) => {
  const { text } = req.body ?? {};
  if (!text) return res.status(400).json({ error: "text is required" });

  const owns = await pool.query(
    "SELECT id FROM boards WHERE id = $1 AND workspace_id = $2",
    [req.params.boardId, req.workspaceId]
  );
  if (owns.rowCount === 0) return res.status(404).json({ error: "Board not found" });

  const result = await pool.query(
    "INSERT INTO cards (text, board_id) VALUES ($1, $2) RETURNING id, text, created_at",
    [text, req.params.boardId]
  );
  res.status(201).json(result.rows[0]);
});
