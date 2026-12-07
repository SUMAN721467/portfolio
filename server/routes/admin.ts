import crypto from "crypto";
import express, { Router } from "express";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin, type AuthenticatedAdminRequest } from "../lib/auth.js";
import { getSupabaseAdmin } from "../lib/supabase.js";
import { createCloudinarySignature, getCloudinary } from "../lib/cloudinary.js";
import {
  categorySchema,
  enquiryUpdateSchema,
  experienceSchema,
  mediaItemSchema,
  profileSchema,
  projectSchema,
  serviceSchema,
  showReelSchema,
  siteSettingsSchema,
  testimonialSchema,
} from "../../src/lib/validations/schemas.js";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_EXPERIENCE,
  DEFAULT_PROFILE,
  DEFAULT_PROJECT_MEDIA,
  DEFAULT_PROJECTS,
  DEFAULT_SERVICES,
  DEFAULT_SHOW_REELS,
  DEFAULT_SITE_SETTINGS,
} from "../../src/lib/data/defaults.js";
import type { Project, ProjectMedia } from "../../src/types/database.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STORAGE_BUCKET = "portfolio-media";
const ALLOWED_UPLOAD_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/pdf",
]);

const BUCKET_ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/pdf",
];

async function ensureStorageBucket(supabase: SupabaseClient): Promise<void> {
  const { data: existing } = await supabase.storage.getBucket(STORAGE_BUCKET);
  if (!existing) {
    const { error } = await supabase.storage.createBucket(STORAGE_BUCKET, {
      public: true,
      fileSizeLimit: 26214400,
      allowedMimeTypes: BUCKET_ALLOWED_MIME,
    });
    if (error && !error.message.toLowerCase().includes("already exists")) {
      throw new Error(error.message);
    }
    return;
  }

  const currentMime = existing.allowed_mime_types ?? [];
  if (!currentMime.includes("application/pdf")) {
    await supabase.storage
      .updateBucket(STORAGE_BUCKET, {
        public: true,
        fileSizeLimit: 26214400,
        allowedMimeTypes: BUCKET_ALLOWED_MIME,
      })
      .catch(() => null);
  }
}

function extractStorageObjectPath(url: string | null | undefined): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = url.slice(idx + marker.length).split(/[?#]/)[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

async function deleteReplacedStorageFiles(
  supabase: SupabaseClient,
  previousUrls: Array<string | null | undefined>,
  nextUrls: Array<string | null | undefined>
): Promise<void> {
  const nextSet = new Set(
    nextUrls
      .map((u) => extractStorageObjectPath(u))
      .filter((p): p is string => Boolean(p))
  );

  const toDelete = Array.from(
    new Set(
      previousUrls
        .map((u) => extractStorageObjectPath(u))
        .filter((p): p is string => Boolean(p))
        .filter((p) => !nextSet.has(p))
    )
  );

  if (toDelete.length > 0) {
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove(toDelete)
      .catch(() => null);
  }
}

export const adminRouter = Router();

adminRouter.use(requireAdmin);

// Generate a short-lived signed upload URL so browser can upload up to 25 MB directly to Supabase Storage (bypasses Vercel 4.5 MB limit)
adminRouter.post("/upload-url", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }

  const body = (req.body ?? {}) as { filename?: unknown; contentType?: unknown };
  const rawType =
    typeof body.contentType === "string"
      ? body.contentType.split(";")[0]?.trim().toLowerCase()
      : "";

  if (!rawType || !ALLOWED_UPLOAD_MIME.has(rawType)) {
    res.status(400).json({
      error: "Unsupported file format. Upload JPG, PNG, WebP, AVIF, or PDF.",
    });
    return;
  }

  const rawName =
    typeof body.filename === "string"
      ? body.filename
      : rawType === "application/pdf"
        ? "cv.pdf"
        : "image.jpg";
  const baseName = rawName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const ext =
    rawType === "application/pdf"
      ? "pdf"
      : rawType === "image/png"
        ? "png"
        : rawType === "image/webp"
          ? "webp"
          : rawType === "image/avif"
            ? "avif"
            : "jpg";
  const dateFolder = new Date().toISOString().slice(0, 7);
  const prefix = rawType === "application/pdf" ? "documents" : "uploads";
  const objectPath = `${prefix}/${dateFolder}/${crypto.randomUUID()}-${baseName || "file"}.${ext}`;

  try {
    await ensureStorageBucket(supabase);
    const { data: signed, error: signError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUploadUrl(objectPath);

    if (signError || !signed) {
      res.status(400).json({
        error: signError?.message ?? "Unable to create Supabase upload URL.",
      });
      return;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);

    res.status(201).json({
      path: signed.path,
      token: signed.token,
      publicUrl,
    });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : "Unable to prepare Supabase Storage upload.",
    });
  }
});

