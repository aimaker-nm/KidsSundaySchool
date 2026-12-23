import type { Config } from "tailwindcss";

/**
 * Brand: The Growing Disciples, direction A "Sunrise Storybook".
 * Source of truth for the hex values is design/brand-kit.md; the same values
 * are exposed as CSS variables (--ld-*) in src/app/globals.css.
 */
export default {
  content: [
    "./src/**/*.{ts,tsx}",
    "./apps/web/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ld: {
          primary: { DEFAULT: "#5B2C9F", dark: "#3E1B72", soft: "#EFE7F8" },
          secondary: "#F58A1F",
          accent: "#FFD23F",
          bg: "#FFF8EA",
          text: "#2A1A4A",
          surface: "#FFFFFF",
          // `-deep` variants: darker tints for solid fills behind white text (>= 4.5:1).
          age: {
            "0-4": "#F97316",
            "0-4-deep": "#C2410C",
            "0-4-soft": "#FFEBDD",
            "5-9": "#4CAF50",
            "5-9-deep": "#2E7D32",
            "5-9-soft": "#E3F4E4",
            "10-12": "#2F80ED",
            "10-12-deep": "#1E66D0",
            "10-12-soft": "#E1ECFC",
            "13-19": "#E84393",
            "13-19-deep": "#C42A78",
            "13-19-soft": "#FBE1EE",
          },
        },
      },
      fontFamily: {
        display: ["var(--font-fredoka)", "Fredoka", "Nunito", "system-ui", "sans-serif"],
        body: ["var(--font-nunito)", "Nunito", "system-ui", "-apple-system", "sans-serif"],
        // `font-sans` is used across the app; point it at the brand body font.
        sans: ["var(--font-nunito)", "Nunito", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        ld: "18px",
        "ld-sm": "12px",
      },
      boxShadow: {
        ld: "0 10px 28px rgba(91, 44, 159, 0.14)",
        "ld-btn": "0 4px 0 #3E1B72",
      },
      backgroundImage: {
        "ld-hero": "linear-gradient(135deg, #FFD23F 0%, #F58A1F 55%, #F06A2B 100%)",
      },
    },
  },
  plugins: [],
} satisfies Config;
