import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Eye } from "lucide-react";
import { adminFetch } from "@/lib/api/adminFetch";
import { ProjectsManager } from "@/components/admin/ProjectsManager";
import { ProjectEditor } from "@/components/admin/ProjectEditor";
import { SmartVideoPlayer } from "@/components/portfolio/SmartVideoPlayer";
import { resolveMediaUrl } from "@/lib/heroAsset";
import type { Category, Project, ProjectMedia } from "@/types/database";

export function AdminProjectsPage() {
  const [data, setData] = useState<{ projects: Project[]; categories: Category[] } | null>(
    null
  );

  useEffect(() => {
    void adminFetch("/api/admin/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { projects: Project[]; categories: Category[] } | null) => {
        if (json) setData(json);
      });
  }, []);

  if (!data) {
    return <p className="text-sm text-text-secondary">Loading projects...</p>;
  }

  return (
    <ProjectsManager
      initialProjects={data.projects}
      categories={data.categories}
    />
  );
}

export function AdminNewProjectPage() {
  const [data, setData] = useState<{
    projects: Project[];
    categories: Category[];
    media: ProjectMedia[];
  } | null>(null);

  useEffect(() => {
    void Promise.all([
      adminFetch("/api/admin/projects").then((r) => (r.ok ? r.json() : null)),
      adminFetch("/api/admin/media").then((r) => (r.ok ? r.json() : null)),
    ]).then(([pData, mData]) => {
      setData({
        projects: (pData as { projects?: Project[] } | null)?.projects ?? [],
        categories: (pData as { categories?: Category[] } | null)?.categories ?? [],
        media: (mData as { media?: ProjectMedia[] } | null)?.media ?? [],
      });
    });
  }, []);

  if (!data) {
    return <p className="text-sm text-text-secondary">Loading project editor...</p>;
  }

  return (
    <ProjectEditor
      categories={data.categories}
      allProjects={data.projects}
      libraryMedia={data.media}
    />
  );
}

export function AdminEditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const [payload, setPayload] = useState<{
    project: Project;
    media: ProjectMedia[];
    categories: Category[];
    allProjects: Project[];
    libraryMedia: ProjectMedia[];
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    void adminFetch(`/api/admin/projects/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setPayload(json);
      });
  }, [id]);

  if (!payload) {
    return <p className="text-sm text-text-secondary">Loading project...</p>;
  }

  return (
    <ProjectEditor
      project={payload.project}
      initialMedia={payload.media}
      categories={payload.categories}
      allProjects={payload.allProjects}
      libraryMedia={payload.libraryMedia}
    />
  );
}

export function AdminProjectPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [payload, setPayload] = useState<{
    project: Project;
    media: ProjectMedia[];
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    void adminFetch(`/api/admin/projects/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setPayload(json);
      });
  }, [id]);

  if (!payload) {
    return <p className="text-sm text-text-secondary">Loading preview...</p>;
  }

  const { project, media } = payload;
  const videos = media.filter((m) => m.media_type === "video");
  const gallery = media.filter((m) => m.media_type === "image");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-accent/50 bg-accent/10 p-4">
        <div className="flex items-center gap-3">
          <Eye className="h-4 w-4 text-accent" />
          <span className="font-label text-xs uppercase tracking-[0.18em] text-text-primary">
            Admin Preview Mode · Status: {project.status}
          </span>
        </div>
        <Link
          to={`/admin/projects/${project.id}`}
          className="inline-flex items-center gap-2 border border-border bg-bg-primary px-4 py-2 font-label text-xs uppercase tracking-[0.18em] text-text-primary hover:border-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Editor
        </Link>
      </div>

      <div className="relative h-[48vh] min-h-[300px] w-full overflow-hidden border border-border bg-bg-secondary">
        <img
          src={resolveMediaUrl(project.cover_image_url, 1600)}
          alt={project.title}
          className="h-full w-full object-cover object-top"
        />
      </div>

      <div className="space-y-4 border-b border-border pb-8">
        <p className="editorial-label">
          {project.category?.name ?? "Portfolio"}
        </p>
        <h1 className="font-serif text-4xl text-text-primary sm:text-5xl">
          {project.title}
        </h1>
        {project.full_description ? (
          <p className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-text-secondary">
            {project.full_description}
          </p>
        ) : null}
      </div>

      {videos.length > 0 ? (
        <div className="space-y-6">
          <h2 className="font-serif text-2xl text-text-primary">Videos</h2>
          {videos.map((v) => (
            <SmartVideoPlayer
              key={v.id}
              url={v.url}
              source={v.video_source}
              posterUrl={v.poster_url || project.cover_image_url}
              title={v.title || project.title}
              width={v.width}
              height={v.height}
            />
          ))}
        </div>
      ) : null}

      {gallery.length > 0 ? (
        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
          {gallery.map((g) => (
            <div
              key={g.id}
              className="mb-6 break-inside-avoid border border-border bg-bg-card"
            >
              <div
                className="relative w-full"
                style={{ aspectRatio: `${g.width} / ${g.height}` }}
              >
                <img
                  src={resolveMediaUrl(g.url, 1200)}
                  alt={g.alt_text || project.title}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
