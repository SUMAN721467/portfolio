import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Camera,
  Film,
  FolderOpen,
  FolderPlus,
  Globe,
  FileText,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { Category, Project, WorkType } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { adminFetch } from "@/lib/api/adminFetch";
import { uploadImageToSupabase } from "@/lib/api/uploadImage";
import { resolveMediaUrl } from "@/lib/heroAsset";
import { slugify } from "@/lib/utils";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

interface WorkManagerProps {
  initialProjects: Project[];
  categories: Category[];
  initialError?: string | null;
}

export function WorkManager({
  initialProjects,
  categories,
  initialError = null,
}: WorkManagerProps) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>(initialProjects);

  const [workType, setWorkType] = useState<WorkType>("photo");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState<string>(categories[0]?.id ?? "");
  const [shortDescription, setShortDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [coverWidth, setCoverWidth] = useState(1600);
  const [coverHeight, setCoverHeight] = useState(1000);
  const [publishNow, setPublishNow] = useState(true);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [message, setMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | WorkType>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const pType: WorkType = p.work_type ?? "photo";
      if (typeFilter !== "all" && pType !== typeFilter) return false;
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.category?.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [projects, search, typeFilter, categoryFilter]);

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setUploadingCover(true);
    try {
      const uploaded = await uploadImageToSupabase(file);
      setCoverUrl(uploaded.url);
      setCoverWidth(uploaded.width);
      setCoverHeight(uploaded.height);
      setMessage(
        `Cover uploaded (${uploaded.width}x${uploaded.height}) to Supabase Storage.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload cover image."
      );
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleCreateFolder(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!title.trim()) {
      setError("Please enter a title for this Work folder.");
      return;
    }

    if (!coverUrl.trim()) {
      setError("Please upload a cover image for this Work folder.");
      return;
    }

    setCreating(true);
    try {
      const generatedSlug =
        slugify(slug || title) || `work-${Date.now().toString(36)}`;
      const res = await adminFetch("/api/admin/projects", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          slug: generatedSlug,
          category_id: categoryId || null,
          work_type: workType,
          short_description: shortDescription.trim(),
          full_description: shortDescription.trim(),
          cover_image_url: coverUrl.trim(),
          cover_image_width: coverWidth,
          cover_image_height: coverHeight,
          project_date: new Date().toISOString().slice(0, 10),
          status: publishNow ? "published" : "draft",
          display_order: 0,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        project?: Project;
        error?: string;
      };

      if (!res.ok || !data.project) {
        setError(data.error ?? "Unable to create Work folder in Supabase.");
        return;
      }

      navigate(`/admin/projects/${data.project.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleStatus(project: Project) {
    const nextStatus = project.status === "published" ? "draft" : "published";
    const res = await adminFetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, status: nextStatus } : p))
      );
    }
  }

  async function executeDeleteFolder(project: Project) {
    const res = await adminFetch(`/api/admin/projects/${project.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setMessage(`Deleted "${project.title}".`);
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete Work folder.");
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="editorial-label">Public /work Publisher</p>
          <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
            Work
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-text-secondary">
            Create a Photo or Video shoot folder with a cover image and category. After creating it, open the folder inside Projects to manage its title, description, 9:16 / 16:9 YouTube videos, and free-grid photo uploads.
          </p>
        </div>
        <Link
          to="/admin/categories"
          className="inline-flex shrink-0 items-center border border-border px-4 py-2 font-label text-[11px] uppercase tracking-[0.16em] text-accent hover:border-accent"
        >
          Manage Categories
        </Link>
      </div>

      {error ? (
        <div className="border border-red-900 bg-red-950/30 p-4 text-xs text-red-300">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {message}
        </div>
      ) : null}

      <form
        onSubmit={handleCreateFolder}
        className="grid gap-6 border border-border bg-bg-card p-6 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-5 w-5 text-accent" />
            <h2 className="font-serif text-2xl text-text-primary">
              Create Work Folder
            </h2>
          </div>

          <div>
            <span className="mb-2 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              Work Type *
            </span>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex cursor-pointer items-center gap-3 border px-4 py-3 text-sm transition-colors ${
                  workType === "photo"
                    ? "border-accent bg-accent/10 text-text-primary"
                    : "border-border bg-bg-primary text-text-secondary hover:border-accent/50"
                }`}
              >
                <input
                  type="radio"
                  name="work_type"
                  value="photo"
                  checked={workType === "photo"}
                  onChange={() => setWorkType("photo")}
                  className="accent-[#B69A75]"
                />
                <Camera className="h-4 w-4 text-accent" />
                <span>Photo</span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-3 border px-4 py-3 text-sm transition-colors ${
                  workType === "video"
                    ? "border-accent bg-accent/10 text-text-primary"
                    : "border-border bg-bg-primary text-text-secondary hover:border-accent/50"
                }`}
              >
                <input
                  type="radio"
                  name="work_type"
                  value="video"
                  checked={workType === "video"}
                  onChange={() => setWorkType("video")}
                  className="accent-[#B69A75]"
                />
                <Film className="h-4 w-4 text-accent" />
                <span>Video</span>
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                Folder / Event Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Satinder Sartaj — Live Concert"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSlug(slugify(e.target.value));
                }}
                className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                Category (From Supabase) *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {!cat.is_active ? " (Inactive)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              Short Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Brief overview for the folder..."
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2.5 text-xs text-text-primary">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(e) => setPublishNow(e.target.checked)}
                className="h-4 w-4 accent-[#B69A75]"
              />
              Publish immediately on /work
            </label>

            <Button
              type="submit"
              variant="primary"
              disabled={creating || uploadingCover}
            >
              <FolderPlus className="h-4 w-4" />
              {creating ? "Creating Folder..." : "Create & Open Folder"}
            </Button>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div>
            <span className="mb-2 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              Cover Image *
            </span>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-accent/50 bg-bg-primary p-5 text-center transition-colors hover:border-accent">
              <Upload className="h-5 w-5 text-accent" />
              <span className="mt-2 font-label text-[11px] uppercase tracking-[0.18em] text-text-primary">
                {uploadingCover ? "Uploading to Supabase..." : "Upload Cover Photo"}
              </span>
              <span className="mt-1 text-[11px] text-text-secondary">
                JPG, PNG, WebP, AVIF (auto-saves ratio to Supabase)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploadingCover}
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
          </div>

          {coverUrl ? (
            <div className="rounded-xl border border-accent/35 bg-bg-primary p-1">
              <div
                className="relative max-h-56 w-full overflow-hidden rounded-[9px] bg-bg-secondary"
                style={{ aspectRatio: `${coverWidth} / ${coverHeight}` }}
              >
                <img
                  src={resolveMediaUrl(coverUrl, 900)}
                  alt={title || "Cover preview"}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <p className="px-2 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-text-secondary">
                Ratio: {coverWidth} × {coverHeight}
              </p>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center border border-border bg-bg-primary/60 p-6 text-center text-xs text-text-secondary">
              Cover preview will appear here after upload.
            </div>
          )}
        </div>
      </form>

      <div className="grid gap-3 border border-border bg-bg-card p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search work folders..."
            className="w-full border border-border bg-bg-primary py-2.5 pl-9 pr-3 text-sm text-text-primary focus:border-accent focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "all" | WorkType)}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
        >
          <option value="all">All Types (Photo &amp; Video)</option>
          <option value="photo">Photo Folders</option>
          <option value="video">Video Folders</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="border border-border bg-bg-card p-10 text-center text-sm text-text-secondary sm:col-span-2 lg:col-span-3">
            No Work folders found in Supabase yet. Create your first folder above.
          </div>
        ) : (
          filtered.map((project) => {
            const pType: WorkType = project.work_type ?? "photo";
            return (
              <div
                key={project.id}
                className="flex flex-col justify-between rounded-xl border border-accent/35 bg-bg-card p-1.5"
              >
                <div>
                  <Link
                    to={`/admin/projects/${project.id}`}
                    className="group relative block aspect-[16/10] w-full overflow-hidden rounded-[8px] bg-bg-primary"
                  >
                    <img
                      src={resolveMediaUrl(project.cover_image_url, 800)}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded border border-accent/50 bg-bg-primary/85 px-2 py-0.5 font-label text-[10px] uppercase tracking-[0.16em] text-accent">
                      {pType === "video" ? (
                        <Film className="h-3 w-3" />
                      ) : (
                        <Camera className="h-3 w-3" />
                      )}
                      {pType}
                    </span>
                  </Link>

                  <div className="space-y-1.5 p-3">
                    <p className="font-label text-[10px] uppercase tracking-[0.18em] text-accent">
                      {project.category?.name ?? "Uncategorized"}
                    </p>
                    <h3 className="font-serif text-xl text-text-primary">
                      {project.title}
                    </h3>
                    {project.short_description ? (
                      <p className="line-clamp-2 text-xs text-text-secondary">
                        {project.short_description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border p-3">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/projects/${project.id}`}
                      className="inline-flex items-center gap-1.5 border border-accent/60 bg-accent/10 px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-accent hover:bg-accent hover:text-bg-primary"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Open Folder
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(project)}
                      className={`inline-flex items-center gap-1 border px-2.5 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] ${
                        project.status === "published"
                          ? "border-accent/50 text-accent"
                          : "border-border text-text-secondary"
                      }`}
                    >
                      {project.status === "published" ? (
                        <Globe className="h-3 w-3" />
                      ) : (
                        <FileText className="h-3 w-3" />
                      )}
                      {project.status}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        title: "Delete Work Folder",
                        label: project.title,
                        description:
                          "This folder and all photos/videos inside it will be permanently removed from Supabase.",
                        onConfirm: () => executeDeleteFolder(project),
                      })
                    }
                    title="Delete folder"
                    className="border border-border p-1.5 text-text-secondary hover:border-red-900 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
