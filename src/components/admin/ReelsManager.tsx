import { useState, type FormEvent } from "react";
import { Plus, Save, Trash2, Film } from "lucide-react";
import type { ShowReel } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { adminFetch } from "@/lib/api/adminFetch";
import { extractYouTubeId } from "@/lib/utils";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

interface ReelsManagerProps {
  initialReels: ShowReel[];
  tableMissing?: boolean;
}

export function ReelsManager({
  initialReels,
  tableMissing = false,
}: ReelsManagerProps) {
  const [reels, setReels] = useState<ShowReel[]>(initialReels);
  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState(initialReels.length + 1);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!extractYouTubeId(youtubeUrl)) {
      setError(
        "Please enter a valid YouTube video or YouTube Shorts link (e.g. https://youtube.com/shorts/... or https://youtu.be/...)."
      );
      return;
    }

    const res = await adminFetch("/api/admin/reels", {
      method: "POST",
      body: JSON.stringify({
        title: title.trim(),
        youtube_url: youtubeUrl.trim(),
        poster_url: posterUrl.trim() || null,
        display_order: Number(displayOrder) || 0,
        is_visible: true,
      }),
    });

    const data = (await res.json()) as { reel?: ShowReel; error?: string };
    if (res.ok && data.reel) {
      setReels((prev) =>
        [...prev.filter((r) => !r.id.startsWith("60000000-")), data.reel!].sort(
          (a, b) => a.display_order - b.display_order
        )
      );
      setTitle("");
      setYoutubeUrl("");
      setPosterUrl("");
      setDisplayOrder((n) => n + 1);
      setMessage("Show reel added to homepage marquee.");
    } else {
      setError(data.error ?? "Unable to save show reel.");
    }
  }

  async function handleSave(reel: ShowReel) {
    setMessage(null);
    setError(null);
    const res = await adminFetch("/api/admin/reels", {
      method: "PATCH",
      body: JSON.stringify(reel),
    });
    const data = (await res.json()) as { reel?: ShowReel; error?: string };
    if (res.ok && data.reel) {
      setReels((prev) =>
        prev
          .map((r) => (r.id === reel.id ? data.reel! : r))
          .sort((a, b) => a.display_order - b.display_order)
      );
      setMessage(`Updated "${reel.title}".`);
    } else {
      setError(data.error ?? "Unable to update show reel.");
    }
  }

  async function executeDelete(id: string) {
    setMessage(null);
    setError(null);
    const res = await adminFetch(`/api/admin/reels?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setReels((prev) => prev.filter((r) => r.id !== id));
      setMessage("Show reel deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete show reel.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-label">Homepage 9:16 Marquee</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Show Reels
        </h1>
        <p className="mt-2 text-xs text-text-secondary">
          Add YouTube or YouTube Shorts links to showcase 9:16 reels in the continuous horizontal marquee before Services. Videos play muted by default with an unmute button.
        </p>
      </div>

      {tableMissing ? (
        <div className="border border-accent/60 bg-accent/10 p-4 text-xs text-text-primary">
          Run <code className="text-accent">supabase/migrations/0002_show_reels.sql</code> in your Supabase SQL Editor to persist Show Reels in the database.
        </div>
      ) : null}

      {error ? (
        <div className="border border-red-900 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {message}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="space-y-4 border border-border bg-bg-card p-6"
      >
        <div className="flex items-center gap-2.5">
          <Film className="h-4 w-4 text-accent" />
          <h2 className="font-serif text-2xl text-text-primary">
            Add YouTube Show Reel
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-12">
          <input
            type="text"
            required
            placeholder="Reel Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-4"
          />
          <input
            type="url"
            required
            placeholder="YouTube / Shorts URL *"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-5"
          />
          <input
            type="number"
            placeholder="Order"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
            className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-1"
          />
          <Button type="submit" variant="primary" className="sm:col-span-2">
            <Plus className="h-4 w-4" />
            Add Reel
          </Button>
        </div>
        <input
          type="url"
          placeholder="Custom Poster Thumbnail URL (optional — auto-uses YouTube thumbnail if empty)"
          value={posterUrl}
          onChange={(e) => setPosterUrl(e.target.value)}
          className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
        />
      </form>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {reels.map((reel) => {
          const ytId = extractYouTubeId(reel.youtube_url);
          const thumb =
            reel.poster_url ||
            (ytId
              ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
              : "/placeholders/frame-tall.svg");

          return (
            <div
              key={reel.id}
              className="flex flex-col justify-between border border-border bg-bg-card p-4 space-y-4"
            >
              <div className="flex gap-4">
                <div className="w-20 shrink-0 overflow-hidden rounded-lg border border-accent/35 bg-bg-primary aspect-[9/16]">
                  <img
                    src={thumb}
                    alt={reel.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <input
                    type="text"
                    value={reel.title}
                    onChange={(e) =>
                      setReels((prev) =>
                        prev.map((r) =>
                          r.id === reel.id ? { ...r, title: e.target.value } : r
                        )
                      )
                    }
                    className="w-full border border-border bg-bg-primary px-2.5 py-1.5 text-sm text-text-primary"
                  />
                  <input
                    type="url"
                    value={reel.youtube_url}
                    placeholder="https://youtube.com/shorts/..."
                    onChange={(e) =>
                      setReels((prev) =>
                        prev.map((r) =>
                          r.id === reel.id
                            ? { ...r, youtube_url: e.target.value }
                            : r
                        )
                      )
                    }
                    className="w-full border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-secondary"
                  />
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      value={reel.display_order}
                      onChange={(e) =>
                        setReels((prev) =>
                          prev.map((r) =>
                            r.id === reel.id
                              ? { ...r, display_order: Number(e.target.value) }
                              : r
                          )
                        )
                      }
                      className="w-16 border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary"
                    />
                    <label className="flex items-center gap-1.5 text-xs text-text-primary">
                      <input
                        type="checkbox"
                        checked={reel.is_visible}
                        onChange={(e) =>
                          setReels((prev) =>
                            prev.map((r) =>
                              r.id === reel.id
                                ? { ...r, is_visible: e.target.checked }
                                : r
                            )
                          )
                        }
                        className="accent-[#B69A75]"
                      />
                      Visible
                    </label>
                  </div>
                </div>
              </div>

              {!reel.id.startsWith("60000000-") ? (
                <div className="flex justify-end gap-2 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSave(reel)}
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        title: "Delete Show Reel",
                        label: reel.title || "this show reel",
                        description:
                          "This 9:16 show reel will be permanently removed from Supabase.",
                        onConfirm: () => executeDelete(reel.id),
                      })
                    }
                    className="border border-border p-2 text-text-secondary hover:text-red-300"
                    title="Delete reel"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <p className="border-t border-border pt-3 text-[11px] text-text-secondary">
                  Placeholder slot — add your first real YouTube reel above to replace it.
                </p>
              )}
            </div>
          );
        })}
      </div>

      <DeleteConfirmDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
