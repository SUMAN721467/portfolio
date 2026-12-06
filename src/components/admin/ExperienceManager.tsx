import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { Experience } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { adminFetch } from "@/lib/api/adminFetch";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

export function ExperienceManager({
  initialExperience,
}: {
  initialExperience: Experience[];
}) {
  const [items, setItems] = useState<Experience[]>(initialExperience);
  const [organization, setOrganization] = useState("");
  const [designation, setDesignation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [isCurrent, setIsCurrent] = useState(false);
  const [displayOrder, setDisplayOrder] = useState(initialExperience.length + 1);
  const [message, setMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await adminFetch("/api/admin/experience", {
      method: "POST",
      body: JSON.stringify({
        organization,
        designation,
        start_date: startDate,
        end_date: isCurrent ? null : endDate || null,
        is_current: isCurrent,
        location,
        description,
        display_order: Number(displayOrder),
        is_visible: true,
      }),
    });
    const data = (await res.json()) as {
      experience?: Experience;
      error?: string;
    };
    if (res.ok && data.experience) {
      setItems((prev) => [...prev, data.experience!]);
      setOrganization("");
      setDesignation("");
      setStartDate("");
      setEndDate("");
      setLocation("");
      setDescription("");
      setIsCurrent(false);
      setMessage("Experience entry added.");
    } else {
      setMessage(data.error ?? "Unable to add experience.");
    }
  }

  async function handleSave(item: Experience) {
    const res = await adminFetch("/api/admin/experience", {
      method: "PATCH",
      body: JSON.stringify(item),
    });
    if (res.ok) setMessage(`Saved "${item.organization}".`);
  }

  async function executeDelete(id: string) {
    setMessage(null);
    const res = await adminFetch(`/api/admin/experience?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      setMessage("Experience entry deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete experience entry.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-label">Career Timeline</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Experience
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
        <h2 className="font-serif text-2xl text-text-primary">Add Experience</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Organization *"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            required
            placeholder="Designation *"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            required
            placeholder="Start Date (e.g. October 2026)"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
          <input
            type="text"
            disabled={isCurrent}
            placeholder="End Date (optional)"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary disabled:opacity-40"
          />
          <input
            type="number"
            placeholder="Order"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
            className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <textarea
          rows={3}
          placeholder="Role description..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={isCurrent}
              onChange={(e) => setIsCurrent(e.target.checked)}
              className="accent-[#B69A75]"
            />
            Current / Ongoing
          </label>
          <Button type="submit" variant="primary">
            <Plus className="h-4 w-4" />
            Add Entry
          </Button>
        </div>
      </form>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="space-y-4 border border-border bg-bg-card p-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                value={item.organization}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id ? { ...x, organization: e.target.value } : x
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
                value={item.start_date}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id ? { ...x, start_date: e.target.value } : x
                    )
                  )
                }
                className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
              />
              <input
                type="number"
                value={item.display_order}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id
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
              value={item.description}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((x) =>
                    x.id === item.id ? { ...x, description: e.target.value } : x
                  )
                )
              }
              className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-5">
                <label className="flex items-center gap-2 text-xs text-text-primary">
                  <input
                    type="checkbox"
                    checked={item.is_current}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, is_current: e.target.checked }
                            : x
                        )
                      )
                    }
                    className="accent-[#B69A75]"
                  />
                  Current
                </label>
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
                  Visible
                </label>
              </div>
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
                      title: "Delete Experience",
                      label: `${item.designation || "Role"} at ${item.organization || "Organization"}`,
                      description:
                        "This timeline entry will be permanently removed from Supabase.",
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