// Direct Image & PDF Upload to Supabase Storage
adminRouter.post(
  "/upload",
  express.raw({
    type: [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/avif",
      "application/pdf",
    ],
    limit: "25mb",
  }),
  async (req, res) => {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(503).json({ error: "Database not configured." });
      return;
    }

    const contentType = (req.headers["content-type"] || "")
      .split(";")[0]
      ?.trim()
      .toLowerCase();
    if (!contentType || !ALLOWED_UPLOAD_MIME.has(contentType)) {
      res.status(400).json({
        error: "Unsupported file format. Upload JPG, PNG, WebP, AVIF, or PDF.",
      });
      return;
    }

    const body = req.body;
    if (!Buffer.isBuffer(body) || body.length === 0) {
      res.status(400).json({ error: "Uploaded file payload is empty." });
      return;
    }

    const rawName =
      typeof req.query.filename === "string"
        ? req.query.filename
        : contentType === "application/pdf"
          ? "cv.pdf"
          : "image.jpg";
    const baseName = rawName
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    const ext =
      contentType === "application/pdf"
        ? "pdf"
        : contentType === "image/png"
          ? "png"
          : contentType === "image/webp"
            ? "webp"
            : contentType === "image/avif"
              ? "avif"
              : "jpg";
    const dateFolder = new Date().toISOString().slice(0, 7);
    const prefix = contentType === "application/pdf" ? "documents" : "uploads";
    const objectPath = `${prefix}/${dateFolder}/${crypto.randomUUID()}-${baseName || "file"}.${ext}`;

    try {
      await ensureStorageBucket(supabase);
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(objectPath, body, {
          contentType,
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadError) {
        res.status(400).json({ error: uploadError.message });
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);

      res.status(201).json({ url: publicUrl, path: objectPath });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : "Unable to upload image to Supabase Storage.",
      });
    }
  }
);

// Admin verification + Overview
adminRouter.get("/overview", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({
      supabaseConfigured: false,
      stats: {
        totalProjects: DEFAULT_PROJECTS.length,
        publishedProjects: DEFAULT_PROJECTS.filter((p) => p.status === "published")
          .length,
        draftProjects: DEFAULT_PROJECTS.filter((p) => p.status === "draft").length,
        newEnquiries: 0,
      },
      recentProjects: DEFAULT_PROJECTS.slice(0, 5),
      recentEnquiries: [],
    });
    return;
  }

  const [
    { data: projectsData, error: projectsError },
    { data: enquiriesData, error: enquiriesError },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*, category:categories(*)")
      .order("updated_at", { ascending: false }),
    supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const projects = (projectsData as Project[]) ?? [];
  const enquiries = enquiriesData ?? [];
  const dbError = projectsError?.message || enquiriesError?.message || null;

  res.json({
    stats: {
      totalProjects: projects.length,
      publishedProjects: projects.filter((p) => p.status === "published").length,
      draftProjects: projects.filter((p) => p.status === "draft").length,
      newEnquiries: enquiries.filter((e) => e.status === "new").length,
    },
    recentProjects: projects.slice(0, 5),
    recentEnquiries: enquiries.slice(0, 5),
    ...(dbError ? { error: dbError } : {}),
  });
});

