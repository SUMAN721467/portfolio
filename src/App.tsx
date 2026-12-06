import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { CustomCursor } from "@/components/ui/CustomCursor";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { HomePage } from "@/pages/public/HomePage";
import { WorkPage } from "@/pages/public/WorkPage";
import { ProjectDetailPage } from "@/pages/public/ProjectDetailPage";
import { AboutPage } from "@/pages/public/AboutPage";
import { ServicesPage } from "@/pages/public/ServicesPage";
import { ContactPage } from "@/pages/public/ContactPage";
import { PrivacyPage } from "@/pages/public/PrivacyPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

const AdminLoginPage = lazy(() =>
  import("@/pages/admin/AdminLoginPage").then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import("@/pages/admin/AdminLayout").then((m) => ({ default: m.AdminLayout }))
);
const AdminOverviewPage = lazy(() =>
  import("@/pages/admin/AdminOverviewPage").then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminProjectsPage = lazy(() =>
  import("@/pages/admin/AdminProjectsPages").then((m) => ({
    default: m.AdminProjectsPage,
  }))
);
const AdminEditProjectPage = lazy(() =>
  import("@/pages/admin/AdminProjectsPages").then((m) => ({
    default: m.AdminEditProjectPage,
  }))
);
const AdminProjectPreviewPage = lazy(() =>
  import("@/pages/admin/AdminProjectsPages").then((m) => ({
    default: m.AdminProjectPreviewPage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminWorkPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminWorkPage,
  }))
);
const AdminEnquiriesPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminEnquiriesPage,
  }))
);
const AdminTestimonialsPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminTestimonialsPage,
  }))
);
const AdminExperiencePage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminExperiencePage,
  }))
);
const AdminServicesPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminServicesPage,
  }))
);
const AdminProfilePage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminProfilePage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminReelsPage = lazy(() =>
  import("@/pages/admin/AdminSectionPages").then((m) => ({
    default: m.AdminReelsPage,
  }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary text-sm text-text-secondary">
      Loading...
    </div>
  );
}

export default function App() {
  return (
    <MotionProvider>
      <CustomCursor />
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/work" element={<WorkPage />} />
              <Route path="/work/:slug" element={<ProjectDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="reels" element={<AdminReelsPage />} />
              <Route
                path="projects/new"
                element={<Navigate to="/admin/work" replace />}
              />
              <Route path="projects/:id" element={<AdminEditProjectPage />} />
              <Route
                path="projects/:id/preview"
                element={<AdminProjectPreviewPage />}
              />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="work" element={<AdminWorkPage />} />
              <Route path="media" element={<Navigate to="/admin/work" replace />} />
              <Route path="enquiries" element={<AdminEnquiriesPage />} />
              <Route path="testimonials" element={<AdminTestimonialsPage />} />
              <Route path="experience" element={<AdminExperiencePage />} />
              <Route path="services" element={<AdminServicesPage />} />
              <Route path="profile" element={<AdminProfilePage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionProvider>
  );
}
