import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Upload, Film, ImageIcon, Trash2, Search, RefreshCw, Plus } from "lucide-react";
import type { MediaSection, Project, ProjectMedia, VideoSource } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { SmartVideoPlayer } from "@/components/portfolio/SmartVideoPlayer";
import { adminFetch } from "@/lib/api/adminFetch";
import { resolveMediaUrl } from "@/lib/heroAsset";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

interface MediaLibraryManagerProps {
  initialMedia: ProjectMedia[];
  projects: Project[];
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

export function MediaLibraryManager({
  initialMedia,
  projects,
}: MediaLibraryManagerProps) {
  const [media, setMedia] = useState<ProjectMedia[]>(initialMedia);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video">("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");

  const [uploading, setUploading] = useState(false);
  const [uploadProjectId, setUploadProjectId] = useState<string>("");
  const [uploadSection, setUploadSection] = useState<MediaSection>("library");
  const [uploadTitle, setUploadTitle] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [extUrl, setExtUrl] = useState("");
  const [extSource, setExtSource] = useState<VideoSource>("youtube");
  const [extTitle, setExtTitle] = useState("");
  const [extPoster, setExtPoster] = useState("");
  const [extProjectId, setExtProjectId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return media.filter((item) => {
      if (typeFilter !== "all" && item.media_type !== typeFilter) return false;
      if (projectFilter === "unassigned" && item.project_id) return false;
      if (
        projectFilter !== "all" &&
        projectFilter !== "unassigned" &&
        item.project_id !== projectFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q)
      );
    });
  }, [media, search, typeFilter, projectFilter]);

  async function uploadFileToCloudinary(file: File, replaceMediaId?: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
    if (!isImage && !isVideo) {
      setErrorMessage(
        "Unsupported file type. Allowed: JPG, PNG, WebP, AVIF, MP4, MOV, WebM."
      );
      return;
    }

    const resourceType = isVideo ? "video" : "image";
    setUploading(true);

    try {
      const signRes = await adminFetch("/api/admin/cloudinary/sign", {
        method: "POST",
        body: JSON.stringify({
          resourceType,
          fileName: file.name,
          fileSize: file.size,
        }),
      });

      const signData = (await signRes.json()) as {
        error?: string;
        signature?: string;
        timestamp?: number;
        folder?: string;
        apiKey?: string;
        cloudName?: string;
      };

      if (!signRes.ok || !signData.signature || !signData.cloudName || !signData.apiKey) {
        setErrorMessage(
          signData.error ?? "Unable to obtain Cloudinary upload signature."
        );
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", signData.apiKey);
      formData.append("timestamp", String(signData.timestamp));
      formData.append("signature", signData.signature);
      formData.append("folder", signData.folder ?? "suman-portfolio");

      const cldRes = await fetch(
        `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const cldJson = (await cldRes.json()) as {
        secure_url?: string;
        public_id?: string;
        width?: number;
        height?: number;
        error?: { message?: string };
      };

      if (!cldRes.ok || !cldJson.secure_url) {
        setErrorMessage(cldJson.error?.message ?? "Cloudinary upload failed.");
        return;
      }

      if (replaceMediaId) {
        const patchRes = await adminFetch("/api/admin/media", {
          method: "PATCH",
          body: JSON.stringify({
            id: replaceMediaId,
            url: cldJson.secure_url,
            cloudinary_public_id: cldJson.public_id ?? null,
            width: cldJson.width ?? 1600,
            height: cldJson.height ?? 900,
          }),
        });
        const patchData = (await patchRes.json()) as {
          item?: ProjectMedia;
          error?: string;
        };
        if (patchRes.ok && patchData.item) {
          setMedia((prev) =>
            prev.map((m) => (m.id === replaceMediaId ? patchData.item! : m))
          );
          setStatusMessage("Media asset replaced.");
        } else {
          setErrorMessage(patchData.error ?? "Failed to update media record.");
        }
      } else {
        const saveRes = await adminFetch("/api/admin/media", {
          method: "POST",
          body: JSON.stringify({
            project_id: uploadProjectId || null,
            media_type: resourceType,
            section: uploadSection,
            url: cldJson.secure_url,
            cloudinary_public_id: cldJson.public_id ?? null,
            video_source: resourceType === "video" ? "cloudinary" : null,
            title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ""),
            alt_text: uploadTitle.trim() || file.name,
            width: cldJson.width ?? 1600,
            height: cldJson.height ?? (resourceType === "video" ? 900 : 1000),
          }),
        });
        const saveData = (await saveRes.json()) as {
          item?: ProjectMedia;
          error?: string;
        };
        if (saveRes.ok && saveData.item) {
          setMedia((prev) => [saveData.item!, ...prev]);
          setUploadTitle("");
          setStatusMessage("Uploaded to Cloudinary and saved to library.");
        } else {
          setErrorMessage(saveData.error ?? "Failed to save media metadata.");
        }
      }
    } catch {
      setErrorMessage("Upload failed due to a network error.");
    } finally {
      setUploading(false);
    }
  }

  async function handleFileInput(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      await uploadFileToCloudinary(file);
    }
    e.target.value = "";
  }

  async function handleAddExternalVideo(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminFetch("/api/admin/media", {
      method: "POST",
      body: JSON.stringify({
        project_id: extProjectId || null,
        media_type: "video",
        section: "video",
        url: extUrl.trim(),
        video_source: extSource,
        poster_url: extPoster.trim() || null,
        title: extTitle.trim() || "External Video",
        width: 1600,
        height: 900,
      }),
    });
    const data = (await res.json()) as { item?: ProjectMedia; error?: string };
    if (res.ok && data.item) {
      setMedia((prev) => [data.item!, ...prev]);
      setExtUrl("");
      setExtTitle("");
      setExtPoster("");
      setStatusMessage("External video saved to library.");
    } else {
      setErrorMessage(data.error ?? "Unable to save external video.");
    }
  }

  async function handleAssignProject(mediaId: string, projectId: string) {
    const res = await adminFetch("/api/admin/media", {
      method: "PATCH",
      body: JSON.stringify({ id: mediaId, project_id: projectId || null }),
    });
    const data = (await res.json()) as { item?: ProjectMedia };
    if (res.ok && data.item) {
      setMedia((prev) => prev.map((m) => (m.id === mediaId ? data.item! : m)));
    }
  }

  async function executeDelete(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await adminFetch(`/api/admin/media?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMedia((prev) => prev.filter((m) => m.id !== id));
      setStatusMessage("Media asset deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete media asset.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-label">Cloudinary &amp; Video Assets</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Media Library
        </h1>
      </div>

      {errorMessage ? (
        <div className="border border-red-900 bg-red-950/30 p-4 text-xs text-red-300">
          {errorMessage}
        </div>
      ) : null}
      {statusMessage ? (
        <div className="border border-accent/60 bg-accent/10 p-4 text-xs text-text-primary">
          {statusMessage}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 border border-border bg-bg-card p-6">
          <div className="flex items-center gap-2.5">
            <Upload className="h-4 w-4 text-accent" />
            <h2 className="font-serif text-2xl text-text-primary">
              Upload Image or Video (Cloudinary)
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Asset title / alt text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary sm:col-span-2"
            />
            <select
              value={uploadProjectId}
              onChange={(e) => setUploadProjectId(e.target.value)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            >
              <option value="">Unassigned (Library)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <select
              value={uploadSection}
              onChange={(e) => setUploadSection(e.target.value as MediaSection)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            >
              <option value="library">Library</option>
              <option value="gallery">Project Gallery</option>
              <option value="bts">Behind the Scenes</option>
              <option value="video">Video</option>
            </select>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-border bg-bg-primary p-6 text-center transition-colors hover:border-accent">
            <Upload className="h-5 w-5 text-accent" />
            <span className="mt-2 font-label text-xs uppercase tracking-[0.18em] text-text-primary">
              {uploading ? "Uploading to Cloudinary..." : "Select Image or Video File"}
            </span>
            <span className="mt-1 text-xs text-text-secondary">
              JPG, PNG, WebP, AVIF, MP4, MOV, WebM (signed Node.js upload)
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm"
              disabled={uploading}
              onChange={handleFileInput}
              className="hidden"
            />
          </label>
        </section>

        <form
          onSubmit={handleAddExternalVideo}
          className="space-y-4 border border-border bg-bg-card p-6"
        >
          <div className="flex items-center gap-2.5">
            <Film className="h-4 w-4 text-accent" />
            <h2 className="font-serif text-2xl text-text-primary">
              Add External Video (YouTube / Vimeo)
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={extSource}
              onChange={(e) => setExtSource(e.target.value as VideoSource)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            >
              <option value="youtube">YouTube</option>
              <option value="vimeo">Vimeo</option>
              <option value="cloudinary">Cloudinary URL</option>
            </select>
            <select
              value={extProjectId}
              onChange={(e) => setExtProjectId(e.target.value)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            >
              <option value="">Unassigned (Library)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <input
              type="url"
              required
              placeholder="Video URL (https://...)"
              value={extUrl}
              onChange={(e) => setExtUrl(e.target.value)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Title"
              value={extTitle}
              onChange={(e) => setExtTitle(e.target.value)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            />
            <input
              type="url"
              placeholder="Poster Thumbnail URL (optional)"
              value={extPoster}
              onChange={(e) => setExtPoster(e.target.value)}
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            />
          </div>
          <Button type="submit" variant="outline">
            <Plus className="h-4 w-4" />
            Save Video Asset
          </Button>
        </form>
      </div>

      <div className="grid gap-3 border border-border bg-bg-card p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media..."
            className="w-full border border-border bg-bg-primary py-2.5 pl-9 pr-3 text-sm text-text-primary"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as "all" | "image" | "video")
          }
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
        >
          <option value="all">All Media Types</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
        </select>
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
        >
          <option value="all">All Projects</option>
          <option value="unassigned">Unassigned Only</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between border border-border bg-bg-card"
          >
            <div>
              {item.media_type === "video" ? (
                <SmartVideoPlayer
                  url={item.url}
                  source={item.video_source}
                  posterUrl={item.poster_url}
                  title={item.title}
                  width={item.width}
                  height={item.height}
                />
              ) : (
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-bg-primary">
                  <img
                    src={resolveMediaUrl(item.url, 800)}
                    alt={item.alt_text || item.title || "Media"}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-2 p-4">
                <div className="flex items-center gap-2 font-label text-[10px] uppercase tracking-[0.18em] text-accent">
                  {item.media_type === "video" ? (
                    <Film className="h-3.5 w-3.5" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {item.media_type} · {item.section} · {item.width}x{item.height}
                  </span>
                </div>
                <p className="truncate text-sm font-medium text-text-primary">
                  {item.title || "Untitled Asset"}
                </p>
                <input
                  type="text"
                  readOnly
                  value={item.url}
                  onClick={(e) => e.currentTarget.select()}
                  className="w-full border border-border bg-bg-primary px-2.5 py-1.5 text-[11px] text-text-secondary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border p-3">
              <select
                value={item.project_id ?? ""}
                onChange={(e) => handleAssignProject(item.id, e.target.value)}
                className="min-w-0 flex-1 border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-primary"
              >
                <option value="">Unassigned</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>

              <label
                title="Replace media file"
                className="cursor-pointer border border-border p-1.5 text-text-secondary hover:border-accent hover:text-accent"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadFileToCloudinary(f, item.id);
                    e.target.value = "";
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setDeleteTarget({
                    title: "Delete Media Asset",
                    label: item.title || item.url,
                    description:
                      "This media asset will be removed from Supabase and Cloudinary.",
                    onConfirm: () => executeDelete(item.id),
                  })
                }
                title="Delete media"
                className="border border-border p-1.5 text-text-secondary hover:border-red-900 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
