import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Upload, Inbox, Settings, ArrowRight } from "lucide-react";
import { adminFetch } from "@/lib/api/adminFetch";
import type { Enquiry, Project } from "@/types/database";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

interface OverviewResponse {
  stats: {
    totalProjects: number;
    publishedProjects: number;
    draftProjects: number;
    newEnquiries: number;
  };
  recentProjects: Project[];
  recentEnquiries: Enquiry[];
}

export function AdminOverviewPage() {
  useDocumentTitle("Admin Overview | Suman Samanta");
  const [data, setData] = useState<OverviewResponse | null>(null);

  useEffect(() => {
    void adminFetch("/api/admin/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: OverviewResponse | null) => {
        if (json) setData(json);
      });
  }, []);

  const stats = data?.stats ?? {
    totalProjects: 0,
    publishedProjects: 0,
    draftProjects: 0,
    newEnquiries: 0,
  };
  const recentProjects = data?.recentProjects ?? [];
  const recentEnquiries = data?.recentEnquiries ?? [];

  return (
    <div className="space-y-10">
      <div>
        <p className="editorial-label">Overview</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Portfolio Control Center
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-border bg-bg-card p-6">
          <p className="font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary">
            Total Projects
          </p>
          <p className="mt-3 font-serif text-4xl text-text-primary">
            {stats.totalProjects}
          </p>
        </div>
        <div className="border border-border bg-bg-card p-6">
          <p className="font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary">
            Published Projects
          </p>
          <p className="mt-3 font-serif text-4xl text-accent">
            {stats.publishedProjects}
          </p>
        </div>
        <div className="border border-border bg-bg-card p-6">
          <p className="font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary">
            Draft Projects
          </p>
          <p className="mt-3 font-serif text-4xl text-text-primary">
            {stats.draftProjects}
          </p>
        </div>
        <div className="border border-border bg-bg-card p-6">
          <p className="font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary">
            New Enquiries
          </p>
          <p className="mt-3 font-serif text-4xl text-accent">
            {stats.newEnquiries}
          </p>
        </div>
      </div>

      <div className="border border-border bg-bg-secondary p-6">
        <p className="editorial-label">Quick Actions</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/admin/work"
            className="inline-flex items-center gap-2 border border-accent bg-accent px-4 py-2.5 font-label text-xs uppercase tracking-[0.18em] text-bg-primary transition-colors hover:bg-[#c5ab87]"
          >
            <Plus className="h-4 w-4" />
            Create Work Folder
          </Link>
          <Link
            to="/admin/projects"
            className="inline-flex items-center gap-2 border border-border bg-bg-card px-4 py-2.5 font-label text-xs uppercase tracking-[0.18em] text-text-primary transition-colors hover:border-accent hover:text-accent"
          >
            <Upload className="h-4 w-4" />
            Open Projects
          </Link>
          <Link
            to="/admin/enquiries"
            className="inline-flex items-center gap-2 border border-border bg-bg-card px-4 py-2.5 font-label text-xs uppercase tracking-[0.18em] text-text-primary transition-colors hover:border-accent hover:text-accent"
          >
            <Inbox className="h-4 w-4" />
            View Enquiries
          </Link>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-2 border border-border bg-bg-card px-4 py-2.5 font-label text-xs uppercase tracking-[0.18em] text-text-primary transition-colors hover:border-accent hover:text-accent"
          >
            <Settings className="h-4 w-4" />
            Edit Homepage
          </Link>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="border border-border bg-bg-card p-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h2 className="font-serif text-2xl text-text-primary">Recent Projects</h2>
            <Link
              to="/admin/projects"
              className="inline-flex items-center gap-1 font-label text-[11px] uppercase tracking-[0.18em] text-accent"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <p className="mt-5 text-sm text-text-secondary">
              No projects in database yet. Run the SQL migration or create your first project.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recentProjects.map((project) => (
                <li key={project.id} className="flex items-center justify-between py-3.5">
                  <div>
                    <Link
                      to={`/admin/projects/${project.id}`}
                      className="text-sm font-medium text-text-primary hover:text-accent"
                    >
                      {project.title}
                    </Link>
                    <p className="text-xs text-text-secondary">
                      {project.category?.name ?? "Uncategorized"} · {project.project_date}
                    </p>
                  </div>
                  <span className="border border-border px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    {project.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-border bg-bg-card p-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h2 className="font-serif text-2xl text-text-primary">Recent Enquiries</h2>
            <Link
              to="/admin/enquiries"
              className="inline-flex items-center gap-1 font-label text-[11px] uppercase tracking-[0.18em] text-accent"
            >
              Open CRM <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <p className="mt-5 text-sm text-text-secondary">
              No client enquiries received yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recentEnquiries.map((enquiry) => (
                <li key={enquiry.id} className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {enquiry.full_name}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {enquiry.project_type} · {enquiry.project_location}
                    </p>
                  </div>
                  <span className="border border-accent/50 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.18em] text-accent">
                    {enquiry.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
