/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "Consolas", "Monaco", "monospace"],
      },
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        elevated: "var(--bg-elevated)",
        rail: "var(--bg-rail)",
        bezel: "var(--bg-bezel)",
        border: "var(--border-hairline)",
        foreground: "var(--text-primary)",
        muted: "var(--text-muted)",
        accent: {
          DEFAULT: "#1F686B",
          hover: "#164E50",
        },
        copper: "#9A522C",
        cobalt: "#1E3A5F",
        status: {
          escalate: "#B91C1C",
          grind: "#B45309",
          inspect: "#0F766E",
          anomaly: "#9F1239",
        },
        defect: {
          inclusion: "#EA580C",
          patches: "#CA8A04",
          pitted_surface: "#0D9488",
          "rolled-in_scale": "#1D4ED8",
          scratches: "#7E22CE",
          crazing: "#DC2626",
        },
      },
      borderRadius: {
        lab: "3px",
        panel: "4px",
      },
    },
  },
  plugins: [],
};
