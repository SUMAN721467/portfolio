import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ brandName }: { brandName: string }) {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const solidHeader = scrolled || !isHome || mobileOpen;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-cinematic",
        solidHeader
          ? "border-b border-border bg-bg-primary/95 backdrop-blur-md"
          : "border-b border-transparent bg-gradient-to-b from-bg-primary/75 to-transparent"
      )}
    >
      <div className="editorial-container flex h-20 items-center justify-between">
        <Link
          to="/"
          className="group flex flex-col focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
        >
          <span className="font-serif text-lg tracking-[0.16em] text-text-primary transition-colors group-hover:text-accent sm:text-xl">
            {brandName.toUpperCase()}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "relative py-1.5 font-label text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-300",
                  active
                    ? "text-accent"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {item.label}
                {active ? (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-x-0 -bottom-0.5 h-px bg-accent"
                  />
                ) : null}
              </Link>
            );
          })}
          <Link
            to="/contact"
            className="border border-accent px-5 py-2.5 font-label text-xs font-medium uppercase tracking-[0.18em] text-accent transition-all duration-300 hover:bg-accent hover:text-bg-primary"
          >
            Hire Me
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-10 w-10 items-center justify-center border border-border text-text-primary transition-colors hover:border-accent hover:text-accent md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-border bg-bg-primary md:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="editorial-container flex flex-col gap-1 py-6"
            >
              {NAV_LINKS.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={cn(
                      "border-b border-border/50 py-3.5 font-label text-xs font-medium uppercase tracking-[0.22em]",
                      active ? "text-accent" : "text-text-primary"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/contact"
                className="mt-4 inline-flex items-center justify-center border border-accent bg-accent px-6 py-3.5 font-label text-xs font-medium uppercase tracking-[0.2em] text-bg-primary"
              >
                Hire Me
              </Link>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
