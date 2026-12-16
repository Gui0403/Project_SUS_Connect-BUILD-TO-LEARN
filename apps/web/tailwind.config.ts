import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Tokens do SUS Connect. As telas usam teal-* (padrão do Tailwind) e migram para sus-* aos poucos.
      colors: {
        sus: { 50: "#f0fdfa", 100: "#ccfbf1", 600: "#0d9488", 700: "#0f766e", 800: "#115e59" },
      },
      boxShadow: { card: "0 1px 2px rgb(15 23 42 / 0.06)" },
    },
  },
  plugins: [],
};
export default config;
