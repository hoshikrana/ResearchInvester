import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#e5edf7",
        panel: "#101820",
        muted: "#91a4b7",
        accent: "#2dd4bf",
        warn: "#f4c430",
        danger: "#fb7185",
        success: "#4ade80"
      }
    }
  },
  plugins: []
};

export default config;
