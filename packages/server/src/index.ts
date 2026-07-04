import cors from "cors";
import express from "express";
import { analyticsRouter } from "./routes/analytics.routes.js";
import { contentRouter } from "./routes/content.routes.js";
import { disputeRouter } from "./routes/dispute.routes.js";
import { scanRouter } from "./routes/scan.routes.js";
import { territoryRouter } from "./routes/territory.routes.js";
import { simulateLatency } from "./middleware/simulateLatency.js";

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());
app.use(simulateLatency());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/content", contentRouter);
app.use("/api/territories", territoryRouter);
app.use("/api/disputes", disputeRouter);
app.use("/api/scan-results", scanRouter);
app.use("/api/analytics", analyticsRouter);

app.use((_req, res) => {
  res.status(404).json({ message: "Not found" });
});

app.listen(PORT, () => {
  console.log(`[server] Rights & Licensing mock API listening on http://localhost:${PORT}`);
});
