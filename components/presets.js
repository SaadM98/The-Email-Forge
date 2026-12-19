'use strict';
// Ready-made looks. Each one is a whole visual identity for an email: palette, type, shape, mood and layout leanings.
// Each preset lists `accents`: the first is the default, and a seed swaps in another so two emails in the same theme still differ.
// They are starting points. An agent can use one as `look: "spooky"`, or bend it (`look: { base: "spooky", colors: { accent: "#7B2CBF" } }`),
// or write a look from scratch for a theme that is not here (see references/looks.md).
//
// These are generic styles. None copies a company's brand. "product" is a clean, high-contrast, system-font product launch look.
// Fonts are email-safe stacks. `googleCss` adds a real web font for clients that load them (Apple Mail, iOS Mail); everything else
// shows the fallback, so each fallback has to look good on its own.

const SYSTEM_SANS = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue',Helvetica,Arial,sans-serif";
const BODY_SANS = "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif";
const GEORGIA = "Georgia,'Times New Roman',serif";
const PALATINO = "'Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif";
const HEAVY = "'Arial Black','Helvetica Neue',Arial,sans-serif";
const ROUND = "'Trebuchet MS','Helvetica Neue',Arial,sans-serif";
const MONO = "'SF Mono',Menlo,Consolas,'Courier New',monospace";

