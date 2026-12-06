import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { Project, Testimonial } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { adminFetch } from "@/lib/api/adminFetch";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

export function TestimonialsManager({
  initialTestimonials,
  projects,
}: {
  initialTestimonials: Testimonial[];
  projects: Project[];
}) {
  const [items, setItems] = useState<Testimonial[]>(initialTestimonials);
  const [clientName, setClientName] = useState("");
  const [designation, setDesignation] = useState("");
  const [organization, setOrganization] = useState("");
  const [review, setReview] = useState("");
  const [photographUrl, setPhotographUrl] = useState("");
  const [projectId, setProjectId] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await adminFetch("/api/admin/testimonials", {
      method: "POST",
      body: JSON.stringify({
        client_name: clientName,
        designation,
        organization,
        review,
        photograph_url: photographUrl || null,
        project_id: projectId || null,
        is_visible: isVisible,
      }),
    });
    const data = (await res.json()) as {
      testimonial?: Testimonial;
      error?: string;
    };
    if (res.ok && data.testimonial) {
      setItems((prev) => [data.testimonial!, ...prev]);
      setClientName("");
      setDesignation("");
      setOrganization("");
      setReview("");
      setPhotographUrl("");
      setProjectId("");
      setIsVisible(false);
      setMessage("Genuine testimonial saved.");
    } else {
      setMessage(data.error ?? "Unable to save testimonial.");
    }
  }

  async function handleSave(item: Testimonial) {
    const res = await adminFetch("/api/admin/testimonials", {
      method: "PATCH",
      body: JSON.stringify(item),
    });
    if (res.ok) setMessage(`Updated testimonial from ${item.client_name}.`);
  }

  async function executeDelete(id: string) {
    setMessage(null);
    const res = await adminFetch(`/api/admin/testimonials?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((t) => t.id !== id));
      setMessage("Testimonial deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete testimonial.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-label">Client Reviews</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Testimonials
        </h1>
        <p className="mt-2 text-xs text-text-secondary">
          Only publish genuine client reviews. Empty by default so nothing is fabricated.
        </p>
      </div>

      {message ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {message}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="space-y-4 border border-border bg-bg-card p-6"
      >
        <h2 className="font-serif text-2xl text-text-primary">
          Add Genuine Review
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Client Name *"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            placeholder="Designation"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            placeholder="Organization"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <textarea
          required
          rows={3}
          placeholder="Client review..."
          value={review}
          onChange={(e) => setReview(e.target.value)}
          className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <input
            type="url"
            placeholder="Client Photograph URL (optional)"
            value={photographUrl}
            onChange={(e) => setPhotographUrl(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          >
            <option value="">Linked Project (optional)</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="accent-[#B69A75]"
            />
            Visible on Public Site
          </label>
        </div>
        <Button type="submit" variant="primary">
          <Plus className="h-4 w-4" />
          Add Testimonial
        </Button>
      </form>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="space-y-3 border border-border bg-bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={item.client_name}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id ? { ...x, client_name: e.target.value } : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
              />
              <input
                type="text"
                value={item.designation}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id ? { ...x, designation: e.target.value } : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
              />
              <input
                type="text"
                value={item.organization}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id
                        ? { ...x, organization: e.target.value }
                        : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
              />
            </div>
            <textarea
              rows={2}
              value={item.review}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x) =>
                    x.id === item.id ? { ...x, review: e.target.value } : x
                  )
                )
              }
              className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-text-primary">
                <input
                  type="checkbox"
                  checked={item.is_visible}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((x) =>
                        x.id === item.id
                          ? { ...x, is_visible: e.target.checked }
                          : x
                      )
                    )
                  }
                  className="accent-[#B69A75]"
                />
                Visible publicly
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSave(item)}
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </Button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      title: "Delete Testimonial",
                      label: item.client_name || "this testimonial",
                      description:
                        "This client review will be permanently removed from Supabase.",
                      onConfirm: () => executeDelete(item.id),
                    })
                  }
                  className="border border-border p-2 text-text-secondary hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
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