// Projects CRUD
adminRouter.get("/projects", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({
      supabaseConfigured: false,
      projects: DEFAULT_PROJECTS,
      categories: DEFAULT_CATEGORIES,
    });
    return;
  }

  const [
    { data: projects, error: projectsError },
    { data: categories, error: categoriesError },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*, category:categories(*)")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("categories")
      .select("*")
      .order("display_order", { ascending: true }),
  ]);

  const dbError = projectsError?.message || categoriesError?.message || null;
  res.json({
    projects: projects ?? [],
    categories: categories ?? [],
    ...(dbError ? { error: dbError } : {}),
  });
});

adminRouter.get("/projects/:id", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }

  const id = req.params.id;
  const [
    { data: project },
    { data: media },
    { data: categories },
    { data: allProjects },
    { data: libraryMedia },
  ] = await Promise.all([
    supabase.from("projects").select("*, category:categories(*)").eq("id", id).maybeSingle(),
    supabase
      .from("project_media")
      .select("*")
      .eq("project_id", id)
      .order("display_order", { ascending: true }),
    supabase.from("categories").select("*").order("display_order", { ascending: true }),
    supabase.from("projects").select("*").order("title", { ascending: true }),
    supabase
      .from("project_media")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }

  res.json({
    project,
    media: media ?? [],
    categories: categories ?? [],
    allProjects: allProjects ?? [],
    libraryMedia: libraryMedia ?? [],
  });
});

adminRouter.post("/projects", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }

  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid project payload.",
    });
    return;
  }

  const insertPayload = {
    ...parsed.data,
    category_id: parsed.data.category_id || null,
  };
  let { data, error } = await supabase
    .from("projects")
    .insert(insertPayload)
    .select("*")
    .single();

  if (
    error &&
    (error.code === "42703" || error.message.toLowerCase().includes("work_type"))
  ) {
    const legacyPayload = { ...insertPayload } as Record<string, unknown>;
    delete legacyPayload.work_type;
    ({ data, error } = await supabase
      .from("projects")
      .insert(legacyPayload)
      .select("*")
      .single());
  }

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({ project: data });
});

adminRouter.patch("/projects/:id", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const keys = Object.keys(body);
  const isQuickToggle =
    keys.length <= 2 &&
    keys.every((k) => k === "status" || k === "is_featured");

  let previousCoverUrl: string | null = null;
  let payload: Record<string, unknown>;
  if (isQuickToggle) {
    payload = {};
    if (body.status === "draft" || body.status === "published") {
      payload.status = body.status;
    }
    if (typeof body.is_featured === "boolean") {
      payload.is_featured = body.is_featured;
    }
  } else {
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid project data.",
      });
      return;
    }
    const { data: existingProject } = await supabase
      .from("projects")
      .select("cover_image_url")
      .eq("id", req.params.id)
      .maybeSingle();
    previousCoverUrl =
      (existingProject as { cover_image_url?: string | null } | null)
        ?.cover_image_url ?? null;
    payload = { ...parsed.data, category_id: parsed.data.category_id || null };
  }

  let { data, error } = await supabase
    .from("projects")
    .update(payload)
    .eq("id", req.params.id)
    .select("*")
    .single();

  if (
    error &&
    "work_type" in payload &&
    (error.code === "42703" || error.message.toLowerCase().includes("work_type"))
  ) {
    const legacyPayload = { ...payload };
    delete legacyPayload.work_type;
    ({ data, error } = await supabase
      .from("projects")
      .update(legacyPayload)
      .eq("id", req.params.id)
      .select("*")
      .single());
  }

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (!isQuickToggle && previousCoverUrl) {
    await deleteReplacedStorageFiles(
      supabase,
      [previousCoverUrl],
      [(data as Project).cover_image_url]
    );
  }

  res.json({ project: data });
});

