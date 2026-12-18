import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { isDbConnected } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import habitRoutes from "./routes/habits.js";
import logRoutes from "./routes/logs.js";
import aiRoutes from "./routes/ai.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { sanitizeInputs, preventHPP, apiLimiter } from "./middleware/security.js";

process.env.TZ = process.env.APP_TIMEZONE || "Asia/Kolkata";
const app = express();

// ─── Trust proxy (required for rate limiting behind Render/Railway/etc.) ──────
app.set("trust proxy", 1);

// ─── Security Headers ─────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ─────────────────────────────────────────────────────────────────────
// Set CLIENT_URL in your host's environment variables.
// Accepts comma-separated list: https://myapp.vercel.app,https://myapp.com
const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const corsOptions = {
    origin(origin, cb) {
        // Allow server-to-server / curl / mobile with no Origin header
        if (!origin) return cb(null, true);

        const cleanOrigin = origin.replace(/\/+$/, "");

        // Always allow localhost in development
        if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin)) {
            return cb(null, true);
        }

        // Allow all if CLIENT_URL is empty or wildcard '*'
        if (allowedOrigins.length === 0 || allowedOrigins.includes("*")) {
            return cb(null, true);
        }

        // Allow origins listed in CLIENT_URL env var
        if (allowedOrigins.includes(cleanOrigin)) {
            return cb(null, true);
        }

        return cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};

app.use(cors(corsOptions));

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: "1mb" }));

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(sanitizeInputs);
app.use(preventHPP);
app.use("/api", apiLimiter);

// ─── Health check ─────────────────────────────────────────────────────────────
// Used by cloud platforms (Render, Railway, Fly.io, etc.) uptime checks
app.get("/", (req, res) =>
    res.json({
        status: isDbConnected() ? "ok" : "degraded",
        service: "ai-habit-tracker-backend",
        database: isDbConnected() ? "connected" : "disconnected",
        time: new Date().toISOString()
    })
);
app.get(["/health", "/api/health"], (req, res) => {
    const ready = isDbConnected() && !!process.env.JWT_SECRET;
    res.status(ready ? 200 : 503).json({
        status: ready ? "ok" : "degraded",
        database: {connected: isDbConnected()},
        authConfigured: Boolean(process.env.JWT_SECRET),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim())
    });
});

app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    if (!isDbConnected() || !process.env.JWT_SECRET) {
        return res.status(503).json({message: "Service unavailable. Check database and authentication settings."});
    }
    next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth",   authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/logs",   logRoutes);
app.use("/api/ai",     aiRoutes);

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
