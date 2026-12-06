import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderOpen,
  Search,
  Eye,
  Trash2,
  Star,
  Edit3,
  Globe,
  FileText,
} from "lucide-react";
import type { Category, Project } from "@/types/database";
import { adminFetch } from "@/lib/api/adminFetch";
import { resolveMediaUrl } from "@/lib/heroAsset";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

interface ProjectsManagerProps {
  initialProjects: Project[];
  categories: Category[];
}

export function ProjectsManager({
  initialProjects,
  categories,
}: ProjectsManagerProps) {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.client_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter, categoryFilter]);

  async function toggleStatus(project: Project) {
    const nextStatus = project.status === "published" ? "draft" : "published";
    setBusyId(project.id);
    setFeedback(null);
    try {
      const res = await adminFetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setProjects((prev) =>
          prev.map((p) => (p.id === project.id ? { ...p, status: nextStatus } : p))
        );
      } else {
        const data = (await res.json()) as { error?: string };
        setFeedback(data.error ?? "Failed to update status.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(project: Project) {
    const nextFeatured = !project.is_featured;
    setBusyId(project.id);
    setFeedback(null);
    try {
      const res = await adminFetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_featured: nextFeatured }),
      });
      if (res.ok) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === project.id ? { ...p, is_featured: nextFeatured } : p
          )
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function executeDelete(project: Project) {
    setBusyId(project.id);
    setFeedback(null);
    try {
      const res = await adminFetch(`/api/admin/projects/${project.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== project.id));
        setFeedback(`Deleted "${project.title}".`);
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Unable to delete project.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="editorial-label">Portfolio CMS</p>
          <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
            Projects
          </h1>
          <p className="mt-1.5 text-xs text-text-secondary">
            Open any folder created in Work to edit its title, description, 9:16 / 16:9 YouTube videos, and free-grid photo uploads.
          </p>
        </div>
        <Link
          to="/admin/work"
          className="inline-flex items-center gap-2 border border-border px-4 py-2.5 font-label text-xs uppercase tracking-[0.18em] text-accent hover:border-accent"
        >
          <FolderOpen className="h-4 w-4" />
          Go to Work Folders
        </Link>
      </div>

      <div className="grid gap-3 border border-border bg-bg-card p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, slug, client..."
            className="w-full border border-border bg-bg-primary py-2.5 pl-9 pr-3 text-sm text-text-primary focus:border-accent focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "published" | "draft")
          }
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {feedback ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {feedback}
        </div>
      ) : null}

      <div className="overflow-x-auto border border-border bg-bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-bg-secondary font-label text-[11px] uppercase tracking-[0.18em] text-text-secondary">
            <tr>
              <th className="px-4 py-3.5">Project</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Featured</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-text-secondary">
                  No folders found. Create a folder inside{" "}
                  <Link to="/admin/work" className="text-accent underline">
                    Work
                  </Link>{" "}
                  first, then open it here to add photos and videos.
                </td>
              </tr>
            ) : (
              filtered.map((project) => (
                <tr key={project.id} className="hover:bg-bg-elevated/40">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden border border-border bg-bg-primary">
                        <img
                          src={resolveMediaUrl(project.cover_image_url, 400)}
                          alt={project.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/admin/projects/${project.id}`}
                          className="block truncate font-medium text-text-primary hover:text-accent"
                        >
                          {project.title}
                        </Link>
                        <span className="text-xs text-text-secondary">
                          /{project.slug}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-xs text-text-secondary">
                    {project.category?.name ?? "—"}
                  </td>
                  <td className="px-4 py-4 text-xs text-text-secondary">
                    {project.project_date}
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      disabled={busyId === project.id}
                      onClick={() => toggleStatus(project)}
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.18em] ${
                        project.status === "published"
                          ? "border-accent/60 bg-accent/15 text-accent"
                          : "border-border bg-bg-primary text-text-secondary"
                      }`}
                    >
                      {project.status === "published" ? (
                        <Globe className="h-3 w-3" />
                      ) : (
                        <FileText className="h-3 w-3" />
                      )}
                      {project.status}
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      disabled={busyId === project.id}
                      onClick={() => toggleFeatured(project)}
                      aria-label={
                        project.is_featured ? "Unmark featured" : "Mark featured"
                      }
                      className={`border p-1.5 transition-colors ${
                        project.is_featured
                          ? "border-accent text-accent"
                          : "border-border text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          project.is_featured ? "fill-current" : ""
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/admin/projects/${project.id}/preview`}
                        title="Preview project (works for drafts)"
                        className="border border-border p-1.5 text-text-secondary hover:border-accent hover:text-accent"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        to={`/admin/projects/${project.id}`}
                        title="Open folder"
                        className="border border-border p-1.5 text-text-secondary hover:border-accent hover:text-accent"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        title="Delete project"
                        disabled={busyId === project.id}
                        onClick={() =>
                          setDeleteTarget({
                            title: "Delete Project",
                            label: project.title,
                            description:
                              "This project and its linked gallery will be permanently deleted.",
                            onConfirm: () => executeDelete(project),
                          })
                        }
                        className="border border-border p-1.5 text-text-secondary hover:border-red-900 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
