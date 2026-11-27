/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        lime: {
          400: "#a3e635",
          500: "#84cc16",
          DEFAULT: "#39ff14",
        },
        brand: {
          green: "#39ff14",
          dark: "#0a0a0a",
          card: "#111111",
          border: "#1e1e1e",
          muted: "#888888",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "pulse-green": "pulseGreen 2s infinite",
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: "translateY(20px)" }, to: { opacity: 1, transform: "translateY(0)" } },
        pulseGreen: { "0%, 100%": { boxShadow: "0 0 0 0 rgba(57, 255, 20, 0.4)" }, "50%": { boxShadow: "0 0 0 8px rgba(57, 255, 20, 0)" } },
      },
    },
  },
  plugins: [],
};
