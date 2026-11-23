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
      },
      fontFamily: {
        sans: ["Urbanist", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Urbanist", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
