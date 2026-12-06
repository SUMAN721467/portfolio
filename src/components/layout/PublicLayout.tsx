import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { fetchPublicProfile, fetchSiteSettings } from "@/lib/data/publicQueries";
import { DEFAULT_PROFILE, DEFAULT_SITE_SETTINGS } from "@/lib/data/defaults";
import type { Profile, SiteSettings } from "@/types/database";

export function PublicLayout() {
  const { pathname, hash } = useLocation();
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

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
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <Navbar brandName={profile.full_name} />
      <main className="flex-1">
        <Outlet context={{ profile, settings }} />
      </main>
      <Footer profile={profile} settings={settings} />
    </div>
  );
}
