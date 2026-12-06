import { useMemo, useState } from "react";
import { Mail, MessageCircle, Trash2, Save, ExternalLink } from "lucide-react";
import type { Enquiry, EnquiryStatus } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { buildWhatsAppUrl } from "@/lib/utils";
import { adminFetch } from "@/lib/api/adminFetch";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

const STATUSES: EnquiryStatus[] = ["new", "contacted", "converted", "archived"];

export function EnquiriesManager({
  initialEnquiries,
}: {
  initialEnquiries: Enquiry[];
}) {
  const [enquiries, setEnquiries] = useState<Enquiry[]>(initialEnquiries);
  const [statusFilter, setStatusFilter] = useState<"all" | EnquiryStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialEnquiries[0]?.id ?? null
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return enquiries;
    return enquiries.filter((e) => e.status === statusFilter);
  }, [enquiries, statusFilter]);

  const active = enquiries.find((e) => e.id === selectedId) ?? null;

  async function handleSave(enquiry: Enquiry) {
    setSaving(true);
    setNotice(null);
    try {
      const res = await adminFetch("/api/admin/enquiries", {
        method: "PATCH",
        body: JSON.stringify({
          id: enquiry.id,
          status: enquiry.status,
          private_notes: enquiry.private_notes,
        }),
      });
      const data = (await res.json()) as { enquiry?: Enquiry; error?: string };
      if (res.ok && data.enquiry) {
        setEnquiries((prev) =>
          prev.map((item) => (item.id === enquiry.id ? data.enquiry! : item))
        );
        setNotice("Enquiry status & private notes saved.");
      } else {
        setNotice(data.error ?? "Failed to update enquiry.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete(id: string) {
    setNotice(null);
    const res = await adminFetch(`/api/admin/enquiries?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      if (selectedId === id) setSelectedId(null);
      setNotice("Enquiry deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete enquiry.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="editorial-label">Mini CRM</p>
          <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
            Client Enquiries
          </h1>
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | EnquiryStatus)
          }
          className="border border-border bg-bg-card px-4 py-2.5 text-sm text-text-primary"
        >
          <option value="all">All Statuses ({enquiries.length})</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.toUpperCase()} (
              {enquiries.filter((e) => e.status === s).length})
            </option>
          ))}
        </select>
      </div>

      {notice ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="divide-y divide-border border border-border bg-bg-card lg:col-span-5">
          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-text-secondary">
              No enquiries in this status.
            </p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`block w-full p-4 text-left transition-colors ${
                  selectedId === item.id
                    ? "border-l-2 border-l-accent bg-bg-elevated"
                    : "hover:bg-bg-elevated/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-text-primary">{item.full_name}</p>
                  <span className="border border-border px-2 py-0.5 font-label text-[10px] uppercase tracking-[0.18em] text-accent">
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-text-secondary">
                  {item.project_type} · {item.project_location}
                </p>
                <p className="mt-1 text-[11px] text-text-secondary/70">
                  {new Date(item.created_at).toLocaleString("en-IN")}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="border border-border bg-bg-card p-6 lg:col-span-7">
          {!active ? (
            <p className="py-16 text-center text-sm text-text-secondary">
              Select an enquiry to view details, update status, or add private notes.
            </p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="font-serif text-3xl text-text-primary">
                    {active.full_name}
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Submitted {new Date(active.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${active.email}?subject=${encodeURIComponent(
                      `Re: ${active.project_type} Enquiry`
                    )}`}
                    className="inline-flex items-center gap-1.5 border border-border px-3 py-2 font-label text-[11px] uppercase tracking-[0.16em] text-text-primary hover:border-accent hover:text-accent"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Reply Email
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      active.phone,
                      `Hi ${active.full_name}, thank you for your enquiry regarding ${active.project_type}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-accent px-3 py-2 font-label text-[11px] uppercase tracking-[0.16em] text-accent hover:bg-accent hover:text-bg-primary"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        title: "Delete Enquiry",
                        label: active.full_name,
                        description:
                          "This client enquiry and any private notes will be permanently deleted.",
                        onConfirm: () => executeDelete(active.id),
                      })
                    }
                    className="border border-border p-2 text-text-secondary hover:border-red-900 hover:text-red-300"
                    title="Delete enquiry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Email
                  </dt>
                  <dd className="mt-1 text-text-primary">{active.email}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Phone / WhatsApp
                  </dt>
                  <dd className="mt-1 text-text-primary">{active.phone}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Project Type
                  </dt>
                  <dd className="mt-1 text-text-primary">{active.project_type}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Location
                  </dt>
                  <dd className="mt-1 text-text-primary">{active.project_location}</dd>
                </div>
                <div>
                  <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Expected Date
                  </dt>
                  <dd className="mt-1 text-text-primary">
                    {active.expected_date || "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Budget Range
                  </dt>
                  <dd className="mt-1 text-text-primary">
                    {active.budget_range || "Not specified"}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-border pt-4">
                <p className="font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  Project Description
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-primary">
                  {active.description}
                </p>
              </div>

              <div className="space-y-4 border-t border-border pt-4">
                <div>
                  <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Status
                  </label>
                  <select
                    value={active.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as EnquiryStatus;
                      setEnquiries((prev) =>
                        prev.map((x) =>
                          x.id === active.id ? { ...x, status: nextStatus } : x
                        )
                      );
                    }}
                    className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                    Private Notes (Admin Only — Never Public)
                  </label>
                  <textarea
                    rows={4}
                    value={active.private_notes}
                    onChange={(e) => {
                      const notes = e.target.value;
                      setEnquiries((prev) =>
                        prev.map((x) =>
                          x.id === active.id ? { ...x, private_notes: notes } : x
                        )
                      );
                    }}
                    placeholder="Quote sent, shoot dates confirmed, follow-up reminders..."
                    className="w-full border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary"
                  />
                </div>

                <Button
                  type="button"
                  variant="primary"
                  disabled={saving}
                  onClick={() => handleSave(active)}
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Status & Notes"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
