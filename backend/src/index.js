import "dotenv/config";
import express from "express";
import cors from "cors";
import { webappRouter } from "./routes/webapp.js";
import { adminRouter } from "./routes/admin.js";
import "./bot.js";

const app = express();

app.use(cors({ origin: true, credentials: true }));

app.get("/health", (_, res) => res.json({ ok: true }));

app.use("/api", webappRouter);
app.use("/admin", adminRouter);

const port = process.env.PORT || 10000;
app.listen(port, () => console.log("Backend listening on", port));
