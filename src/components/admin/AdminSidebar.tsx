import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Tags,
  ImageIcon,
  Inbox,
  MessageSquareQuote,
  Briefcase,
  Sparkles,
  Clapperboard,
  UserCircle,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/reels", label: "Show Reels", icon: Clapperboard },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/work", label: "Work", icon: ImageIcon },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { href: "/admin/experience", label: "Experience", icon: Briefcase },
  { href: "/admin/services", label: "Services", icon: Sparkles },
  { href: "/admin/profile", label: "Profile", icon: UserCircle },
  { href: "/admin/settings", label: "Site Settings", icon: Settings },
];

export function AdminSidebar({ adminEmail }: { adminEmail: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    try {
      await fetch("/api/admin/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      if (isSupabaseConfigured()) {
        const supabase = getSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
    } finally {
      navigate("/admin/login");
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="border-b border-border px-6 py-6">
          <p className="font-serif text-xl tracking-[0.12em] text-text-primary">
            SUMAN SAMANTA
          </p>
          <p className="mt-1 font-label text-[10px] uppercase tracking-[0.2em] text-accent">
            Portfolio CMS
          </p>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1 p-4">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 border px-3.5 py-2.5 text-sm transition-colors",
                  active
                    ? "border-accent/60 bg-bg-elevated text-accent"
                    : "border-transparent text-text-secondary hover:border-border hover:bg-bg-card hover:text-text-primary"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-border p-4">
        <p className="truncate px-2 text-xs text-text-secondary">{adminEmail}</p>
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-2.5 border border-border px-3.5 py-2 text-xs text-text-primary transition-colors hover:border-accent hover:text-accent"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Public Website
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 border border-border px-3.5 py-2 text-xs text-text-secondary transition-colors hover:border-red-900/70 hover:text-red-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex items-center justify-between border-b border-border bg-bg-secondary px-5 py-4 lg:hidden">
        <div>
          <p className="font-serif text-lg tracking-[0.12em] text-text-primary">
            SUMAN SAMANTA
          </p>
          <p className="font-label text-[10px] uppercase tracking-[0.2em] text-accent">
            Admin CMS
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle admin menu"
          className="border border-border p-2 text-text-primary"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-b border-border bg-bg-secondary lg:hidden">
          {navContent}
        </div>
      ) : null}

      <aside className="hidden w-64 shrink-0 border-r border-border bg-bg-secondary lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>
    </>
  );
}
