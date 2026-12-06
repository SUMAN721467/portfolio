import { useState, type ChangeEvent, type FormEvent } from "react";
import { Save, Upload, FileText, ExternalLink } from "lucide-react";
import type { Profile } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { adminFetch } from "@/lib/api/adminFetch";
import {
  uploadImageToSupabase,
  uploadPdfToSupabase,
} from "@/lib/api/uploadImage";
import { resolveProfileImageUrl } from "@/lib/heroAsset";

export function ProfileManager({ initialProfile }: { initialProfile: Profile }) {
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setMessage(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadImageToSupabase(file);
      setProfile((prev) => ({ ...prev, profile_image_url: uploaded.url }));
      setMessage(
        `Profile photo uploaded (${uploaded.width}×${uploaded.height}). Click "Save Profile" to publish.`
      );
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Failed to upload profile photo."
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleCvUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setMessage(null);
    setUploadingCv(true);
    try {
      const cvUrl = await uploadPdfToSupabase(file);
      setProfile((prev) => ({ ...prev, cv_url: cvUrl }));
      setMessage(
        `CV PDF uploaded (${file.name}). Click "Save Profile" to update the Download CV button.`
      );
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Failed to upload CV PDF."
      );
    } finally {
      setUploadingCv(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await adminFetch("/api/admin/profile", {
        method: "PATCH",
        body: JSON.stringify(profile),
      });
      const data = (await res.json()) as { profile?: Profile; error?: string };
      if (res.ok && data.profile) {
        setProfile(data.profile);
        setMessage("Profile saved and live website updated.");
      } else {
        setMessage(data.error ?? "Failed to update profile.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="editorial-label">Brand Identity</p>
          <h1 className="mt-2 font-serif text-3xl text-text-primary sm:text-4xl">
            Profile Management
          </h1>
        </div>
        <Button type="submit" variant="primary" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Profile"}
        </Button>
      </div>

      {message ? (
        <div className="border border-accent/50 bg-accent/10 p-3 text-xs text-text-primary">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 border border-border bg-bg-card p-6 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Full Name
          </label>
          <input
            type="text"
            value={profile.full_name}
            onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Professional Title
          </label>
          <input
            type="text"
            value={profile.professional_title}
            onChange={(e) =>
              setProfile({ ...profile, professional_title: e.target.value })
            }
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div className="sm:col-span-2">
          <div className="flex flex-col gap-4 border border-border bg-bg-primary/60 p-4 sm:flex-row sm:items-center">
            <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-lg border border-accent/40 bg-bg-secondary">
              <img
                src={resolveProfileImageUrl(profile.profile_image_url)}
                alt={profile.full_name || "Profile portrait preview"}
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                  Profile Portrait Photo
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-accent/60 bg-accent/10 px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-accent transition-colors hover:bg-accent hover:text-bg-primary">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingPhoto ? "Uploading..." : "Upload Profile Photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                value={profile.profile_image_url}
                onChange={(e) =>
                  setProfile({ ...profile, profile_image_url: e.target.value })
                }
                placeholder="/assets/profile-photo.jpg or uploaded URL"
                className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
              />
            </div>
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Location
          </label>
          <input
            type="text"
            value={profile.location}
            onChange={(e) => setProfile({ ...profile, location: e.target.value })}
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Biography
          </label>
          <textarea
            rows={4}
            value={profile.bio}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Professional Journey Summary
          </label>
          <textarea
            rows={3}
            value={profile.journey_summary}
            onChange={(e) =>
              setProfile({ ...profile, journey_summary: e.target.value })
            }
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Creative Philosophy
          </label>
          <textarea
            rows={3}
            value={profile.philosophy}
            onChange={(e) => setProfile({ ...profile, philosophy: e.target.value })}
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Languages (comma separated)
          </label>
          <input
            type="text"
            value={profile.languages.join(", ")}
            onChange={(e) =>
              setProfile({
                ...profile,
                languages: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div />
        <div className="sm:col-span-2">
          <div className="space-y-2.5 border border-border bg-bg-primary/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
                <FileText className="h-3.5 w-3.5 text-accent" />
                Download CV (PDF Upload or URL)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {profile.cv_url ? (
                  <>
                    <a
                      href={profile.cv_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 font-label text-[10px] uppercase tracking-[0.14em] text-text-primary hover:border-accent hover:text-accent"
                    >
                      View PDF <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setProfile({ ...profile, cv_url: "" })}
                      className="border border-border px-2.5 py-1.5 font-label text-[10px] uppercase tracking-[0.14em] text-text-secondary hover:border-accent hover:text-text-primary"
                    >
                      Clear
                    </button>
                  </>
                ) : null}
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-accent/60 bg-accent/10 px-3 py-1.5 font-label text-[10px] uppercase tracking-[0.16em] text-accent transition-colors hover:bg-accent hover:text-bg-primary">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingCv ? "Uploading PDF..." : "Upload CV PDF"}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={uploadingCv}
                    onChange={handleCvUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <input
              type="text"
              value={profile.cv_url}
              onChange={(e) => setProfile({ ...profile, cv_url: e.target.value })}
              placeholder="Upload a PDF above or paste CV PDF URL"
              className="w-full border border-border bg-bg-primary px-3 py-2 text-xs text-text-primary"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Technical Skills (one per line)
          </label>
          <textarea
            rows={4}
            value={profile.skills.join("\n")}
            onChange={(e) =>
              setProfile({
                ...profile,
                skills: e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Equipment (one per line)
          </label>
          <textarea
            rows={4}
            value={profile.equipment.join("\n")}
            onChange={(e) =>
              setProfile({
                ...profile,
                equipment: e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
      </div>

      <div className="grid gap-6 border border-border bg-bg-card p-6 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Email
          </label>
          <input
            type="text"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Phone &amp; WhatsApp Number
          </label>
          <input
            type="text"
            value={profile.whatsapp}
            onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })}
            placeholder="+91 6294359714"
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="mb-1.5 block font-label text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Instagram Handle or URL
          </label>
          <input
            type="text"
            value={profile.instagram}
            onChange={(e) => setProfile({ ...profile, instagram: e.target.value })}
            placeholder="@handle or https://instagram.com/..."
            className="w-full border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary"
          />
        </div>
      </div>
    </form>
  );
}
