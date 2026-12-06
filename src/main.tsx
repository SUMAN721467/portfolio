import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { prefetchInitialPublicData } from "@/lib/data/publicQueries";

// Start loading Supabase public settings, profile, hero banner, and portfolio data immediately in parallel with React boot
prefetchInitialPublicData();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
