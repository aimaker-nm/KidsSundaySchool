import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { authRoutes } from "./routes/auth";
import { teacherRoutes } from "./routes/teacher";
import { magicLinkRoutes } from "./routes/magic-link";
import { lessonRoutes } from "./routes/lesson";
import { adminRoutes } from "./routes/admin";
import { superAdminRoutes } from "./routes/superadmin";
import { videoRoutes } from "./routes/videos";

export type Env = {
  DB: D1Database;
  VIDEOS: R2Bucket;         // uploaded lesson videos
  JWT_SECRET: string;       // wrangler secret
  BREVO_API_KEY: string;    // wrangler secret
  SETUP_SECRET: string;     // wrangler secret — required once to create the first super admin
  APP_BASE_URL: string;     // [vars] in wrangler.toml — base URL used for links in emails
};

/** Request-scoped variables set by authMiddleware. */
export type Variables = {
  teacherId: string;
  churchId: string;
  role: string;
  slug: string;
};

export type AppEnv = { Bindings: Env; Variables: Variables };

const app = new Hono<AppEnv>();

const ALLOWED_ORIGINS = new Set(["https://thegrowingdisciples.com", "http://localhost:3000"]);
const CHURCH_SUBDOMAIN = /^https:\/\/[a-z0-9-]+\.thegrowingdisciples\.com$/;
// Local dev: church subdomains as <slug>.localhost:3000. Harmless in production (only a browser
// on the visitor's own machine can be that origin).
const LOCAL_CHURCH = /^http:\/\/[a-z0-9-]+\.localhost:3000$/;

app.use("*", cors({
  origin: (origin) => {
    if (!origin) return null;
    if (ALLOWED_ORIGINS.has(origin) || CHURCH_SUBDOMAIN.test(origin) || LOCAL_CHURCH.test(origin)) return origin;
    return null;
  },
  allowMethods: ["GET", "HEAD", "PUT", "POST", "DELETE", "PATCH", "OPTIONS"],
  allowHeaders: ["Authorization", "Content-Type", "X-Setup-Secret"],
  maxAge: 600,
}));

/* Unhandled errors (e.g. a D1 constraint failure) become a JSON 500 instead of Hono's plain-text
   "Internal Server Error", so the web client can always parse the body. Details stay in the logs. */
app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse();
  // c.req.json() throws SyntaxError on a malformed body: that's the client's fault, not a 500.
  if (err instanceof SyntaxError) return c.json({ error: "Invalid JSON body" }, 400);
  console.error(`${c.req.method} ${new URL(c.req.url).pathname} failed:`, err);
  return c.json({ error: "Something went wrong" }, 500);
});

app.get("/", (c) => c.json({ status: "ok", app: "Kids Sunday School API" }));

app.route("/auth", authRoutes);
app.route("/teacher", teacherRoutes);
app.route("/child", magicLinkRoutes);
app.route("/lesson", lessonRoutes);
app.route("/admin", adminRoutes);
app.route("/superadmin", superAdminRoutes);
app.route("/videos", videoRoutes);

export default app;
