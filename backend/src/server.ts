import express from "express";
import cors from "cors";
import usageRouter from "./routes/usage.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", usageRouter);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => {
  console.log(`Service usage API listening on http://localhost:${PORT}`);
});
