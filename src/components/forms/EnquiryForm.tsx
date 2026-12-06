import { useState, type FormEvent } from "react";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";
import { enquirySchema } from "@/lib/validations/schemas";
import { Button } from "@/components/ui/Button";

const PROJECT_TYPES = [
  "Cinematography",
  "Photography",
  "Commercial Video Production",
  "Event & Wedding Coverage",
  "Social Media / Reels",
  "Video Editing & Color Grading",
  "Other Creative Project",
];

const BUDGET_RANGES = [
  "Prefer to discuss",
  "Under ₹25,000",
  "₹25,000 – ₹75,000",
  "₹75,000 – ₹1,50,000",
  "₹1,50,000+",
];

export function EnquiryForm({
  initialProjectType = "",
}: {
  initialProjectType?: string;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [projectType, setProjectType] = useState(
    PROJECT_TYPES.includes(initialProjectType)
      ? initialProjectType
      : PROJECT_TYPES[0]!
  );
  const [projectLocation, setProjectLocation] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [budgetRange, setBudgetRange] = useState(BUDGET_RANGES[0]!);
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const payload = {
      full_name: fullName,
      email,
      phone,
      project_type: projectType,
      project_location: projectLocation,
      expected_date: expectedDate,
      budget_range: budgetRange === "Prefer to discuss" ? "" : budgetRange,
      description,
      website,
    };

    const validated = enquirySchema.safeParse(payload);
    if (!validated.success) {
      setError(
        validated.error.issues[0]?.message ?? "Please review the form fields."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });

      const result = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setError(result.error || "Unable to submit enquiry. Please try again.");
      } else {
        setSuccess(
          result.message ||
            "Thank you. Your enquiry has been submitted and Suman will respond shortly."
        );
        setFullName("");
        setEmail("");
        setPhone("");
        setProjectLocation("");
        setExpectedDate("");
        setBudgetRange(BUDGET_RANGES[0]!);
        setDescription("");
      }
    } catch {
      setError("Network error while sending enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 border border-border bg-bg-card p-6 sm:p-10"
      noValidate
    >
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="full_name"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Full Name *
          </label>
          <input
            id="full_name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Email *
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="phone"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Phone / WhatsApp *
          </label>
          <input
            id="phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="project_type"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Project Type *
          </label>
          <select
            id="project_type"
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary focus:border-accent focus:outline-none"
          >
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <div>
          <label
            htmlFor="project_location"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Project Location *
          </label>
          <input
            id="project_location"
            type="text"
            required
            value={projectLocation}
            onChange={(e) => setProjectLocation(e.target.value)}
            placeholder="City / State"
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="expected_date"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Expected Project Date
          </label>
          <input
            id="expected_date"
            type="date"
            value={expectedDate}
            onChange={(e) => setExpectedDate(e.target.value)}
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="budget_range"
            className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
          >
            Budget Range (Optional)
          </label>
          <select
            id="budget_range"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary focus:border-accent focus:outline-none"
          >
            {BUDGET_RANGES.map((range) => (
              <option key={range} value={range}>
                {range}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="description"
          className="mb-2 block font-label text-[11px] uppercase tracking-[0.2em] text-text-secondary"
        >
          Project Description *
        </label>
        <textarea
          id="description"
          required
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tell me about your vision, deliverables, shoot duration, or reference links..."
          className="w-full border border-border bg-bg-primary px-4 py-3 text-sm text-text-primary placeholder:text-text-secondary/60 focus:border-accent focus:outline-none"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 border border-red-900/70 bg-red-950/30 p-4 text-sm text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-start gap-3 border border-accent/60 bg-accent/10 p-4 text-sm text-text-primary"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p>{success}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-text-secondary">
          Your details are kept confidential and used only to respond to your enquiry.
        </p>
        <Button type="submit" variant="primary" size="lg" disabled={submitting}>
          {submitting ? "Sending..." : "Submit Enquiry"}
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