adminRouter.delete("/projects/:id", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }

  const projectId = req.params.id;

  // 1. Load project cover and all attached project_media items before deleting DB rows
  const [{ data: projectRow }, { data: mediaRows, error: mediaFetchError }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("cover_image_url")
        .eq("id", projectId)
        .maybeSingle(),
      supabase
        .from("project_media")
        .select("id, url, cloudinary_public_id, media_type")
        .eq("project_id", projectId),
    ]);

  if (mediaFetchError) {
    res.status(400).json({ error: mediaFetchError.message });
    return;
  }

  const storagePathsToDelete = new Set<string>();
  const coverStoragePath = extractStorageObjectPath(projectRow?.cover_image_url);
  if (coverStoragePath) {
    storagePathsToDelete.add(coverStoragePath);
  }

  const cld = getCloudinary();
  for (const item of mediaRows ?? []) {
    const mediaStoragePath = extractStorageObjectPath(item.url);
    if (mediaStoragePath) {
      storagePathsToDelete.add(mediaStoragePath);
    }

    if (item.cloudinary_public_id && cld) {
      await cld.instance.uploader
        .destroy(item.cloudinary_public_id, {
          resource_type: item.media_type === "video" ? "video" : "image",
        })
        .catch(() => null);
    }
  }

  // 2. Delete all project_media rows belonging to this project from Supabase DB
  const { error: deleteMediaError } = await supabase
    .from("project_media")
    .delete()
    .eq("project_id", projectId);

  if (deleteMediaError) {
    res.status(400).json({ error: deleteMediaError.message });
    return;
  }

  // 3. Delete the project row itself from Supabase DB
  const { error: deleteProjectError } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId);

  if (deleteProjectError) {
    res.status(400).json({ error: deleteProjectError.message });
    return;
  }

  // 4. Remove uploaded cover & gallery photo files from Supabase Storage
  if (storagePathsToDelete.size > 0) {
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove(Array.from(storagePathsToDelete))
      .catch(() => null);
  }

  res.json({ ok: true });
});

adminRouter.post("/projects/:id/duplicate", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }

  const { data: source, error: fetchError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", req.params.id)
    .maybeSingle();

  if (fetchError || !source) {
    res.status(404).json({ error: "Project not found." });
    return;
  }

  const project = source as Project;
  const suffix = Date.now().toString().slice(-5);

  const { data: copy, error: insertError } = await supabase
    .from("projects")
    .insert({
      title: `${project.title} (Copy)`,
      slug: `${project.slug}-copy-${suffix}`,
      category_id: project.category_id,
      short_description: project.short_description,
      full_description: project.full_description,
      cover_image_url: project.cover_image_url,
      cover_image_width: project.cover_image_width,
      cover_image_height: project.cover_image_height,
      project_date: project.project_date,
      client_name: project.client_name,
      role: project.role,
      bts_notes: project.bts_notes,
      credits: project.credits,
      related_project_ids: project.related_project_ids,
      is_featured: false,
      status: "draft",
      seo_title: project.seo_title,
      seo_description: project.seo_description,
      display_order: project.display_order + 1,
    })
    .select("*")
    .single();

  if (insertError || !copy) {
    res.status(400).json({ error: insertError?.message ?? "Duplicate failed." });
    return;
  }

  const { data: media } = await supabase
    .from("project_media")
    .select("*")
    .eq("project_id", req.params.id);

  if (media && media.length > 0) {
    const rows = (media as ProjectMedia[]).map((m) => ({
      project_id: copy.id,
      media_type: m.media_type,
      section: m.section,
      url: m.url,
      cloudinary_public_id: m.cloudinary_public_id,
      video_source: m.video_source,
      poster_url: m.poster_url,
      title: m.title,
      caption: m.caption,
      alt_text: m.alt_text,
      width: m.width,
      height: m.height,
      display_order: m.display_order,
    }));
    await supabase.from("project_media").insert(rows);
  }

  res.status(201).json({ project: copy });
});

