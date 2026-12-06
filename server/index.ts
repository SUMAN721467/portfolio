import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { enquiriesRouter } from "./routes/enquiries.js";
import { adminAuthRouter } from "./routes/adminAuth.js";
import { adminRouter } from "./routes/admin.js";
import { getSupabaseAdmin } from "./lib/supabase.js";

// Load environment variables from .env
dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);

app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "suman-portfolio-api" });
});

// Public Enquiry API
app.use("/api/enquiries", enquiriesRouter);

// Admin Auth & Protected Single-Admin CMS API
app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/admin", adminRouter);

// Dynamic Robots & Sitemap
app.get("/robots.txt", (req, res) => {
  const siteUrl =
    process.env.VITE_SITE_URL || `${req.protocol}://${req.get("host")}`;
  res.type("text/plain").send(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /api",
      "",
      `Sitemap: ${siteUrl}/sitemap.xml`,
    ].join("\n")
  );
});

app.get("/sitemap.xml", async (req, res) => {
  const siteUrl =
    process.env.VITE_SITE_URL || `${req.protocol}://${req.get("host")}`;
  const staticPaths = ["/", "/work", "/about", "/services", "/contact", "/privacy"];
  const urls = staticPaths.map((p) => ({
    loc: `${siteUrl}${p}`,
    lastmod: new Date().toISOString(),
  }));

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("projects")
      .select("slug, updated_at")
      .eq("status", "published");
    if (data) {
      for (const row of data) {
        urls.push({
          loc: `${siteUrl}/work/${row.slug}`,
          lastmod: row.updated_at || new Date().toISOString(),
        });
      }
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
  </url>`
  )
  .join("\n")}
</urlset>`;

  res.type("application/xml").send(xml);
});

// Serve built Vite SPA & start listener only when running as a standalone Node server (not Vercel serverless)
if (!process.env.VERCEL) {
  const distDir = path.resolve(process.cwd(), "dist");
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(port, () => {
    console.log(`Node.js API server listening on http://localhost:${port}`);
  });
}

export { app };
export default app;
