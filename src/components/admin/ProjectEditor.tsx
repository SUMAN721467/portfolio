import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Eye,
  Film,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  Category,
  Project,
  ProjectCredit,
  ProjectMedia,
  VideoSource,
  WorkType,
} from "@/types/database";
import { Button } from "@/components/ui/Button";
import { extractYouTubeId, slugify } from "@/lib/utils";
import { adminFetch } from "@/lib/api/adminFetch";
import { uploadImageToSupabase } from "@/lib/api/uploadImage";
import { resolveMediaUrl } from "@/lib/heroAsset";
import { SmartVideoPlayer } from "@/components/portfolio/SmartVideoPlayer";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

interface ProjectEditorProps {
  project?: Project;
  initialMedia?: ProjectMedia[];
  categories: Category[];
  allProjects: Project[];
  libraryMedia?: ProjectMedia[];
}

export function ProjectEditor({
  project,
  initialMedia = [],
  categories,
  allProjects,
}: ProjectEditorProps) {
  const navigate = useNavigate();
  const isNew = !project;

  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [workType, setWorkType] = useState<WorkType>(project?.work_type ?? "photo");
  const [shortDescription, setShortDescription] = useState(
    project?.short_description ?? ""
  );
  const [fullDescription, setFullDescription] = useState(
    project?.full_description ?? ""
  );
  const [coverImageUrl, setCoverImageUrl] = useState(
    project?.cover_image_url ?? "/placeholders/frame-landscape.svg"
  );
  const [coverWidth, setCoverWidth] = useState(project?.cover_image_width ?? 1600);
  const [coverHeight, setCoverHeight] = useState(project?.cover_image_height ?? 1000);
  const [btsNotes, setBtsNotes] = useState(project?.bts_notes ?? "");
  const [credits, setCredits] = useState<ProjectCredit[]>(project?.credits ?? []);
  const [relatedIds, setRelatedIds] = useState<string[]>(
    project?.related_project_ids ?? []
  );
  const [status, setStatus] = useState<"draft" | "published">(
    project?.status ?? "published"
  );
  const [seoTitle, setSeoTitle] = useState(project?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(
    project?.seo_description ?? ""
  );

  const [media, setMedia] = useState<ProjectMedia[]>(initialMedia);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [photoUploadStatus, setPhotoUploadStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Upload switcher + add video inside folder
  const [galleryUploadType, setGalleryUploadType] = useState<WorkType>(
    project?.work_type ?? "photo"
  );
  const [videoRatio, setVideoRatio] = useState<"16:9" | "9:16">("16:9");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [videoCaption, setVideoCaption] = useState("");
  const [addingVideo, setAddingVideo] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(
    null
  );

  const photoItems = media.filter((m) => m.media_type === "image");
  const videoItems = media.filter((m) => m.media_type === "video");

  async function saveProject(overrideStatus?: "draft" | "published") {
    setError(null);
    setSuccess(null);
    setSaving(true);

    const payload = {
      title,
      slug: slug || slugify(title),
      category_id: project?.category_id ?? categories[0]?.id ?? null,
      work_type: workType,
      short_description: shortDescription,
      full_description: fullDescription,
      cover_image_url: coverImageUrl,
      cover_image_width: Number(coverWidth) || 1600,
      cover_image_height: Number(coverHeight) || 1000,
      project_date: project?.project_date ?? new Date().toISOString().slice(0, 10),
      client_name: project?.client_name ?? "",
      role: project?.role ?? "Cinematographer, Photographer & Editor",
      bts_notes: btsNotes,
      credits: credits.filter((c) => c.role.trim() && c.name.trim()),
      related_project_ids: relatedIds,
      is_featured: project?.is_featured ?? false,
      status: overrideStatus ?? status,
      seo_title: seoTitle,
      seo_description: seoDescription,
      display_order: project?.display_order ?? 0,
    };

    try {
      const res = await adminFetch(
        isNew ? "/api/admin/projects" : `/api/admin/projects/${project.id}`,
        {
          method: isNew ? "POST" : "PATCH",
          body: JSON.stringify(payload),
        }
      );

      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setError(data.error ?? "Unable to save project.");
        return;
      }

      setStatus(data.project.status);
      setSuccess(
        overrideStatus === "published"
          ? "Saved & published to /work."
          : "Project folder saved."
      );

      if (isNew) {
        navigate(`/admin/projects/${data.project.id}`);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void saveProject();
  }

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setSuccess(null);
    setUploadingCover(true);
    try {
      const uploaded = await uploadImageToSupabase(file);
      setCoverImageUrl(uploaded.url);
      setCoverWidth(uploaded.width);
      setCoverHeight(uploaded.height);
      setSuccess(
        `Cover image uploaded (${uploaded.width}×${uploaded.height}). Click Publish or Save to apply.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload cover photo."
      );
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleUploadPhotos(e: ChangeEvent<HTMLInputElement>) {
    if (!project) return;
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setError(null);
    setSuccess(null);

    try {
      const createdItems: ProjectMedia[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i]!;
        setPhotoUploadStatus(
          `Uploading photo ${i + 1} of ${files.length} to Supabase...`
        );
        const uploaded = await uploadImageToSupabase(file);
        const baseTitle = file.name.replace(/\.[^.]+$/, "");

        const res = await adminFetch("/api/admin/media", {
          method: "POST",
          body: JSON.stringify({
            project_id: project.id,
            media_type: "image",
            section: "gallery",
            url: uploaded.url,
            video_source: null,
            poster_url: null,
            title: baseTitle,
            caption: "",
            alt_text: baseTitle || title,
            width: uploaded.width,
            height: uploaded.height,
            display_order: media.length + i + 1,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          item?: ProjectMedia;
          error?: string;
        };

        if (!res.ok || !data.item) {
          throw new Error(data.error ?? `Failed to save photo "${file.name}".`);
        }

        createdItems.push(data.item);
      }

      setMedia((prev) => [...prev, ...createdItems]);
      setSuccess(
        `Uploaded ${createdItems.length} photo${createdItems.length === 1 ? "" : "s"} in original natural ratio.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload photos."
      );
    } finally {
      setPhotoUploadStatus(null);
    }
  }

  async function handleAddVideoItem() {
    if (!project) return;
    const trimmedUrl = videoUrl.trim();
    if (!trimmedUrl) {
      setError("Paste a YouTube link before adding the video.");
      return;
    }

    let source: VideoSource = "youtube";
    if (trimmedUrl.includes("vimeo.com")) {
      source = "vimeo";
    } else if (!extractYouTubeId(trimmedUrl)) {
      setError(
        "Please enter a valid YouTube link (e.g. https://youtu.be/... or https://youtube.com/shorts/...)."
      );
      return;
    }

    setError(null);
    setSuccess(null);
    setAddingVideo(true);

    const dims =
      videoRatio === "9:16"
        ? { width: 1080, height: 1920 }
        : { width: 1920, height: 1080 };

    try {
      const res = await adminFetch("/api/admin/media", {
        method: "POST",
        body: JSON.stringify({
          project_id: project.id,
          media_type: "video",
          section: "video",
          url: trimmedUrl,
          video_source: source,
          poster_url: null,
          title: videoTitle.trim() || `${title} (${videoRatio})`,
          caption: videoCaption.trim(),
          alt_text: videoTitle.trim() || title,
          width: dims.width,
          height: dims.height,
          display_order: media.length + 1,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        item?: ProjectMedia;
        error?: string;
      };
      if (res.ok && data.item) {
        setMedia((prev) => [...prev, data.item!]);
        setVideoUrl("");
        setVideoTitle("");
        setVideoCaption("");
        setSuccess(`Added ${videoRatio} video to folder.`);
      } else {
        setError(data.error ?? "Unable to add video.");
      }
    } finally {
      setAddingVideo(false);
    }
  }

  async function handleRemoveMedia(mediaId: string) {
    setError(null);
    const res = await adminFetch(`/api/admin/media?id=${mediaId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMedia((prev) => prev.filter((m) => m.id !== mediaId));
      setSuccess("Media item removed from folder.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete media item.");
    }
  }

  function toggleRelated(id: string) {
    setRelatedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/admin/projects"
              className="inline-flex items-center gap-2 font-label text-xs uppercase tracking-[0.18em] text-text-secondary hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Projects
            </Link>
            <Link
              to="/admin/work"
              className="font-label text-xs uppercase tracking-[0.18em] text-accent hover:underline"
            >
              Work Publisher
            </Link>
          </div>
          <h1 className="mt-2 font-serif text-3xl text-text-primary">
            {isNew ? "Create New Project Folder" : `Folder: ${project.title}`}
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          {!isNew ? (
            <Link
              to={`/admin/projects/${project.id}/preview`}
              className="inline-flex items-center gap-2 border border-border px-4 py-2.5 font-label text-xs uppercase tracking-[0.18em] text-text-primary hover:border-accent hover:text-accent"
            >
              <Eye className="h-4 w-4" />
              Preview
            </Link>
          ) : null}
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void saveProject("draft")}
          >
            Save Draft
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={saving}
            onClick={() => void saveProject("published")}
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Publish"}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="border border-accent/60 bg-accent/10 p-4 text-sm text-text-primary">
          {success}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="space-y-5 border border-border bg-bg-card p-6">
            <h2 className="font-serif text-2xl text-text-primary">
              Title &amp; Description
            </h2>

            <div>
              <span className="mb-2 block font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                Folder Type
              </span>
              <div className="grid max-w-md grid-cols-2 gap-3">
                <label
                  className={`flex cursor-pointer items-center gap-2.5 border px-3.5 py-2.5 text-sm ${
                    workType === "photo"
                      ? "border-accent bg-accent/10 text-text-primary"
                      : "border-border bg-bg-primary text-text-secondary"
                  }`}
                >
                  <input
                    type="radio"
                    name="editor_work_type"
                    value="photo"
                    checked={workType === "photo"}
                    onChange={() => setWorkType("photo")}
                    className="accent-[#B69A75]"
                  />
                  <Camera className="h-4 w-4 text-accent" />
                  <span>Photo</span>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-2.5 border px-3.5 py-2.5 text-sm ${
                    workType === "video"
                      ? "border-accent bg-accent/10 text-text-primary"
                      : "border-border bg-bg-primary text-text-secondary"
                  }`}
                >
                  <input
                    type="radio"
                    name="editor_work_type"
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

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (isNew) setSlug(slugify(e.target.value));
                  }}
                  className="w-full border border-border bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                  Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  className="w-full border border-border bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                Short Description
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full border border-border bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                Full Description / Story
              </label>
              <textarea
                rows={4}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                className="w-full border border-border bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
          </section>

          <section className="space-y-6 border border-border bg-bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="editorial-label">Folder Gallery</p>
                <h2 className="mt-1 font-serif text-2xl text-text-primary">
                  Photos &amp; Videos
                </h2>
              </div>
              <span className="font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                {photoItems.length} Photos · {videoItems.length} Videos
              </span>
            </div>

            {isNew ? (
              <p className="border border-border bg-bg-primary p-4 text-xs text-text-secondary">
                Save or publish this folder first, then you can upload photos and add 9:16 or 16:9 YouTube videos inside it.
              </p>
            ) : (
              <>
                <div className="space-y-4 border border-border bg-bg-primary p-5">
                  <div>
                    <span className="mb-2 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                      Select Media Type to Add
                    </span>
                    <div className="grid max-w-md grid-cols-2 gap-3">
                      <label
                        className={`flex cursor-pointer items-center gap-2.5 border px-3.5 py-2.5 text-sm ${
                          galleryUploadType === "photo"
                            ? "border-accent bg-accent/10 text-text-primary"
                            : "border-border bg-bg-card text-text-secondary"
                        }`}
                      >
                        <input
                          type="radio"
                          name="gallery_upload_type"
                          value="photo"
                          checked={galleryUploadType === "photo"}
                          onChange={() => setGalleryUploadType("photo")}
                          className="accent-[#B69A75]"
                        />
                        <Camera className="h-4 w-4 text-accent" />
                        <span>Photo</span>
                      </label>

                      <label
                        className={`flex cursor-pointer items-center gap-2.5 border px-3.5 py-2.5 text-sm ${
                          galleryUploadType === "video"
                            ? "border-accent bg-accent/10 text-text-primary"
                            : "border-border bg-bg-card text-text-secondary"
                        }`}
                      >
                        <input
                          type="radio"
                          name="gallery_upload_type"
                          value="video"
                          checked={galleryUploadType === "video"}
                          onChange={() => setGalleryUploadType("video")}
                          className="accent-[#B69A75]"
                        />
                        <Film className="h-4 w-4 text-accent" />
                        <span>Video</span>
                      </label>
                    </div>
                  </div>

                  {galleryUploadType === "photo" ? (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 font-serif text-lg text-text-primary">
                          <Camera className="h-4 w-4 text-accent" />
                          Upload Photos (Free Masonry Grid)
                        </h3>
                        <span className="text-[11px] text-text-secondary">
                          Natural ratio preserved automatically
                        </span>
                      </div>

                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-accent/50 bg-bg-card p-6 text-center transition-colors hover:border-accent">
                        <Upload className="h-6 w-6 text-accent" />
                        <span className="mt-2 font-label text-xs uppercase tracking-[0.18em] text-text-primary">
                          {photoUploadStatus || "Select Photos to Upload (Multiple Allowed)"}
                        </span>
                        <span className="mt-1 text-xs text-text-secondary">
                          JPG, PNG, WebP, AVIF · Stored directly in Supabase Storage
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={Boolean(photoUploadStatus)}
                          onChange={handleUploadPhotos}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-4 pt-1">
                      <h3 className="flex items-center gap-2 font-serif text-lg text-text-primary">
                        <Film className="h-4 w-4 text-accent" />
                        Add Video (YouTube Link + 9:16 / 16:9 Ratio)
                      </h3>

                      <div>
                        <span className="mb-2 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                          Video Aspect Ratio *
                        </span>
                        <div className="grid max-w-md grid-cols-2 gap-3">
                          <label
                            className={`flex cursor-pointer items-center justify-between border px-3.5 py-2.5 text-xs ${
                              videoRatio === "16:9"
                                ? "border-accent bg-accent/10 text-text-primary"
                                : "border-border bg-bg-card text-text-secondary"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="video_ratio"
                                value="16:9"
                                checked={videoRatio === "16:9"}
                                onChange={() => setVideoRatio("16:9")}
                                className="accent-[#B69A75]"
                              />
                              16:9 Landscape
                            </span>
                            <span className="inline-block h-3.5 w-6 border border-accent/70" />
                          </label>

                          <label
                            className={`flex cursor-pointer items-center justify-between border px-3.5 py-2.5 text-xs ${
                              videoRatio === "9:16"
                                ? "border-accent bg-accent/10 text-text-primary"
                                : "border-border bg-bg-card text-text-secondary"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="video_ratio"
                                value="9:16"
                                checked={videoRatio === "9:16"}
                                onChange={() => setVideoRatio("9:16")}
                                className="accent-[#B69A75]"
                              />
                              9:16 Vertical
                            </span>
                            <span className="inline-block h-5 w-3 border border-accent/70" />
                          </label>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="url"
                          placeholder="YouTube Link (https://youtu.be/... or /shorts/...)"
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          className="border border-border bg-bg-card px-3 py-2 text-sm text-text-primary sm:col-span-2"
                        />
                        <input
                          type="text"
                          placeholder="Video Title (optional)"
                          value={videoTitle}
                          onChange={(e) => setVideoTitle(e.target.value)}
                          className="border border-border bg-bg-card px-3 py-2 text-sm text-text-primary"
                        />
                        <input
                          type="text"
                          placeholder="Caption (optional)"
                          value={videoCaption}
                          onChange={(e) => setVideoCaption(e.target.value)}
                          className="border border-border bg-bg-card px-3 py-2 text-sm text-text-primary"
                        />
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        disabled={addingVideo}
                        onClick={handleAddVideoItem}
                      >
                        <Plus className="h-4 w-4" />
                        {addingVideo ? "Adding Video..." : `Add ${videoRatio} Video`}
                      </Button>
                    </div>
                  )}
                </div>

                {photoItems.length > 0 ? (
                  <div className="space-y-3">
                    <p className="font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                      Uploaded Photos ({photoItems.length})
                    </p>
                    <div className="columns-2 gap-3 sm:columns-3 sm:gap-4">
                      {photoItems.map((item) => {
                        const hasDims = item.width > 0 && item.height > 0;
                        return (
                          <div
                            key={item.id}
                            className="group relative mb-3 break-inside-avoid rounded-xl border border-accent/35 bg-bg-primary p-[3px] sm:mb-4 sm:p-1"
                          >
                            <div
                              className="relative w-full overflow-hidden rounded-[9px] bg-bg-secondary"
                              style={
                                hasDims
                                  ? { aspectRatio: `${item.width} / ${item.height}` }
                                  : undefined
                              }
                            >
                              <img
                                src={resolveMediaUrl(item.url, 900)}
                                alt={item.alt_text || item.title || title}
                                loading="lazy"
                                className={`block w-full ${
                                  hasDims ? "h-full object-cover object-top" : "h-auto"
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    title: "Delete Photo",
                                    label: item.title || "this gallery photo",
                                    description:
                                      "This photo will be permanently deleted from Supabase.",
                                    onConfirm: () => handleRemoveMedia(item.id),
                                  })
                                }
                                title="Delete photo"
                                className="absolute right-2 top-2 rounded border border-red-900/70 bg-bg-primary/90 p-1.5 text-red-300 transition-colors hover:bg-red-900 hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="truncate px-1.5 py-1 font-label text-[10px] uppercase tracking-[0.14em] text-text-secondary">
                              {item.width} × {item.height}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {videoItems.length > 0 ? (
                  <div className="space-y-3">
                    <p className="font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                      Attached Videos ({videoItems.length})
                    </p>
                    <div className="grid gap-5 sm:grid-cols-2">
                      {videoItems.map((video) => {
                        const isPortrait = video.height > video.width;
                        return (
                          <div
                            key={video.id}
                            className="space-y-2 border border-border bg-bg-primary p-3"
                          >
                            <div
                              className={
                                isPortrait ? "mx-auto w-full max-w-[240px]" : "w-full"
                              }
                            >
                              <SmartVideoPlayer
                                url={video.url}
                                source={video.video_source}
                                posterUrl={video.poster_url}
                                title={video.title || title}
                                width={video.width}
                                height={video.height}
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="min-w-0">
                                <p className="font-label text-[10px] uppercase tracking-[0.16em] text-accent">
                                  {isPortrait ? "9:16 Vertical" : "16:9 Landscape"}
                                </p>
                                <p className="truncate text-xs text-text-primary">
                                  {video.title || video.url}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    title: "Delete Video",
                                    label: video.title || video.url,
                                    description:
                                      "This video will be permanently removed from this folder.",
                                    onConfirm: () => handleRemoveMedia(video.id),
                                  })
                                }
                                title="Delete video"
                                className="shrink-0 border border-border p-1.5 text-text-secondary hover:border-red-900 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </section>

          <section className="space-y-4 border border-border bg-bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-text-primary">
                Credits &amp; Production Notes
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setCredits((prev) => [...prev, { role: "", name: "" }])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Credit
              </Button>
            </div>

            {credits.map((credit, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  placeholder="Role (e.g. Cinematographer)"
                  value={credit.role}
                  onChange={(e) =>
                    setCredits((prev) =>
                      prev.map((c, i) =>
                        i === index ? { ...c, role: e.target.value } : c
                      )
                    )
                  }
                  className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary sm:col-span-5"
                />
                <input
                  type="text"
                  placeholder="Name"
                  value={credit.name}
                  onChange={(e) =>
                    setCredits((prev) =>
                      prev.map((c, i) =>
                        i === index ? { ...c, name: e.target.value } : c
                      )
                    )
                  }
                  className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      title: "Delete Credit Entry",
                      label:
                        [credit.role, credit.name].filter(Boolean).join(" — ") ||
                        "this credit entry",
                      description:
                        "This credit row will be removed from the project.",
                      onConfirm: () => {
                        setCredits((prev) => prev.filter((_, i) => i !== index));
                      },
                    })
                  }
                  className="flex items-center justify-center border border-border text-text-secondary hover:text-red-300 sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            <div>
              <label className="mb-1.5 block font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
                Behind The Scenes Notes
              </label>
              <textarea
                rows={3}
                value={btsNotes}
                onChange={(e) => setBtsNotes(e.target.value)}
                placeholder="Camera setup, lens notes, shoot approach..."
                className="w-full border border-border bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <section className="space-y-4 border border-border bg-bg-card p-6">
            <h2 className="font-serif text-xl text-text-primary">
              Cover Image
            </h2>
            <div
              className="relative max-h-64 w-full overflow-hidden rounded-lg border border-accent/35 bg-bg-primary"
              style={{
                aspectRatio: `${coverWidth || 1600} / ${coverHeight || 1000}`,
              }}
            >
              <img
                src={resolveMediaUrl(coverImageUrl, 800)}
                alt="Cover preview"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <label className="flex cursor-pointer items-center justify-center gap-2 border border-accent/60 bg-accent/10 px-4 py-2.5 font-label text-xs uppercase tracking-[0.16em] text-accent transition-colors hover:bg-accent hover:text-bg-primary">
              <Upload className="h-4 w-4" />
              {uploadingCover ? "Uploading Cover..." : "Upload New Cover Image"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploadingCover}
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="Or paste image URL"
              className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
            />
          </section>

          <section className="space-y-4 border border-border bg-bg-card p-6">
            <h2 className="font-serif text-xl text-text-primary">Related Projects</h2>
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {allProjects
                .filter((p) => p.id !== project?.id)
                .map((other) => (
                  <label
                    key={other.id}
                    className="flex items-center gap-2.5 text-xs text-text-secondary"
                  >
                    <input
                      type="checkbox"
                      checked={relatedIds.includes(other.id)}
                      onChange={() => toggleRelated(other.id)}
                      className="accent-[#B69A75]"
                    />
                    <span className="truncate">{other.title}</span>
                  </label>
                ))}
            </div>
          </section>

          <section className="space-y-4 border border-border bg-bg-card p-6">
            <h2 className="font-serif text-xl text-text-primary">SEO Overrides</h2>
            <input
              type="text"
              placeholder="SEO Title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
            />
            <textarea
              rows={3}
              placeholder="SEO Description"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
            />
          </section>
        </div>
      </div>

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </form>
  );
}
