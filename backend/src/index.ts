import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.js";
import { boardsRouter } from "./routes/boards.js";

const app = express();
app.use(cors());
app.use(express.json());

// Used by Docker and Kubernetes readiness/liveness probes -- keep this
// endpoint dependency-free so it reflects "is the process alive," not
// "is the database reachable."
app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/auth", authRouter);
app.use("/boards", boardsRouter);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`API listening on :${port}`));
