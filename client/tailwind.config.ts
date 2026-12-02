import type { Config } from "tailwindcss";

// Provisional tokens from docs/ui-ux-plan.md §8; verify contrast before implementation.
const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        rail: {
          navy: "#0B2A4A",
          green: "#1E7A5A",
          cream: "#F7F4EC",
          ink: "#12212E",
          muted: "#5B6B77",
          border: "#D8DEE4",
          amber: "#B45309",
          danger: "#B42318",
          surface: "#FFFFFF",
        },
      },
      borderRadius: {
        card: "8px",
      },
    },
  },
  plugins: [],
};

export default config;
