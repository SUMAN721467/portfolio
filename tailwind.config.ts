import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#090909",
          secondary: "#121212",
          card: "#1C1C1C",
          elevated: "#222222",
        },
        text: {
          primary: "#F2F0EB",
          secondary: "#A5A5A5",
        },
        accent: {
          DEFAULT: "#B69A75",
          muted: "rgba(182, 154, 117, 0.16)",
        },
        border: {
          DEFAULT: "#303030",
        },
      },
      fontFamily: {
        serif: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
        label: ["'Manrope'", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: {
        cinematic: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
