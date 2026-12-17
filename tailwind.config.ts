import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/modules/**/*.{ts,tsx}",
    "./src/shared/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#0E3A5D",
          dark: "#092740",
          light: "#EBF3FA"
        },
        nirwana: {
          navy: "#0E3A5D",
          navyDark: "#092740",
          crimson: "#8B0000",
          crimsonBright: "#A81822",
          gold: "#D4AF37",
          goldBright: "#F5C542",
          cream: "#FFF8EC",
          stage: "#1A0B0E"
        }
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"]
      },
      maxWidth: {
        "8xl": "1280px"
      }
    }
  },
  plugins: []
};

export default config;
