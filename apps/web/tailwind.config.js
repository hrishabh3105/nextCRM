/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        crm: {
          bg: "#FAFAF9",
          surface: "#FFFFFF",
          elevated: "#F5F5F4",
          subtle: "#F0F0EE",
          border: "#E5E5E3",
          borderStrong: "#D4D4D0",
          text: "#1C1C1E",
          textSecondary: "#5C5C60",
          textMuted: "#8E8E93",
          accent: "#1E3A5F",
          accentHover: "#152A45",
          accentLight: "#93C5FD",
          accentSubtle: "#F0F4F8",
          accentBorder: "rgba(30, 58, 95, 0.15)",
          success: "#1F7A4D",
          successBg: "#EAF6EF",
          successBorder: "#C2E6D1",
          chat: "#DCFCE7",
          chatBorder: "#BBF7D0",
          chatHighlight: "#86EFAC",
        },
      },
      fontFamily: {
        sans: ["'Figtree'", "system-ui", "-apple-system", "sans-serif"],
        heading: ["'Bricolage Grotesque'", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'JetBrains Mono'", "Menlo", "monospace"],
      },
      fontSize: {
        caption: ['0.75rem', { lineHeight: '1rem' }],
        xs: ['0.8125rem', { lineHeight: '1.125rem' }],
      },
    },
  },
  plugins: [],
};