// Categories CRUD
adminRouter.get("/categories", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({ supabaseConfigured: false, categories: DEFAULT_CATEGORIES });
    return;
  }
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("display_order", { ascending: true });
  res.json({
    categories: data ?? [],
    ...(error ? { error: error.message } : {}),
  });
});

adminRouter.post("/categories", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid category." });
    return;
  }
  const { data, error } = await supabase
    .from("categories")
    .insert(parsed.data)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ category: data });
});

adminRouter.patch("/categories", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  if (!body.id) {
    res.status(400).json({ error: "Category id required." });
    return;
  }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid category." });
    return;
  }
  const { data, error } = await supabase
    .from("categories")
    .update(parsed.data)
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ category: data });
});

adminRouter.delete("/categories", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Category id required." });
    return;
  }
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ ok: true });
});

// Cloudinary Sign
const signSchema = z.object({
  resourceType: z.enum(["image", "video"]).default("image"),
  fileName: z.string().max(240).optional(),
  fileSize: z.number().max(250 * 1024 * 1024).optional(),
});

adminRouter.post("/cloudinary/sign", async (req, res) => {
  const parsed = signSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid upload parameters or file exceeds 250 MB." });
    return;
  }

  const folder =
    parsed.data.resourceType === "video"
      ? "suman-portfolio/videos"
      : "suman-portfolio/images";
  const signed = createCloudinarySignature(folder);
  if (!signed) {
    res.status(503).json({
      error: "Cloudinary credentials are not configured on the Node.js server.",
    });
    return;
  }

  res.json({ ...signed, resourceType: parsed.data.resourceType });
});

// Media CRUD
adminRouter.get("/media", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({
      supabaseConfigured: false,
      media: DEFAULT_PROJECT_MEDIA,
      projects: DEFAULT_PROJECTS,
    });
    return;
  }
  const [{ data: media, error: mediaError }, { data: projects, error: projectsError }] =
    await Promise.all([
      supabase.from("project_media").select("*").order("created_at", { ascending: false }),
      supabase.from("projects").select("*").order("title", { ascending: true }),
    ]);
  const dbError = mediaError?.message || projectsError?.message || null;
  res.json({
    media: media ?? [],
    projects: projects ?? [],
    ...(dbError ? { error: dbError } : {}),
  });
});

adminRouter.post("/media", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const parsed = mediaItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid media." });
    return;
  }
  const { data, error } = await supabase
    .from("project_media")
    .insert({ ...parsed.data, project_id: parsed.data.project_id || null })
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ item: data });
});

adminRouter.patch("/media", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (typeof body.id !== "string") {
    res.status(400).json({ error: "Media id required." });
    return;
  }
  const updates: Record<string, unknown> = {};
  if ("project_id" in body) updates.project_id = body.project_id || null;
  if (typeof body.section === "string") updates.section = body.section;
  if (typeof body.url === "string" && body.url.trim()) updates.url = body.url.trim();
  if ("cloudinary_public_id" in body)
    updates.cloudinary_public_id = body.cloudinary_public_id;
  if (typeof body.title === "string") updates.title = body.title;
  if (typeof body.caption === "string") updates.caption = body.caption;
  if (typeof body.alt_text === "string") updates.alt_text = body.alt_text;
  if (typeof body.width === "number" && body.width > 0) updates.width = body.width;
  if (typeof body.height === "number" && body.height > 0) updates.height = body.height;

  const { data, error } = await supabase
    .from("project_media")
    .update(updates)
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ item: data });
});

adminRouter.delete("/media", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Media id required." });
    return;
  }

  const { data: existing } = await supabase
    .from("project_media")
    .select("cloudinary_public_id, media_type, url")
    .eq("id", id)
    .maybeSingle();

  if (existing?.cloudinary_public_id) {
    const cld = getCloudinary();
    if (cld) {
      await cld.instance.uploader
        .destroy(existing.cloudinary_public_id, {
          resource_type: existing.media_type === "video" ? "video" : "image",
        })
        .catch(() => null);
    }
  }

  const storagePath = extractStorageObjectPath(existing?.url);
  if (storagePath) {
    await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([storagePath])
      .catch(() => null);
  }

  const { error } = await supabase.from("project_media").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ ok: true });
});