const PRESETS = {
  product: {
    label: 'Clean product launch: white, near-black type, one blue action colour, big quiet headlines, system font.',
    colors: { bg: '#FFFFFF', ink: '#1D1D1F', text: '#424245', muted: '#6E6E73', panel: '#F5F5F7', border: '#D2D2D7', line: '#E8E8ED', accent: '#0071E3', buttonBg: '#0071E3', buttonText: '#FFFFFF', footerBg: '#F5F5F7', footerText: '#1D1D1F', footerMuted: '#6E6E73' },
    accents: ['#0071E3', '#30A46C', '#E5484D'],
    fonts: { heading: { fallback: SYSTEM_SANS }, body: { fallback: BODY_SANS } },
    radius: { card: 18, image: 24, button: 980 },
    style: { headWeight: 600, headTrack: -0.03, labelCase: 'none' },
    hints: { header: 'center', hero: 'center', eyebrow: 'text', stats: 'rule', footer: 'plain', density: 1.2, scale: 1.1 },
  },
  midnight: {
    label: 'Dark and modern: near-black page, soft violet accent, rounded panels.',
    colors: { bg: '#0A0A0F', ink: '#F5F5F7', text: '#C7C7D1', muted: '#8E8E9A', panel: '#16161D', border: '#2A2A35', line: '#22222C', accent: '#6D4AFF', buttonBg: '#6D4AFF', buttonText: '#FFFFFF', footerBg: '#000000', footerText: '#F5F5F7', footerMuted: '#8E8E9A' },
    accents: ['#6D4AFF', '#22D3EE', '#F472B6'],
    fonts: { heading: { fallback: SYSTEM_SANS }, body: { fallback: BODY_SANS } },
    radius: { card: 14, image: 20, button: 12 },
    style: { headWeight: 600, headTrack: -0.025 },
    hints: { hero: 'left', stats: 'tiles', cards: 'filled', offer: 'outline', footer: 'card' },
  },
  editorial: {
    label: 'Magazine: warm paper, black serif headlines, spaced capitals for labels, square corners.',
    colors: { bg: '#F6F1E7', ink: '#1B1B1B', text: '#3A3A3A', muted: '#77705F', panel: '#EBE3D2', border: '#D8CEB8', line: '#D8CEB8', accent: '#B4432C', buttonBg: '#1B1B1B', buttonText: '#F6F1E7', footerBg: '#1B1B1B', footerText: '#F6F1E7', footerMuted: '#B8B09C' },
    accents: ['#B4432C', '#1F5C4A', '#2F4B8C'],
    fonts: { heading: { fallback: GEORGIA }, body: { fallback: GEORGIA } },
    radius: { card: 0, image: 0, button: 0 },
    style: { labelCase: 'uppercase', headTrack: -0.015 },
    hints: { header: 'center', hero: 'left', eyebrow: 'text', steps: 'numerals', cards: 'plain', footer: 'plain', signoff: 'plain' },
  },
  bold: {
    label: 'Loud and graphic: yellow canvas, white card, red-orange colour block, heavy capitals, square buttons.',
    colors: { bg: '#FFFFFF', page: '#FFE14A', ink: '#111111', text: '#2B2B2B', muted: '#5C5C5C', panel: '#F2F2F2', border: '#111111', line: '#DDDDDD', accent: '#FF4D2E', buttonBg: '#111111', buttonText: '#FFFFFF', footerBg: '#111111', footerText: '#FFFFFF', footerMuted: '#BDBDBD' },
    accents: ['#FF4D2E', '#2D6CDF', '#11A36A'],
    fonts: { heading: { fallback: HEAVY }, body: { fallback: BODY_SANS } },
    radius: { card: 0, image: 0, button: 0 },
    style: { headWeight: 900, headCase: 'uppercase', headTrack: 0, headScale: 0.82, labelCase: 'uppercase', buttonCase: 'uppercase', buttonWeight: 700, frame: 'card' },
    hints: { header: 'center', hero: 'block', eyebrow: 'text', stats: 'tiles', steps: 'numerals', offer: 'ink', closing: 'band', footer: 'card' },
  },
  pastel: {
    label: 'Soft and friendly: lilac canvas, cream card, plum type, very round shapes.',
    colors: { bg: '#FFF8F5', page: '#EEE1FF', ink: '#3B2A4D', text: '#5B4A6B', muted: '#85758F', panel: '#F6EAFB', border: '#E3D2EF', line: '#EBDDF3', accent: '#7A4DD8', buttonBg: '#7A4DD8', buttonText: '#FFFFFF', footerBg: '#3B2A4D', footerText: '#FFF8F5', footerMuted: '#CBB9DA' },
    accents: ['#7A4DD8', '#E0559C', '#2E9E8F'],
    fonts: { heading: { fallback: ROUND }, body: { fallback: ROUND } },
    radius: { card: 24, image: 28, button: 64 },
    style: { headWeight: 700, headTrack: -0.02, frame: 'card' },
    hints: { hero: 'panel', eyebrow: 'pill', stats: 'tiles', steps: 'circles', cards: 'filled', offer: 'panel', closing: 'panel' },
  },
  festive: {
    label: 'Christmas and winter holidays: deep green canvas, cream card, berry red, snowflake ornaments.',
    colors: { bg: '#FFFAF0', page: '#12372A', ink: '#12372A', text: '#35493F', muted: '#66796E', panel: '#F4E9D4', border: '#E2D3B5', line: '#E8DCC2', accent: '#B3122B', buttonBg: '#B3122B', buttonText: '#FFFFFF', footerBg: '#12372A', footerText: '#FFFAF0', footerMuted: '#B9CBBF' },
    accents: ['#B3122B', '#8E1B3A', '#A4161A'],
    fonts: { googleCss: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap', heading: { family: 'Playfair Display', fallback: GEORGIA }, body: { fallback: GEORGIA } },
    radius: { card: 12, image: 16, button: 64 },
    style: { headWeight: 700, headTrack: -0.01, frame: 'card', ornament: '\u2744' },
    hints: { header: 'center', hero: 'center', eyebrow: 'text', stats: 'tiles', cards: 'filled', offer: 'ink', closing: 'center', footer: 'card' },
  },
  spooky: {
    label: 'Halloween: black page, pumpkin orange, bruised purple panels, gothic serif headlines.',
    colors: { bg: '#0E0A14', ink: '#FFF4E6', text: '#D9CBE0', muted: '#A692B5', panel: '#1C1426', border: '#3A2A4D', line: '#2A1E38', accent: '#FF7A18', buttonBg: '#FF7A18', buttonText: '#1A0F00', footerBg: '#000000', footerText: '#FFF4E6', footerMuted: '#A692B5' },
    accents: ['#FF7A18', '#7C3AED', '#84CC16'],
    fonts: { googleCss: 'https://fonts.googleapis.com/css2?family=Creepster&display=swap', heading: { family: 'Creepster', fallback: PALATINO }, body: { fallback: GEORGIA } },
    radius: { card: 14, image: 18, button: 64 },
    style: { headWeight: 700, headTrack: 0.01, headScale: 1.05, ornament: '\uD83C\uDF83' },
    hints: { header: 'center', hero: 'center', eyebrow: 'text', stats: 'tiles', steps: 'numerals', cards: 'filled', offer: 'outline', closing: 'panel', footer: 'card' },
  },
  party: {
    label: 'Fun and loud: blue canvas, cream card, clown red and sunshine yellow, chunky rounded type.',
    colors: { bg: '#FFFDF5', page: '#1D4ED8', ink: '#1B1B3A', text: '#33335A', muted: '#66668A', panel: '#FFE98A', border: '#F3D95E', line: '#F5E6A3', accent: '#D62839', buttonBg: '#D62839', buttonText: '#FFFFFF', footerBg: '#1B1B3A', footerText: '#FFFDF5', footerMuted: '#B8B8D6' },
    accents: ['#D62839', '#1D4ED8', '#E8590C'],
    fonts: { googleCss: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@600&display=swap', heading: { family: 'Fredoka', fallback: ROUND }, body: { fallback: ROUND } },
    radius: { card: 22, image: 28, button: 64 },
    style: { headWeight: 800, headTrack: -0.01, frame: 'card', ornament: '\uD83C\uDF88' },
    hints: { header: 'center', hero: 'block', eyebrow: 'pill', stats: 'tiles', steps: 'circles', cards: 'filled', offer: 'ink', closing: 'band', footer: 'card' },
  },
  luxe: {
    label: 'Premium and quiet: black, champagne gold, thin spaced capitals, generous space.',
    colors: { bg: '#0C0C0C', ink: '#F2E9D8', text: '#CFC6B4', muted: '#9C927E', panel: '#171717', border: '#3A3326', line: '#2A2620', accent: '#C9A24B', buttonBg: '#C9A24B', buttonText: '#0C0C0C', footerBg: '#000000', footerText: '#F2E9D8', footerMuted: '#9C927E' },
    accents: ['#C9A24B', '#D4AF37', '#B8B8B8'],
    fonts: { googleCss: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&display=swap', heading: { family: 'Cormorant Garamond', fallback: GEORGIA }, body: { fallback: GEORGIA } },
    radius: { card: 0, image: 0, button: 0 },
    style: { headWeight: 500, headCase: 'uppercase', headTrack: 0.08, headScale: 0.78, labelCase: 'uppercase', buttonCase: 'uppercase' },
    hints: { header: 'center', hero: 'center', eyebrow: 'text', stats: 'rule', steps: 'rule', cards: 'plain', offer: 'outline', closing: 'center', footer: 'plain', density: 1.2 },
  },
  nature: {
    label: 'Calm and organic: sage and cream, forest green, soft rounded shapes, serif headlines.',
    colors: { bg: '#F4F1E8', ink: '#2B3A2E', text: '#46564A', muted: '#6F7C6B', panel: '#E4EAD8', border: '#D3DAC3', line: '#DCE2CD', accent: '#3F6B4B', buttonBg: '#3F6B4B', buttonText: '#FFFFFF', footerBg: '#2B3A2E', footerText: '#F4F1E8', footerMuted: '#B7C3B0' },
    accents: ['#3F6B4B', '#5C7C3A', '#2F6F6B'],
    fonts: { heading: { fallback: GEORGIA }, body: { fallback: BODY_SANS } },
    radius: { card: 20, image: 28, button: 64 },
    style: { headWeight: 400, headTrack: -0.02 },
    hints: { hero: 'panel', eyebrow: 'pill', stats: 'panel', steps: 'circles', cards: 'filled', offer: 'ink', closing: 'panel' },
  },
  retro: {
    label: 'Warm retro: cream card on a burnt-orange canvas, chunky serif, small rounded corners.',
    colors: { bg: '#FFF1DC', page: '#D9480F', ink: '#3A1F0B', text: '#5A3A22', muted: '#85634A', panel: '#FFD9A0', border: '#E8B877', line: '#F0C98E', accent: '#C2410C', buttonBg: '#3A1F0B', buttonText: '#FFF1DC', footerBg: '#3A1F0B', footerText: '#FFF1DC', footerMuted: '#D9BFA3' },
    accents: ['#C2410C', '#B45309', '#9D174D'],
    fonts: { heading: { fallback: GEORGIA }, body: { fallback: GEORGIA } },
    radius: { card: 6, image: 10, button: 6 },
    style: { headWeight: 700, headTrack: -0.015, frame: 'card' },
    hints: { header: 'center', hero: 'block', eyebrow: 'pill', stats: 'tiles', steps: 'numerals', cards: 'filled', offer: 'ink', closing: 'band' },
  },
  tech: {
    label: 'Developer and infrastructure: deep navy, mint accent, monospaced headlines.',
    colors: { bg: '#0B1020', ink: '#E6EDF7', text: '#B6C2D6', muted: '#7C8AA5', panel: '#121A30', border: '#24304D', line: '#1B2540', accent: '#22D3A6', buttonBg: '#22D3A6', buttonText: '#04130F', footerBg: '#070B16', footerText: '#E6EDF7', footerMuted: '#7C8AA5' },
    accents: ['#22D3A6', '#60A5FA', '#F59E0B'],
    fonts: { heading: { fallback: MONO }, body: { fallback: BODY_SANS } },
    radius: { card: 8, image: 12, button: 8 },
    style: { headWeight: 700, headTrack: -0.01, headScale: 0.9, labelCase: 'uppercase' },
    hints: { hero: 'left', eyebrow: 'text', stats: 'tiles', steps: 'rule', cards: 'filled', offer: 'outline', footer: 'card' },
  },
};

module.exports = { PRESETS, PRESET_NAMES: Object.keys(PRESETS) };
