export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function formatYear(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  const match = /^(\d{4})/.exec(dateStr);
  if (match?.[1]) return match[1];
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return String(parsed.getFullYear());
}

export function formatMonthYear(dateStr: string | null | undefined): string {
  if (!dateStr) return "Present";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export function buildWhatsAppUrl(phoneOrUrl: string, message?: string): string {
  const trimmed = phoneOrUrl.trim();
  if (!trimmed || trimmed.includes("PLACEHOLDER")) {
    return "#whatsapp-placeholder";
  }
  const rawDigits = trimmed.replace(/[^\d]/g, "");
  const normalizedDigits =
    rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
  const base = trimmed.startsWith("http")
    ? trimmed
    : `https://wa.me/${normalizedDigits}`;
  if (!message) return base;
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}text=${encodeURIComponent(message)}`;
}

export function buildTelUrl(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "#contact";
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:+${digits}`;
}

export function extractYouTubeId(input: string): string | null {
  if (!input) return null;
  try {
    const parsed = new URL(input.trim());
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    if (parsed.pathname.includes("/shorts/")) {
      return parsed.pathname.split("/shorts/")[1]?.split("/")[0] || null;
    }
    if (parsed.pathname.includes("/embed/")) {
      return parsed.pathname.split("/embed/")[1]?.split("/")[0] || null;
    }
    return parsed.searchParams.get("v");
  } catch {
    return null;
  }
}