// Enquiries CRM
adminRouter.get("/enquiries", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({ supabaseConfigured: false, enquiries: [] });
    return;
  }
  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false });
  res.json({ enquiries: data ?? [], ...(error ? { error: error.message } : {}) });
});

adminRouter.patch("/enquiries", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  if (!body.id) {
    res.status(400).json({ error: "Enquiry id required." });
    return;
  }
  const parsed = enquiryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid enquiry." });
    return;
  }
  const { data, error } = await supabase
    .from("enquiries")
    .update(parsed.data)
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ enquiry: data });
});

adminRouter.delete("/enquiries", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Enquiry id required." });
    return;
  }
  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ ok: true });
});

// Testimonials CRUD
adminRouter.get("/testimonials", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({
      supabaseConfigured: false,
      testimonials: [],
      projects: DEFAULT_PROJECTS,
    });
    return;
  }
  const [
    { data: testimonials, error: testError },
    { data: projects, error: projError },
  ] = await Promise.all([
    supabase.from("testimonials").select("*").order("created_at", { ascending: false }),
    supabase.from("projects").select("*").order("title", { ascending: true }),
  ]);
  const dbError = testError?.message || projError?.message || null;
  res.json({
    testimonials: testimonials ?? [],
    projects: projects ?? [],
    ...(dbError ? { error: dbError } : {}),
  });
});

adminRouter.post("/testimonials", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const parsed = testimonialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid testimonial." });
    return;
  }
  const { data, error } = await supabase
    .from("testimonials")
    .insert({
      ...parsed.data,
      photograph_url: parsed.data.photograph_url || null,
      project_id: parsed.data.project_id || null,
    })
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ testimonial: data });
});

adminRouter.patch("/testimonials", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  if (!body.id) {
    res.status(400).json({ error: "Testimonial id required." });
    return;
  }
  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid testimonial." });
    return;
  }
  const { data, error } = await supabase
    .from("testimonials")
    .update({
      ...parsed.data,
      photograph_url: parsed.data.photograph_url || null,
      project_id: parsed.data.project_id || null,
    })
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ testimonial: data });
});

adminRouter.delete("/testimonials", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Testimonial id required." });
    return;
  }
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ ok: true });
});

// Experience CRUD
adminRouter.get("/experience", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({ supabaseConfigured: false, experience: DEFAULT_EXPERIENCE });
    return;
  }
  const { data, error } = await supabase
    .from("experience")
    .select("*")
    .order("display_order", { ascending: true });
  res.json({ experience: data ?? [], ...(error ? { error: error.message } : {}) });
});

adminRouter.post("/experience", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const parsed = experienceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid experience." });
    return;
  }
  const { data, error } = await supabase
    .from("experience")
    .insert({ ...parsed.data, end_date: parsed.data.end_date || null })
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ experience: data });
});

adminRouter.patch("/experience", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  if (!body.id) {
    res.status(400).json({ error: "Experience id required." });
    return;
  }
  const parsed = experienceSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid experience." });
    return;
  }
  const { data, error } = await supabase
    .from("experience")
    .update({ ...parsed.data, end_date: parsed.data.end_date || null })
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ experience: data });
});

adminRouter.delete("/experience", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Experience id required." });
    return;
  }
  const { error } = await supabase.from("experience").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ ok: true });
});

// Services CRUD
adminRouter.get("/services", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({ supabaseConfigured: false, services: DEFAULT_SERVICES });
    return;
  }
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .order("display_order", { ascending: true });
  res.json({ services: data ?? [], ...(error ? { error: error.message } : {}) });
});

adminRouter.post("/services", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const parsed = serviceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid service." });
    return;
  }
  const { data, error } = await supabase
    .from("services")
    .insert(parsed.data)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ service: data });
});

