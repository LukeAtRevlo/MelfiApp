// melfi design tokens for the mobile app (React Native / Expo).
// Mirrors the marketing website (src/styles/global.css). See DESIGN.md for when to use each.
//
// Fonts: install with
//   npx expo install @expo-google-fonts/lora @expo-google-fonts/lexend expo-font
// and load Lora_400Regular, Lora_500Medium, Lora_400Regular_Italic, Lora_500Medium_Italic,
// Lexend_400Regular and Lexend_700Bold at startup (useFonts).

const ink = '28, 25, 6'; // #1c1906 as RGB, for the transparent variants below

export const colors = {
	ink: '#1c1906',
	paper: '#fefefa',
	white: '#ffffff',
	yellow: '#ffe100',
	yellowLight: '#ffed6a',
	green: '#81e686',
	/** Opaque 40% tint of green on white, so badges look the same on light or dark */
	mint: '#cdf5cf',

	inkSoft: `rgba(${ink}, 0.7)`,
	inkMuted: `rgba(${ink}, 0.6)`,
	inkFaint: `rgba(${ink}, 0.5)`,
	inkDisabled: `rgba(${ink}, 0.4)`,
	inkLine: `rgba(${ink}, 0.1)`,
	inkWash: `rgba(${ink}, 0.05)`,
	/** Diagonal stripes for buffers and breaks */
	inkStripe: `rgba(${ink}, 0.06)`,

	/** Text on dark (ink) surfaces */
	paperSoft: 'rgba(254, 254, 250, 0.75)',
	paperLine: 'rgba(254, 254, 250, 0.1)',
} as const;

export const gradients = {
	/** Dark insight card: ink easing into a slightly lighter, warmer dark */
	insight: [colors.ink, '#3a3311'] as const,
} as const;

export const fonts = {
	display: 'Lora_500Medium',
	displayItalic: 'Lora_500Medium_Italic',
	displayRegular: 'Lora_400Regular',
	body: 'Lexend_400Regular',
	bodyBold: 'Lexend_700Bold',
} as const;

/**
 * Type scale. A notch smaller than the website's (which starts at 16): Lexend is wide with tall
 * lowercase letters, so on a phone 15 reads like other apps' 17.
 */
export const fontSizes = {
	caption: 12,
	body: 15,
	lead: 19,
	title: 25,
	heading: 34,
	display: 44,
} as const;

export const lineHeights = {
	caption: 16,
	body: 22,
	lead: 27,
	title: 31,
	heading: 40,
	display: 50,
} as const;

/**
 * The most the phone's text size setting can enlarge text in fixed-size controls (tab bar, switches,
 * day pills, badges, buttons, chips), so they don't break. Reading text has no cap and grows freely.
 */
export const maxTextScale = 1.5;

/** 4-point grid */
export const space = {
	xs: 4,
	sm: 8,
	md: 12,
	lg: 16,
	xl: 20,
	xxl: 24,
	xxxl: 32,
	huge: 48,
} as const;

export const radii = {
	small: 12,
	row: 16,
	card: 24,
	pill: 999,
} as const;

export const borders = {
	hairline: { borderWidth: 1, borderColor: colors.inkLine },
} as const;

export const shadows = {
	/** Soft layered depth for cards in a list: a tight contact shadow plus a wide ambient one */
	card: {
		boxShadow: `0 1px 2px rgba(${ink}, 0.06), 0 8px 24px rgba(${ink}, 0.07)`,
	},
	/** Things that float over scrolling content, like the tab bar */
	floating: {
		boxShadow: `0 2px 6px rgba(${ink}, 0.06), 0 12px 32px rgba(${ink}, 0.12)`,
	},
	/**
	 * The one lifted card on a screen. Most surfaces should be flat. A boxShadow like the others, not
	 * Android elevation: elevation doesn't fade with its screen, so mid-way through a tab change it
	 * showed as a solid grey block
	 */
	lifted: {
		boxShadow: `0 12px 24px rgba(${ink}, 0.06)`,
	},
} as const;

export const motion = {
	/** Entrances: fast start, soft landing */
	easeOut: [0.16, 1, 0.3, 1] as const,
	/** Playful moments with a slight overshoot */
	spring: [0.34, 1.56, 0.64, 1] as const,
	duration: {
		ui: 300,
		entrance: 850,
		stagger: 120,
		/** Pages and tabs you return to often, and content swapping in place (a new date) */
		page: 400,
	},
	/** Distance elements rise as they fade in */
	rise: 20,
	/** A smaller rise for page and tab changes, so frequent moves stay calm */
	pageRise: 8,
	/** How far content slides in from the side when moving forward or back (another date) */
	slide: 24,
	/** Staggered lists stop adding delay after this many items, so long lists don't keep you waiting */
	staggerLimit: 6,
} as const;

/** Yellow marker highlight: the band covers the lower 45% of the line. */
export const highlight = {
	color: colors.yellow,
	coverage: 0.45,
} as const;

/** The brand dot (logo full stop) and the heart it turns into, as SVG paths */
export const brandPaths = {
	dot: { viewBox: '0 0 20 20', d: 'M10.4 1.4c4.7.1 8.3 3.6 8.2 8.4-.1 4.9-3.9 8.6-8.8 8.5C5 18.2 1.4 14.6 1.5 9.9 1.6 5 5.6 1.3 10.4 1.4Z' },
	heart: {
		viewBox: '0 0 24 24',
		d: 'M12 21s-7.5-4.6-9.5-9.3C1 8 3.3 4.5 7 4.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.7 0 6 3.5 4.5 7.2C19.5 16.4 12 21 12 21Z',
	},
} as const;

export const theme = { colors, gradients, fonts, fontSizes, lineHeights, space, radii, borders, shadows, motion, highlight, brandPaths };
export type Theme = typeof theme;
