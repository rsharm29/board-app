import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";

export const authRouter = Router();

// Registering creates both a workspace and its first user in one transaction --
// this is the multi-tenant boundary every later query will filter on.
authRouter.post("/register", async (req, res) => {
  const { email, password, workspaceName } = req.body ?? {};
  if (!email || !password || !workspaceName) {
    return res.status(400).json({ error: "email, password, workspaceName are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const workspace = await client.query(
      "INSERT INTO workspaces (name) VALUES ($1) RETURNING id",
      [workspaceName]
    );
    const workspaceId = workspace.rows[0].id;

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await client.query(
      "INSERT INTO users (email, password_hash, workspace_id) VALUES ($1, $2, $3) RETURNING id",
      [email, passwordHash, workspaceId]
    );

    await client.query("COMMIT");

    const token = jwt.sign(
      { sub: user.rows[0].id, workspaceId },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );
    res.status(201).json({ token });
  } catch (err) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: "Could not create account (email may already exist)" });
  } finally {
    client.release();
  }
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const result = await pool.query(
    "SELECT id, password_hash, workspace_id FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const token = jwt.sign(
    { sub: user.id, workspaceId: user.workspace_id },
    process.env.JWT_SECRET!,
    { expiresIn: "7d" }
  );
  res.json({ token });
});
