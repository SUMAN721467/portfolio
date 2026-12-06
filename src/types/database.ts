export type ProjectStatus = "draft" | "published";
export type WorkType = "photo" | "video";
export type MediaType = "image" | "video";
export type MediaSection = "gallery" | "bts" | "video" | "library";
export type VideoSource = "youtube" | "vimeo" | "cloudinary";
export type EnquiryStatus = "new" | "contacted" | "converted" | "archived";

export interface SocialLinks {
  youtube?: string;
  vimeo?: string;
  linkedin?: string;
  behance?: string;
}

export interface Profile {
  id: string;
  user_id: string | null;
  full_name: string;
  professional_title: string;
  tagline: string;
  intro_subtitle: string;
  bio: string;
  journey_summary: string;
  philosophy: string;
  profile_image_url: string;
  location: string;
  languages: string[];
  skills: string[];
  equipment: string[];
  cv_url: string;
  email: string;
  whatsapp: string;
  instagram: string;
  social_links: SocialLinks;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectCredit {
  role: string;
  name: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  category_id: string | null;
  category?: Category | null;
  work_type?: WorkType;
  short_description: string;
  full_description: string;
  cover_image_url: string;
  cover_image_width: number;
  cover_image_height: number;
  project_date: string;
  client_name: string;
  role: string;
  bts_notes: string;
  credits: ProjectCredit[];
  related_project_ids: string[];
  is_featured: boolean;
  status: ProjectStatus;
  seo_title: string;
  seo_description: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectMedia {
  id: string;
  project_id: string | null;
  media_type: MediaType;
  section: MediaSection;
  url: string;
  cloudinary_public_id: string | null;
  video_source: VideoSource | null;
  poster_url: string | null;
  title: string;
  caption: string;
  alt_text: string;
  width: number;
  height: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  cover_image_url: string;
  deliverables: string[];
  related_project_ids: string[];
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Experience {
  id: string;
  organization: string;
  designation: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  location: string;
  description: string;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  designation: string;
  organization: string;
  review: string;
  photograph_url: string | null;
  project_id: string | null;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface Enquiry {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  project_type: string;
  project_location: string;
  expected_date: string | null;
  budget_range: string;
  description: string;
  status: EnquiryStatus;
  private_notes: string;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: string;
  hero_image_url: string;
  hero_mobile_image_url?: string;
  hero_heading: string;
  hero_subtitle: string;
  hero_tagline: string;
  availability_text: string;
  featured_project_ids: string[];
  footer_note: string;
  default_seo_title: string;
  default_seo_description: string;
  social_share_image_url: string;
  updated_at: string;
}

export interface ProjectWithDetails extends Project {
  media: ProjectMedia[];
  related_projects: Project[];
}

export interface ShowReel {
  id: string;
  title: string;
  youtube_url: string;
  poster_url: string | null;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}
