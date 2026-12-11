/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        surface2: v('surface-2'),
        border: v('border'),
        ink: v('ink'),
        muted: v('muted'),
        felt: v('felt'),
        feltInk: v('felt-ink'),
        best: v('best'),
        mistake: v('mistake'),
        accent: v('accent'),
        warn: v('warn'),
        // Redesign tokens ("Midnight Card Club", src/design/club.css).
        rail: v('rail'),
        goldFill: v('gold-fill'),
        onAccent: v('on-accent'),
        pop1: v('pop-1'),
        pop2: v('pop-2'),
        pop3: v('pop-3'),
        pop4: v('pop-4'),
        world1: v('world-1'),
        world2: v('world-2'),
        world3: v('world-3'),
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        sans: [
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
