// Tailwind classes are generated from src/theme.ts, the single source of design tokens.
// Tailwind loads this file with jiti, so requiring the TypeScript theme works.
const { colors, fonts, fontSizes, lineHeights, space, radii } = require("./src/theme");

const px = (n) => `${n}px`;
const mapValues = (obj, fn) =>
  Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, fn(value, key)]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // melfi is light-only. "class" (not the default "media") stops NativeWind on web throwing
  // "Cannot manually set color scheme, as dark mode is type 'media'" when the stylesheet loads.
  darkMode: "class",
  theme: {
    // Replace Tailwind's palette so only melfi colours exist: bg-paper, text-ink-soft, border-ink-line…
    colors: {
      transparent: "transparent",
      ink: {
        DEFAULT: colors.ink,
        soft: colors.inkSoft,
        muted: colors.inkMuted,
        faint: colors.inkFaint,
        disabled: colors.inkDisabled,
        line: colors.inkLine,
        wash: colors.inkWash,
        stripe: colors.inkStripe,
      },
      paper: {
        DEFAULT: colors.paper,
        soft: colors.paperSoft,
        line: colors.paperLine,
      },
      white: colors.white,
      yellow: {
        DEFAULT: colors.yellow,
        light: colors.yellowLight,
      },
      green: colors.green,
      mint: colors.mint,
    },
    // font-display, font-display-italic, font-display-regular, font-body, font-body-bold
    fontFamily: {
      display: [fonts.display],
      "display-italic": [fonts.displayItalic],
      "display-regular": [fonts.displayRegular],
      body: [fonts.body],
      "body-bold": [fonts.bodyBold],
    },
    // text-caption, text-body, text-lead, text-title, text-heading, text-display
    fontSize: mapValues(fontSizes, (size, key) => [px(size), { lineHeight: px(lineHeights[key]) }]),
    // rounded-small, rounded-row, rounded-card, rounded-pill
    borderRadius: { none: "0px", ...mapValues(radii, px) },
    extend: {
      // Named 4-point steps alongside Tailwind's numeric ones: p-lg (16), gap-xxl (24)…
      spacing: mapValues(space, px),
    },
  },
  plugins: [],
};
