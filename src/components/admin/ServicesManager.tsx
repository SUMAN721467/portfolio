import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { Service } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/utils";
import { adminFetch } from "@/lib/api/adminFetch";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

export function ServicesManager({
  initialServices,
}: {
  initialServices: Service[];
}) {
  const [services, setServices] = useState<Service[]>(initialServices);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("/placeholders/frame-wide.svg");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [displayOrder, setDisplayOrder] = useState(initialServices.length + 1);
  const [message, setMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await adminFetch("/api/admin/services", {
      method: "POST",
      body: JSON.stringify({
        title,
        slug: slug || slugify(title),
        short_description: description.slice(0, 200),
        description,
        cover_image_url: coverImageUrl,
        deliverables: deliverablesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        related_project_ids: [],
        display_order: Number(displayOrder),
        is_active: true,
      }),
    });
    const data = (await res.json()) as { service?: Service; error?: string };
    if (res.ok && data.service) {
      setServices((prev) => [...prev, data.service!]);
      setTitle("");
      setSlug("");
      setDescription("");
      setDeliverablesText("");
      setMessage("Service created.");
    } else {
      setMessage(data.error ?? "Unable to create service.");
    }
  }

  async function handleSave(service: Service) {
    const res = await adminFetch("/api/admin/services", {
      method: "PATCH",
      body: JSON.stringify(service),
    });
    if (res.ok) setMessage(`Saved "${service.title}".`);
  }

  async function executeDelete(id: string) {
    setMessage(null);
    const res = await adminFetch(`/api/admin/services?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      setMessage("Service deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete service.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-label">Offerings</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Services
        </h1>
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
        <h2 className="font-serif text-2xl text-text-primary">Add New Service</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Service Title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSlug(slugify(e.target.value));
            }}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            required
            placeholder="slug"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <input
          type="text"
          placeholder="Cover Image URL"
          value={coverImageUrl}
          onChange={(e) => setCoverImageUrl(e.target.value)}
          className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
        />
        <textarea
          rows={3}
          placeholder="Service description..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
        />
        <textarea
          rows={3}
          placeholder="Deliverables (one per line)"
          value={deliverablesText}
          onChange={(e) => setDeliverablesText(e.target.value)}
          className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
        />
        <Button type="submit" variant="primary">
          <Plus className="h-4 w-4" />
          Create Service
        </Button>
      </form>

      <div className="space-y-4">
        {services.map((svc) => (
          <div key={svc.id} className="space-y-4 border border-border bg-bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={svc.title}
                onChange={(e) =>
                  setServices((prev) =>
                    prev.map((x) =>
                      x.id === svc.id ? { ...x, title: e.target.value } : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
              />
              <input
                type="text"
                value={svc.cover_image_url}
                onChange={(e) =>
                  setServices((prev) =>
                    prev.map((x) =>
                      x.id === svc.id
                        ? { ...x, cover_image_url: e.target.value }
                        : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-xs text-text-secondary"
              />
              <input
                type="number"
                value={svc.display_order}
                onChange={(e) =>
                  setServices((prev) =>
                    prev.map((x) =>
                      x.id === svc.id
                        ? { ...x, display_order: Number(e.target.value) }
                        : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
              />
            </div>
            <textarea
              rows={2}
              value={svc.description}
              onChange={(e) =>
                setServices((prev) =>
                  prev.map((x) =>
                    x.id === svc.id ? { ...x, description: e.target.value } : x
                  )
                )
              }
              className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            />
            <textarea
              rows={3}
              value={svc.deliverables.join("\n")}
              onChange={(e) =>
                setServices((prev) =>
                  prev.map((x) =>
                    x.id === svc.id
                      ? {
                          ...x,
                          deliverables: e.target.value
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean),
                        }
                      : x
                  )
                )
              }
              className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-text-primary">
                <input
                  type="checkbox"
                  checked={svc.is_active}
                  onChange={(e) =>
                    setServices((prev) =>
                      prev.map((x) =>
                        x.id === svc.id ? { ...x, is_active: e.target.checked } : x
                      )
                    )
                  }
                  className="accent-[#B69A75]"
                />
                Active on Public Site
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleSave(svc)}
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </Button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      title: "Delete Service",
                      label: svc.title || "this service",
                      description:
                        "This service offering will be permanently removed from Supabase.",
                      onConfirm: () => executeDelete(svc.id),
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
