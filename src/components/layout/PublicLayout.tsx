import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { AmbientBackdrop } from "@/components/motion/AmbientBackdrop";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { fetchPublicProfile, fetchSiteSettings } from "@/lib/data/publicQueries";
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from "@/lib/data/defaults";
import type { Profile, SiteSettings } from "@/types/database";

export function PublicLayout() {
  const { pathname, hash } = useLocation();
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  useEffect(() => {
    void Promise.all([fetchPublicProfile(), fetchSiteSettings()]).then(
      ([p, s]) => {
        setProfile(p);
        setSettings(s);
      }
    );
  }, []);

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="relative flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <AmbientBackdrop />
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress }}
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-accent/70 via-accent to-[#e5cca9]"
      />
      <Navbar brandName={profile.full_name} />
      <main className="relative z-10 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet context={{ profile, settings }} />
          </motion.div>
        </AnimatePresence>
      </main>
      <div className="relative z-10">
        <Footer profile={profile} settings={settings} />
      </div>
    </div>
  );
}