adminRouter.patch("/services", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  if (!body.id) {
    res.status(400).json({ error: "Service id required." });
    return;
  }
  const parsed = serviceSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid service." });
    return;
  }
  const { data: previousService } = await supabase
    .from("services")
    .select("cover_image_url")
    .eq("id", body.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from("services")
    .update(parsed.data)
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await deleteReplacedStorageFiles(
    supabase,
    [
      (previousService as { cover_image_url?: string | null } | null)
        ?.cover_image_url,
    ],
    [parsed.data.cover_image_url]
  );

  res.json({ service: data });
});

adminRouter.delete("/services", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Service id required." });
    return;
  }
  const { data: existingService } = await supabase
    .from("services")
    .select("cover_image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await deleteReplacedStorageFiles(
    supabase,
    [
      (existingService as { cover_image_url?: string | null } | null)
        ?.cover_image_url,
    ],
    []
  );

  res.json({ ok: true });
});

// Profile
adminRouter.get("/profile", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({ supabaseConfigured: false, profile: DEFAULT_PROFILE });
    return;
  }
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("is_admin", true)
    .limit(1)
    .maybeSingle();
  res.json({ profile: data ?? null, ...(error ? { error: error.message } : {}) });
});

adminRouter.patch("/profile", async (req: AuthenticatedAdminRequest, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid profile." });
    return;
  }

  let targetId = body.id;
  if (!targetId) {
    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("is_admin", true)
      .limit(1)
      .maybeSingle();
    targetId = existing?.id;
  }

  const validUserId =
    req.adminUser?.id && UUID_REGEX.test(req.adminUser.id)
      ? req.adminUser.id
      : null;

  if (!targetId) {
    const { data, error } = await supabase
      .from("profiles")
      .insert({ ...parsed.data, user_id: validUserId, is_admin: true })
      .select("*")
      .single();
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ profile: data });
    return;
  }

  const { data: previousProfile } = await supabase
    .from("profiles")
    .select("profile_image_url, cv_url")
    .eq("id", targetId)
    .maybeSingle();

  const updatePayload = validUserId
    ? { ...parsed.data, user_id: validUserId }
    : parsed.data;

  const { data, error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", targetId)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  const prev = previousProfile as {
    profile_image_url?: string | null;
    cv_url?: string | null;
  } | null;
  await deleteReplacedStorageFiles(
    supabase,
    [prev?.profile_image_url, prev?.cv_url],
    [parsed.data.profile_image_url, parsed.data.cv_url]
  );

  res.json({ profile: data });
});

// Site Settings
adminRouter.get("/settings", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({
      supabaseConfigured: false,
      settings: DEFAULT_SITE_SETTINGS,
      publishedProjects: DEFAULT_PROJECTS,
    });
    return;
  }
  const [
    { data: settings, error: settingsError },
    { data: projects, error: projError },
  ] = await Promise.all([
    supabase.from("site_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("projects")
      .select("*")
      .eq("status", "published")
      .order("display_order", { ascending: true }),
  ]);
  const dbError = settingsError?.message || projError?.message || null;
  res.json({
    settings: settings ?? null,
    publishedProjects: projects ?? [],
    ...(dbError ? { error: dbError } : {}),
  });
});

