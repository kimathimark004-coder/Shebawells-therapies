import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ivory: "var(--ivory)",
        ink: "var(--ink)",
        sage: "var(--sage)",
        clay: "var(--clay)",
      },
    },
  },
  plugins: [],
};

export default config;
