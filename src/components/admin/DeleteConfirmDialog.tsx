import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";

export interface PendingDeleteTarget {
  title?: string;
  label: string;
  description?: string;
  onConfirm: () => Promise<void> | void;
}

interface DeleteConfirmDialogProps {
  target: PendingDeleteTarget | null;
  onClose: () => void;
}

export function DeleteConfirmDialog({
  target,
  onClose,
}: DeleteConfirmDialogProps) {
  const [confirmInput, setConfirmInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setConfirmInput("");
    setError(null);
    setSubmitting(false);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [target, submitting, onClose]);

  if (!target || typeof document === "undefined") {
    return null;
  }

  const isConfirmedText = confirmInput.trim().toLowerCase() === "delete";

  async function handleConfirmSubmit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!target || !isConfirmedText || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await target.onConfirm();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to complete deletion."
      );
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="double-confirm-delete-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <form
        onSubmit={handleConfirmSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md border border-red-900/60 bg-bg-card p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-red-900/60 bg-red-950/40 text-red-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="font-label text-[10px] uppercase tracking-[0.2em] text-red-300">
                Double Confirmation
              </p>
              <h2
                id="double-confirm-delete-title"
                className="mt-1 font-serif text-xl text-text-primary"
              >
                {target.title || "Confirm Permanent Delete"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="border border-border p-1.5 text-text-secondary transition-colors hover:border-accent hover:text-text-primary disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 border-t border-border pt-4">
          <p className="text-sm leading-relaxed text-text-secondary">
            You are about to delete{" "}
            <span className="font-medium text-text-primary">
              &ldquo;{target.label}&rdquo;
            </span>
            . {target.description || "This action cannot be undone."}
          </p>

          <div>
            <label
              htmlFor="delete-confirm-word"
              className="mb-2 block font-label text-[11px] uppercase tracking-[0.16em] text-text-primary"
            >
              Type <span className="text-red-300">delete</span> to continue
            </label>
            <input
              id="delete-confirm-word"
              type="text"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              value={confirmInput}
              disabled={submitting}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder="delete"
              className="w-full border border-border bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/50 focus:border-red-400 focus:outline-none"
            />
          </div>

          {error ? (
            <div className="border border-red-900 bg-red-950/40 p-3 text-xs text-red-300">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="border border-border px-4 py-2.5 font-label text-[11px] uppercase tracking-[0.16em] text-text-secondary transition-colors hover:border-text-secondary hover:text-text-primary disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmedText || submitting}
              className="border border-red-800 bg-red-900/80 px-4 py-2.5 font-label text-[11px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:border-border disabled:bg-bg-elevated disabled:text-text-secondary/50"
            >
              {submitting ? "Deleting..." : "Yes, I want to delete"}
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body
  );
}
