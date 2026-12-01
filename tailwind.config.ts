import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0077FE",
          blue: "#0077FE",
          light: "#5EA7FD",
          soft: "#EAF3FF",
          coral: "#FE5C4A",
          ink: "#1B2530",
        },
        coral: "#FE5C4A",
        ink: "#1B2530",
        brandblue: "#0077FE",
        brandlight: "#5EA7FD",
        brandsoft: "#EAF3FF",
        // Flexy system: hairline borders, near-black text
        line: "#E7E7E7",
        nearblack: "#0D0D0D",
      },
      fontFamily: {
        // Flexy-like system: Inter 500/600, tight tracking. Urbanist Black
        // Italic 900 stays ONLY for the Vio Flip logo lockup (.font-display).
        sans: ["Inter", "Urbanist", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Urbanist", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "32px",
        panel: "48px",
      },
    },
  },
  plugins: [],
};

export default config;
