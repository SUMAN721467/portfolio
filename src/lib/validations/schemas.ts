import { z } from "zod";

export const enquirySchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone or WhatsApp number.")
    .max(32),
  project_type: z.string().trim().min(2, "Please select a project type.").max(100),
  project_location: z
    .string()
    .trim()
    .min(2, "Please enter the project city or location.")
    .max(120),
  expected_date: z.string().trim().max(60).optional().default(""),
  budget_range: z.string().trim().max(80).optional().default(""),
  description: z
    .string()
    .trim()
    .min(15, "Please share at least a brief description of your project (15+ characters).")
    .max(4000),
  website: z.string().max(200).optional().default(""), // Honeypot
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "converted", "archived"]),
  private_notes: z.string().max(5000).optional().default(""),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(90)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only."),
  description: z.string().trim().max(400).optional().default(""),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const projectCreditSchema = z.object({
  role: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(120),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(140),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required.")
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens."),
  category_id: z.string().uuid().nullable().optional(),
  work_type: z.enum(["photo", "video"]).optional().default("photo"),
  short_description: z.string().trim().max(400).optional().default(""),
  full_description: z.string().trim().max(12000).optional().default(""),
  cover_image_url: z.string().trim().min(1, "Cover image is required."),
  cover_image_width: z.coerce.number().int().min(100).max(10000).default(1600),
  cover_image_height: z.coerce.number().int().min(100).max(10000).default(1000),
  project_date: z.string().trim().min(4),
  client_name: z.string().trim().max(140).optional().default(""),
  role: z.string().trim().max(160).optional().default("Cinematographer, Photographer & Editor"),
  bts_notes: z.string().trim().max(5000).optional().default(""),
  credits: z.array(projectCreditSchema).default([]),
  related_project_ids: z.array(z.string().uuid()).default([]),
  is_featured: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("draft"),
  seo_title: z.string().trim().max(160).optional().default(""),
  seo_description: z.string().trim().max(320).optional().default(""),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const mediaItemSchema = z.object({
  project_id: z.string().uuid().nullable().optional(),
  media_type: z.enum(["image", "video"]),
  section: z.enum(["gallery", "bts", "video", "library"]).default("library"),
  url: z.string().trim().min(1),
  cloudinary_public_id: z.string().trim().nullable().optional(),
  video_source: z.enum(["youtube", "vimeo", "cloudinary"]).nullable().optional(),
  poster_url: z.string().trim().nullable().optional(),
  title: z.string().trim().max(140).optional().default(""),
  caption: z.string().trim().max(400).optional().default(""),
  alt_text: z.string().trim().max(240).optional().default(""),
  width: z.coerce.number().int().min(1).max(10000).default(1600),
  height: z.coerce.number().int().min(1).max(10000).default(900),
  display_order: z.coerce.number().int().min(0).default(0),
});

export const experienceSchema = z.object({
  organization: z.string().trim().min(2).max(140),
  designation: z.string().trim().min(2).max(140),
  start_date: z.string().trim().min(2).max(60),
  end_date: z.string().trim().max(60).nullable().optional(),
  is_current: z.boolean().default(false),
  location: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(1500).optional().default(""),
  display_order: z.coerce.number().int().min(0).default(0),
  is_visible: z.boolean().default(true),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/),
  short_description: z.string().trim().max(400).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  cover_image_url: z.string().trim().min(1),
  deliverables: z.array(z.string().trim().min(1)).default([]),
  related_project_ids: z.array(z.string().uuid()).default([]),
  display_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const testimonialSchema = z.object({
  client_name: z.string().trim().min(2).max(120),
  designation: z.string().trim().max(120).optional().default(""),
  organization: z.string().trim().max(140).optional().default(""),
  review: z.string().trim().min(10).max(2000),
  photograph_url: z.string().trim().nullable().optional(),
  project_id: z.string().uuid().nullable().optional(),
  is_visible: z.boolean().default(false),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  professional_title: z.string().trim().min(2).max(160),
  tagline: z.string().trim().min(2).max(200),
  intro_subtitle: z.string().trim().max(400),
  bio: z.string().trim().max(5000),
  journey_summary: z.string().trim().max(3000),
  philosophy: z.string().trim().max(3000),
  profile_image_url: z.string().trim().min(1),
  location: z.string().trim().max(120),
  languages: z.array(z.string().trim().min(1)).default([]),
  skills: z.array(z.string().trim().min(1)).default([]),
  equipment: z.array(z.string().trim().min(1)).default([]),
  cv_url: z.string().trim().max(500).optional().default(""),
  email: z.string().trim().max(160).optional().default(""),
  whatsapp: z.string().trim().max(120).optional().default(""),
  instagram: z.string().trim().max(240).optional().default(""),
  social_links: z
    .object({
      youtube: z.string().trim().optional(),
      vimeo: z.string().trim().optional(),
      linkedin: z.string().trim().optional(),
      behance: z.string().trim().optional(),
    })
    .default({}),
});

export const siteSettingsSchema = z.object({
  hero_image_url: z.string().trim().min(1),
  hero_mobile_image_url: z.string().trim().optional().default(""),
  hero_heading: z.string().trim().min(2).max(160),
  hero_subtitle: z.string().trim().max(320),
  hero_tagline: z.string().trim().max(160),
  availability_text: z.string().trim().max(160),
  featured_project_ids: z.array(z.string().uuid()).default([]),
  footer_note: z.string().trim().max(300),
  default_seo_title: z.string().trim().max(160),
  default_seo_description: z.string().trim().max(320),
  social_share_image_url: z.string().trim().min(1),
});

export const showReelSchema = z.object({
  title: z.string().trim().min(1, "Reel title is required.").max(140),
  youtube_url: z
    .string()
    .trim()
    .min(1, "YouTube URL is required.")
    .max(500),
  poster_url: z.string().trim().nullable().optional(),
  display_order: z.coerce.number().int().min(0).default(0),
  is_visible: z.boolean().default(true),
});
