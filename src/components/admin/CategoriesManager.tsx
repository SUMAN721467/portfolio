import { useState, type FormEvent } from "react";
import { Plus, Trash2, Save } from "lucide-react";
import type { Category } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { slugify } from "@/lib/utils";
import { adminFetch } from "@/lib/api/adminFetch";
import {
  DeleteConfirmDialog,
  type PendingDeleteTarget,
} from "@/components/admin/DeleteConfirmDialog";

export function CategoriesManager({
  initialCategories,
  initialError = null,
}: {
  initialCategories: Category[];
  initialError?: string | null;
}) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState(initialCategories.length + 1);
  const [message, setMessage] = useState<string | null>(initialError);
  const [deleteTarget, setDeleteTarget] = useState<PendingDeleteTarget | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await adminFetch("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify({
        name,
        slug: slug || slugify(name),
        description,
        display_order: Number(displayOrder),
        is_active: true,
      }),
    });
    const data = (await res.json()) as { category?: Category; error?: string };
    if (res.ok && data.category) {
      setCategories((prev) =>
        [...prev, data.category!].sort((a, b) => a.display_order - b.display_order)
      );
      setName("");
      setSlug("");
      setDescription("");
      setDisplayOrder((n) => n + 1);
      setMessage("Category created.");
    } else {
      setMessage(data.error ?? "Unable to create category.");
    }
  }

  async function handleSaveRow(cat: Category) {
    setMessage(null);
    const res = await adminFetch("/api/admin/categories", {
      method: "PATCH",
      body: JSON.stringify(cat),
    });
    const data = (await res.json()) as { category?: Category; error?: string };
    if (res.ok && data.category) {
      setCategories((prev) =>
        prev
          .map((c) => (c.id === cat.id ? data.category! : c))
          .sort((a, b) => a.display_order - b.display_order)
      );
      setMessage(`Updated "${cat.name}".`);
    } else {
      setMessage(data.error ?? "Failed to update category.");
    }
  }

  async function executeDelete(id: string) {
    setMessage(null);
    const res = await adminFetch(`/api/admin/categories?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setMessage("Category deleted.");
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Unable to delete category.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-label">Taxonomy</p>
        <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
          Categories
        </h1>
      </div>

      {message ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {message}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="grid gap-4 border border-border bg-bg-card p-6 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          placeholder="Category Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(slugify(e.target.value));
          }}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-3"
        />
        <input
          type="text"
          required
          placeholder="slug"
          value={slug}
          onChange={(e) => setSlug(slugify(e.target.value))}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-3"
        />
        <input
          type="text"
          placeholder="Short description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-3"
        />
        <input
          type="number"
          value={displayOrder}
          onChange={(e) => setDisplayOrder(Number(e.target.value))}
          className="border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary sm:col-span-1"
        />
        <Button type="submit" variant="primary" className="sm:col-span-2">
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </form>

      <div className="space-y-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="grid items-center gap-3 border border-border bg-bg-card p-4 sm:grid-cols-12"
          >
            <input
              type="text"
              value={cat.name}
              onChange={(e) =>
                setCategories((prev) =>
                  prev.map((c) =>
                    c.id === cat.id ? { ...c, name: e.target.value } : c
                  )
                )
              }
              className="border border-border bg-bg-primary px-3 py-2 text-sm text-text-primary sm:col-span-3"
            />
            <input
              type="text"
              value={cat.slug}
              onChange={(e) =>
                setCategories((prev) =>
                  prev.map((c) =>
                    c.id === cat.id ? { ...c, slug: slugify(e.target.value) } : c
                  )
                )
              }
              className="border border-border bg-bg-primary px-3 py-2 text-xs text-text-secondary sm:col-span-3"
            />
            <input
              type="number"
              value={cat.display_order}
              onChange={(e) =>
                setCategories((prev) =>
                  prev.map((c) =>
                    c.id === cat.id
                      ? { ...c, display_order: Number(e.target.value) }
                      : c
                  )
                )
              }
              className="border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary sm:col-span-2"
            />
            <label className="flex items-center gap-2 text-xs text-text-primary sm:col-span-2">
              <input
                type="checkbox"
                checked={cat.is_active}
                onChange={(e) =>
                  setCategories((prev) =>
                    prev.map((c) =>
                      c.id === cat.id ? { ...c, is_active: e.target.checked } : c
                    )
                  )
                }
                className="accent-[#B69A75]"
              />
              Active
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => handleSaveRow(cat)}
                className="border border-border p-2 text-accent hover:border-accent"
                title="Save"
              >
                <Save className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDeleteTarget({
                    title: "Delete Category",
                    label: cat.name || cat.slug || "this category",
                    description:
                      "This category will be permanently removed from Supabase.",
                    onConfirm: () => executeDelete(cat.id),
                  })
                }
                className="border border-border p-2 text-text-secondary hover:text-red-300"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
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
