import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

function supabasePreconnectPlugin(supabaseUrl: string | undefined): Plugin {
  let origin = "";
  if (supabaseUrl && !supabaseUrl.includes("your-project-id.supabase.co")) {
    try {
      origin = new URL(supabaseUrl).origin;
    } catch {
      origin = "";
    }
  }

  return {
    name: "supabase-preconnect",
    transformIndexHtml(html) {
      if (!origin) return html;
      return {
        html,
        tags: [
          {
            tag: "link",
            attrs: { rel: "preconnect", href: origin, crossorigin: "" },
            injectTo: "head-prepend",
          },
          {
            tag: "link",
            attrs: { rel: "dns-prefetch", href: origin },
            injectTo: "head-prepend",
          },
        ],
      };
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), supabasePreconnectPlugin(env.VITE_SUPABASE_URL)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            "react-vendor": ["react", "react-dom", "react-router-dom"],
            "motion-vendor": ["framer-motion"],
            "supabase-vendor": ["@supabase/supabase-js"],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: "http://localhost:4000",
          changeOrigin: true,
        },
      },
    },
  };
});
