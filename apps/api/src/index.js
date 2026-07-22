import express from "express";
import pg from "pg";
import Redis from "ioredis";
import client from "prom-client";

const { Pool } = pg;

const PORT = Number(process.env.PORT || 3000);
const DATABASE_URL =
  process.env.DATABASE_URL || "postgres://lab:lab@localhost:5432/lab";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

const app = express();
app.use(express.json());

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2],
  registers: [register],
});

const pool = new Pool({ connectionString: DATABASE_URL });
const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 1,
  lazyConnect: true,
});

let ready = {
  db: false,
  redis: false,
};

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS visits (
      id SERIAL PRIMARY KEY,
      path TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  ready.db = true;
}

async function initRedis() {
  await redis.connect();
  ready.redis = true;
}

app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on("finish", () => {
    end({
      method: req.method,
      route: req.route?.path || req.path,
      status_code: String(res.statusCode),
    });
  });
  next();
});

app.get("/healthz", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/readyz", (_req, res) => {
  const ok = ready.db && ready.redis;
  res.status(ok ? 200 : 503).json({
    status: ok ? "ready" : "not_ready",
    checks: ready,
  });
});

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.get("/api/info", async (_req, res) => {
  const hostname = process.env.HOSTNAME || "local";
  const cacheKey = "api:info";

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ ...JSON.parse(cached), cache: "hit", hostname });
    }

    const payload = {
      service: "docker-infra-lab-api",
      message: "Docker multi-service lab is running",
      cache: "miss",
      hostname,
      timestamp: new Date().toISOString(),
    };

    await redis.set(cacheKey, JSON.stringify(payload), "EX", 10);
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({
      error: "failed_to_read_info",
      detail: String(error.message || error),
    });
  }
});

app.post("/api/visits", async (req, res) => {
  const path = String(req.body?.path || "/");

  try {
    const result = await pool.query(
      "INSERT INTO visits (path) VALUES ($1) RETURNING id, path, created_at",
      [path],
    );
    await redis.del("api:visits:count");
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    return res.status(500).json({
      error: "failed_to_create_visit",
      detail: String(error.message || error),
    });
  }
});

app.get("/api/visits", async (_req, res) => {
  try {
    const cacheKey = "api:visits:count";
    const cached = await redis.get(cacheKey);

    let count;
    if (cached) {
      count = Number(cached);
    } else {
      const result = await pool.query("SELECT COUNT(*)::int AS count FROM visits");
      count = result.rows[0].count;
      await redis.set(cacheKey, String(count), "EX", 5);
    }

    const recent = await pool.query(
      "SELECT id, path, created_at FROM visits ORDER BY id DESC LIMIT 10",
    );

    return res.json({
      count,
      recent: recent.rows,
      cache: cached ? "hit" : "miss",
    });
  } catch (error) {
    return res.status(500).json({
      error: "failed_to_list_visits",
      detail: String(error.message || error),
    });
  }
});

async function boot() {
  await Promise.all([initDb(), initRedis()]);

  app.listen(PORT, () => {
    console.log(`api listening on :${PORT}`);
  });
}

boot().catch((error) => {
  console.error("failed to boot api", error);
  process.exit(1);
});