adminRouter.patch("/settings", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid settings." });
    return;
  }

  let targetId = body.id;
  if (!targetId) {
    const { data: existing } = await supabase
      .from("site_settings")
      .select("id")
      .limit(1)
      .maybeSingle();
    targetId = existing?.id;
  }

  if (!targetId) {
    let { data, error } = await supabase
      .from("site_settings")
      .insert(parsed.data)
      .select("*")
      .single();
    if (
      error &&
      !parsed.data.hero_mobile_image_url &&
      (error.code === "42703" ||
        error.message.toLowerCase().includes("hero_mobile_image_url"))
    ) {
      const legacyPayload = { ...parsed.data } as Record<string, unknown>;
      delete legacyPayload.hero_mobile_image_url;
      ({ data, error } = await supabase
        .from("site_settings")
        .insert(legacyPayload)
        .select("*")
        .single());
    }
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ settings: data });
    return;
  }

  const { data: prevSettingsRow } = await supabase
    .from("site_settings")
    .select("hero_image_url, hero_mobile_image_url, social_share_image_url")
    .eq("id", targetId)
    .maybeSingle();
  const previousSettings = prevSettingsRow as {
    hero_image_url?: string | null;
    hero_mobile_image_url?: string | null;
    social_share_image_url?: string | null;
  } | null;

  let { data, error } = await supabase
    .from("site_settings")
    .update(parsed.data)
    .eq("id", targetId)
    .select("*")
    .single();
  if (
    error &&
    (error.code === "42703" ||
      error.message.toLowerCase().includes("hero_mobile_image_url"))
  ) {
    if (parsed.data.hero_mobile_image_url) {
      res.status(400).json({
        error:
          "Run supabase/migrations/0005_hero_responsive.sql in Supabase SQL Editor first to save the phone hero banner.",
      });
      return;
    }
    const legacyPayload = { ...parsed.data } as Record<string, unknown>;
    delete legacyPayload.hero_mobile_image_url;
    ({ data, error } = await supabase
      .from("site_settings")
      .update(legacyPayload)
      .eq("id", targetId)
      .select("*")
      .single());
  }
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await deleteReplacedStorageFiles(
    supabase,
    [
      previousSettings?.hero_image_url,
      previousSettings?.hero_mobile_image_url,
      previousSettings?.social_share_image_url,
    ],
    [
      parsed.data.hero_image_url,
      parsed.data.hero_mobile_image_url,
      parsed.data.social_share_image_url,
    ]
  );

  res.json({ settings: data });
});

// Show Reels CRUD (9:16 YouTube vertical showcase)
adminRouter.get("/reels", async (_req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.json({ supabaseConfigured: false, reels: DEFAULT_SHOW_REELS });
    return;
  }
  const { data, error } = await supabase
    .from("show_reels")
    .select("*")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    const isMissingTable =
      error.code === "42P01" ||
      error.message.toLowerCase().includes("does not exist") ||
      error.message.toLowerCase().includes("could not find the table");
    res.json({
      supabaseConfigured: true,
      tableMissing: isMissingTable,
      reels: [],
      error: error.message,
    });
    return;
  }

  res.json({ supabaseConfigured: true, reels: data ?? [] });
});

adminRouter.post("/reels", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const parsed = showReelSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid show reel data.",
    });
    return;
  }
  const { data, error } = await supabase
    .from("show_reels")
    .insert({
      ...parsed.data,
      poster_url: parsed.data.poster_url || null,
    })
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.status(201).json({ reel: data });
});

adminRouter.patch("/reels", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const body = (req.body ?? {}) as { id?: string } & Record<string, unknown>;
  if (!body.id) {
    res.status(400).json({ error: "Reel id required." });
    return;
  }
  const parsed = showReelSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid show reel data.",
    });
    return;
  }
  const { data: previousReel } = await supabase
    .from("show_reels")
    .select("poster_url")
    .eq("id", body.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from("show_reels")
    .update({
      ...parsed.data,
      poster_url: parsed.data.poster_url || null,
    })
    .eq("id", body.id)
    .select("*")
    .single();
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await deleteReplacedStorageFiles(
    supabase,
    [(previousReel as { poster_url?: string | null } | null)?.poster_url],
    [parsed.data.poster_url]
  );

  res.json({ reel: data });
});

adminRouter.delete("/reels", async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  const id = typeof req.query.id === "string" ? req.query.id : "";
  if (!id) {
    res.status(400).json({ error: "Reel id required." });
    return;
  }
  const { data: existingReel } = await supabase
    .from("show_reels")
    .select("poster_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("show_reels").delete().eq("id", id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await deleteReplacedStorageFiles(
    supabase,
    [(existingReel as { poster_url?: string | null } | null)?.poster_url],
    []
  );

  res.json({ ok: true });
});
