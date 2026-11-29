// Style data ported from the prototype (poster-copier.html). Values match plan §8.

/** Built-in fonts: [headline weight, CSS family]. All load from Google Fonts, only when first used. */
export const FONTS = {
  Anton: [400, 'Anton'],
  'Bebas Neue': [400, "'Bebas Neue'"],
  Oswald: [700, 'Oswald'],
  'Archivo Black': [400, "'Archivo Black'"],
  Montserrat: [800, 'Montserrat'],
  Poppins: [700, 'Poppins'],
  Inter: [800, 'Inter'],
  'Playfair Display': [700, "'Playfair Display'"],
  'DM Serif Display': [400, "'DM Serif Display'"],
  'Cormorant Garamond': [600, "'Cormorant Garamond'"],
  'Abril Fatface': [400, "'Abril Fatface'"],
  Lobster: [400, 'Lobster'],
  Pacifico: [400, 'Pacifico'],
  Caveat: [700, 'Caveat'],
} as const satisfies Record<string, readonly [number, string]>
export type FontKey = keyof typeof FONTS

/** Weight used for small text (tagline, kicker, price currency) in each built-in font. */
const BODY_WEIGHT: Partial<Record<FontKey, number>> = {
  Inter: 600, Montserrat: 600, Poppins: 600, Oswald: 600, 'Playfair Display': 600, 'Cormorant Garamond': 600, Caveat: 600,
}

/** Fonts the user uploaded this session (name → CSS family), registered by the font loader. */
export const customFonts: Record<string, readonly [number, string]> = {}

/** [weight, CSS family] for any font name, built-in or uploaded; unknown names fall back to Anton. */
export function fontSpec(name: string): readonly [number, string] {
  return (FONTS as Record<string, readonly [number, string]>)[name] ?? customFonts[name] ?? FONTS.Anton
}

/** CSS font for small text in the chosen body font (weight can be forced, e.g. 700 for the price currency). */
export function bodyFont(name: string, px: number, weight?: number): string {
  const [, family] = fontSpec(name)
  return `${weight ?? BODY_WEIGHT[name as FontKey] ?? 400} ${px}px ${family}, sans-serif`
}

export const allFontNames = () => [...Object.keys(FONTS), ...Object.keys(customFonts)]

/** Poster layouts. Every layout is built from the same parts; the description is also what Claude chooses from. */
export const LAYOUTS = {
  hero: { name: 'Type behind', use: 'Bold product ads', desc: 'giant two-line headline filling the frame behind a tilted product, fruit garnish floating around' },
  strip: { name: 'Torn strip', use: 'Fresh, playful promos', desc: 'upright centred product with a torn paper strip across the middle revealing fruit or colour, textured paper background, small title on top' },
  split: { name: 'Split panel', use: 'Product + key details', desc: 'solid colour panel on the left with stacked headline, tagline and price; product on the right' },
  stage: { name: 'Stage', use: 'Hero product shots', desc: 'product standing on a round podium with a large circle behind it, headline on top' },
  frame: { name: 'Framed card', use: 'Clean social posts', desc: 'elegant bordered card on a paper background, serif title at the top, product centred, thin rules, minimal decoration' },
  diagonal: { name: 'Diagonal band', use: 'Energetic promos', desc: 'bold diagonal colour band carrying the headline, product overlapping it, starburst price' },
  minimal: { name: 'Minimal', use: 'Calm, premium brands', desc: 'lots of empty space, small title top-left with a thin rule, product off-centre with a floor shadow' },
  stack: { name: 'Bold stack', use: 'Loud announcements', desc: 'big stacked headline across the top, large product below, halftone dots, starburst price' },
  thumb: { name: 'Thumbnail', use: 'YouTube & video covers', desc: 'YouTube-style: huge outlined headline on the left, big product on the right with a spotlight, an arrow pointing at it (best at 16:9)' },
  sale: { name: 'Sale banner', use: 'Discounts & sales', desc: 'promo/sale: colour band with a big SALE word, giant discount starburst, crossed-out old price next to the new price, dates strip at the bottom' },
  quote: { name: 'Quote card', use: 'Quotes & announcements', desc: 'announcement or quote: large quotation marks, a wrapped quote in the middle, the author underneath, small product in a corner' },
  spotlight: { name: 'Centre spotlight', use: 'Product launches', desc: 'large product centred in a soft spotlight, price badge beside it, a bold headline across the bottom' },
  swoosh: { name: 'Swoosh', use: 'Food & menu promos', desc: 'small kicker and a huge headline at the top, a sweeping diagonal colour swoosh behind a large centred product, price badge bottom right' },
} as const
export type LayoutKey = keyof typeof LAYOUTS

export const BG_STYLES = { radial: 'Soft glow', linear: 'Gradient', solid: 'Solid' } as const
export const TEXTURES = { none: 'None', paper: 'Paper', grain: 'Film grain', dots: 'Halftone dots', lines: 'Fine lines' } as const
export const SHADOWS = { soft: 'Soft drop shadow', long: 'Long shadow', floor: 'Floor shadow', none: 'No shadow' } as const
export const BADGES = { circle: 'Circle', burst: 'Starburst', tag: 'Tag' } as const
/** Layer blend modes (canvas names → plain names), as in Photoshop's Layers panel. */
export const BLENDS = {
  'source-over': 'Normal', multiply: 'Multiply', screen: 'Screen', overlay: 'Overlay', 'soft-light': 'Soft light', 'hard-light': 'Hard light',
  darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'Colour dodge', 'color-burn': 'Colour burn', difference: 'Difference', hue: 'Hue', color: 'Colour', luminosity: 'Luminosity',
} as const
export const TEXT_SHADOWS = { none: 'None', soft: 'Soft', hard: 'Hard (offset)', long: 'Long (3D)' } as const
export const ACCENTS = { sparkles: 'Sparkles', dots: 'Dot pattern', rings: 'Rings', confetti: 'Confetti' } as const
export type AccentKey = keyof typeof ACCENTS

export interface CitrusColors { rind: string; pith: string; flesh: string; light: string }
export type Fruit = { n: string } & Partial<CitrusColors>

export const FR = {
  lemon: { n: 'Lemon', rind: '#f2cc0c', pith: '#fff6d2', flesh: '#f7d42e', light: '#fff2a3' },
  lime: { n: 'Lime', rind: '#4f9a1a', pith: '#eef7c9', flesh: '#9fd43c', light: '#e4f6a0' },
  calamansi: { n: 'Calamansi', rind: '#6f9d1e', pith: '#fff1c9', flesh: '#f6a81d', light: '#ffd77a' },
  orange: { n: 'Orange', rind: '#f08a12', pith: '#fff0d6', flesh: '#f7a21f', light: '#ffd38a' },
  grapefruit: { n: 'Grapefruit', rind: '#f3a85c', pith: '#fff0e6', flesh: '#ef5b5b', light: '#ffb3a8' },
  blood: { n: 'Blood orange', rind: '#d9661c', pith: '#fbe9dc', flesh: '#a3122a', light: '#e85a5a' },
  strawberry: { n: 'Strawberry' },
  grape: { n: 'Grape' },
  none: { n: 'None' },
} as const satisfies Record<string, Fruit>
export type FruitKey = keyof typeof FR

/** Decorations for any product, drawn by code in the poster's colours (fruit stays available for food and drinks). */
export const SHAPES = {
  circles: 'Circles', rings: 'Rings', blobs: 'Blobs', stars: 'Sparkles', triangles: 'Triangles', squiggles: 'Squiggles',
  leaves: 'Leaves', flowers: 'Flowers', hearts: 'Hearts', bubbles: 'Bubbles',
} as const
export type ShapeKey = keyof typeof SHAPES
export type DecorKey = FruitKey | ShapeKey
export const isFruit = (k: DecorKey): k is FruitKey => k in FR
export const decorName = (k: DecorKey) => (isFruit(k) ? FR[k].n : SHAPES[k])
/** How the decoration lists are grouped in the editor. */
export const DECOR_GROUPS: { name: string; keys: DecorKey[] }[] = [
  { name: 'Shapes', keys: ['circles', 'rings', 'blobs', 'stars', 'triangles', 'squiggles'] },
  { name: 'Nature', keys: ['leaves', 'flowers'] },
  { name: 'Fun', keys: ['hearts', 'bubbles'] },
  { name: 'Fruit (food and drinks)', keys: ['lemon', 'lime', 'calamansi', 'orange', 'grapefruit', 'blood', 'strawberry', 'grape'] },
]

/** Colour themes for any product. Unlike the drink flavours they only change colours, never the text. */
export const THEMES = {
  clean: { n: 'Clean white', bg: '#f5f5f2', bg2: '#ffffff', head: '#1c1c1c', badge: '#1c1c1c', badgeText: '#ffffff' },
  black: { n: 'Bold black', bg: '#111111', bg2: '#3a3a3a', head: '#ffffff', badge: '#ffd400', badgeText: '#111111' },
  ocean: { n: 'Ocean blue', bg: '#0f3b66', bg2: '#2f7fc1', head: '#ffffff', badge: '#5ad1e6', badgeText: '#0b2a47' },
  sunset: { n: 'Sunset', bg: '#ff7a45', bg2: '#ffc15e', head: '#3a0f2e', badge: '#3a0f2e', badgeText: '#ffffff' },
  pastel: { n: 'Pastel', bg: '#f6e6ef', bg2: '#ffffff', head: '#7a5a9c', badge: '#9ad3c6', badgeText: '#2f2340' },
  luxury: { n: 'Luxury (black + gold)', bg: '#0e0e0e', bg2: '#2a2418', head: '#d4af37', badge: '#d4af37', badgeText: '#0e0e0e' },
  forest: { n: 'Forest green', bg: '#1f3d2b', bg2: '#3d6b4c', head: '#f1ead8', badge: '#c9a24a', badgeText: '#1f3d2b' },
  street: { n: 'Street (yellow + black)', bg: '#ffd400', bg2: '#fff3a0', head: '#111111', badge: '#111111', badgeText: '#ffd400' },
} as const
export type ThemeKey = keyof typeof THEMES

/** What the product is: picks decorations that suit it (fruit for food, shapes and sparkles for sneakers…). */
export const PRODUCT_TYPES = {
  food: { n: 'Food & drink', slice: 'lime', corner: 'lemon', mint: true },
  fashion: { n: 'Fashion & shoes', slice: 'stars', corner: 'circles', mint: false },
  beauty: { n: 'Beauty & skincare', slice: 'flowers', corner: 'blobs', mint: false },
  tech: { n: 'Tech & gadgets', slice: 'rings', corner: 'circles', mint: false },
  home: { n: 'Home & living', slice: 'leaves', corner: 'blobs', mint: false },
  other: { n: 'Something else', slice: 'stars', corner: 'blobs', mint: false },
} as const satisfies Record<string, { n: string; slice: DecorKey; corner: DecorKey; mint: boolean }>
export type ProductType = keyof typeof PRODUCT_TYPES

export type Ratio = '4:5' | '1:1' | '9:16' | '16:9'
export const RATIOS: Record<Ratio, string> = { '4:5': '4:5 feed post', '1:1': '1:1 square', '9:16': '9:16 story', '16:9': '16:9 thumbnail / banner' }

export interface Style {
  brand: string
  flavorName: string
  flavor: FlavorKey
  /** A general colour theme, or '' while a drink flavour sets the colours. */
  theme: ThemeKey | ''
  productType: ProductType
  slice: DecorKey
  corner: DecorKey
  bg: string
  head: string
  canTop: string
  canBot: string
  badge: string
  badgeText: string
  h1: string
  h2: string
  /** Headline font (built-in or uploaded). */
  font: string
  /** Font for small text: tagline, kicker, currency. */
  bodyFont: string
  headCase: 'upper' | 'asis'
  layout: LayoutKey
  /** Second background colour (glow centre, gradient end, paper card). */
  bg2: string
  bgStyle: keyof typeof BG_STYLES
  texture: keyof typeof TEXTURES
  productShadow: keyof typeof SHADOWS
  badgeShape: keyof typeof BADGES
  accents: AccentKey[]
  cur: string
  price: string
  tagline: string
  /** Extra text used by the Sale and Quote layouts. */
  discount: string
  oldPrice: string
  dates: string
  quote: string
  author: string
  mark: string
  /** Show the brand kit logo instead of the text corner mark. */
  markLogo: boolean
  tilt: number
  scale: number
  droplets: boolean
  mint: boolean
  showSlices: boolean
  showCorners: boolean
  showBadge: boolean
  blurCorners: boolean
  ratio: Ratio
  rmbg: boolean
  tol: number
  /** Headline effects. Sizes are in pixels at 1080 width; 0 = off. */
  fxOutline: number
  fxOutlineColor: string
  fxShadow: keyof typeof TEXT_SHADOWS
  fxShadowColor: string
  fxGlow: number
  fxGlowColor: string
  fxGradient: boolean
  fxGradColor: string
  /** Product photo colour: colorize on/off, colour, strength (0–100), hue (±180°), saturation, brightness, contrast (±100). */
  pColorOn: boolean
  pColor: string
  pStrength: number
  pHue: number
  pSat: number
  pBright: number
  pContrast: number
  /** True while the built-in Fizzo sample is showing; without a product photo, false draws a placeholder instead of the sample can. */
  sample: boolean
  /** The style recipe shown in section 1 (from the template, Color Thief or Claude). */
  recipeTitle: string
  recipe: string[]
}

type FlavorFields = 'bg' | 'head' | 'canTop' | 'canBot' | 'badge' | 'badgeText' | 'slice' | 'corner' | 'h1' | 'flavorName'
export type FlavorPreset = { n: string } & Pick<Style, FlavorFields>

export const FL = {
  lemonlime: { n: 'Lemon-lime', bg: '#e8e7e0', head: '#1f8a3c', canTop: '#1d3f8f', canBot: '#1f9a3e', badge: '#1d2f7a', badgeText: '#ffffff', slice: 'lime', corner: 'lemon', h1: 'FRESH', flavorName: 'Lemon-Lime' },
  calamansi: { n: 'Calamansi', bg: '#eef0e2', head: '#3f7f1a', canTop: '#2f6b14', canBot: '#f2b51c', badge: '#2f6b14', badgeText: '#ffffff', slice: 'calamansi', corner: 'calamansi', h1: 'TANGY', flavorName: 'Calamansi' },
  orange: { n: 'Orange', bg: '#f3ebe0', head: '#ec7410', canTop: '#d9430e', canBot: '#f6a21a', badge: '#7a2a0a', badgeText: '#ffffff', slice: 'orange', corner: 'orange', h1: 'ZESTY', flavorName: 'Orange' },
  lemon: { n: 'Lemon', bg: '#f4f0dc', head: '#d9a400', canTop: '#c98a00', canBot: '#f6d21c', badge: '#1f6b3a', badgeText: '#ffffff', slice: 'lemon', corner: 'lemon', h1: 'SUNNY', flavorName: 'Lemon' },
  grapefruit: { n: 'Pink grapefruit', bg: '#f4e6e3', head: '#de4a66', canTop: '#b8264a', canBot: '#f39a7a', badge: '#5a1430', badgeText: '#ffffff', slice: 'grapefruit', corner: 'grapefruit', h1: 'PINK', flavorName: 'Grapefruit' },
  blood: { n: 'Blood orange', bg: '#f2e4dc', head: '#b3202e', canTop: '#6e0f1c', canBot: '#e2551f', badge: '#2b0a10', badgeText: '#ffffff', slice: 'blood', corner: 'orange', h1: 'BOLD', flavorName: 'Blood Orange' },
  strawberry: { n: 'Strawberry', bg: '#f6e9ec', head: '#d91e3c', canTop: '#8f0f2a', canBot: '#ef3b55', badge: '#2f6b2a', badgeText: '#ffffff', slice: 'strawberry', corner: 'strawberry', h1: 'BERRY', flavorName: 'Strawberry' },
  grape: { n: 'Grape', bg: '#ece8f2', head: '#6b2fa3', canTop: '#2c1458', canBot: '#8a3fc4', badge: '#2c1458', badgeText: '#ffffff', slice: 'grape', corner: 'grape', h1: 'GRAPE', flavorName: 'Grape' },
} as const satisfies Record<string, FlavorPreset>
export type FlavorKey = keyof typeof FL

const BASE = {
  brand: 'Fizzo', h2: 'Fizzo', font: 'Anton', cur: '₱', price: '35.00', tagline: 'Ice cold. Locally made.', mark: 'FZ', markLogo: false,
  discount: '30% OFF', oldPrice: '50.00', dates: 'This weekend only', quote: 'Good things come in cold cans.', author: 'The Fizzo team',
  tilt: -10, scale: 100, droplets: true, mint: true, showSlices: true, showCorners: true, showBadge: true, blurCorners: true,
  ratio: '4:5', rmbg: false, tol: 30,
  bodyFont: 'Inter', headCase: 'upper', layout: 'hero', bg2: '#ffffff', bgStyle: 'radial', texture: 'none',
  productShadow: 'soft', badgeShape: 'circle',
  pColorOn: false, pColor: '#d6334a', pStrength: 85, pHue: 0, pSat: 0, pBright: 0, pContrast: 0,
  fxOutline: 0, fxOutlineColor: '#ffffff', fxShadow: 'none', fxShadowColor: '#000000', fxGlow: 0, fxGlowColor: '#ffffff',
  fxGradient: false, fxGradColor: '#f39c1f', sample: true, theme: '', productType: 'food',
} as const satisfies Partial<Style>

export function flavorFields(k: FlavorKey): Pick<Style, FlavorFields | 'flavor'> {
  const { n: _n, ...fields } = FL[k]
  return { ...fields, flavor: k }
}

export const defaultStyle = (ratio: Ratio = '4:5'): Style =>
  ({ ...BASE, ...flavorFields('lemonlime'), ratio, recipeTitle: RECIPE_TITLE, recipe: RECIPE, accents: [] })

/** "Start fresh": neutral placeholders instead of the soda sample; layout, size and fonts stay. */
export const FRESH: Partial<Style> = {
  sample: false, brand: 'Your brand', h1: 'YOUR', h2: 'HEADLINE', flavorName: '', tagline: 'Your tagline goes here', mark: 'LOGO', price: '0.00',
  quote: 'Your quote goes here.', author: 'Your name', bg: '#f1f0ec', bg2: '#ffffff', head: '#222222', badge: '#222222', badgeText: '#ffffff',
  droplets: false, mint: false, showSlices: false, showCorners: false, recipeTitle: '', recipe: [],
}

export const RECIPE_TITLE = 'Style recipe: fresh soda poster'
export const RECIPE = [
  'Layout: giant two-line condensed headline fills the frame; product overlaps it at center',
  'Product: tilted about 10°, crisp, covered in cold condensation droplets',
  'Garnish: citrus wedges floating in front, mint sprigs tucked behind the product',
  'Depth: oversized blurred citrus cropped at opposite corners',
  'Color: warm off-white ground, brand-color type, one deep accent for the price',
  'Lighting: soft bright studio light from the upper left, glossy highlights, soft drop shadow',
  'Price: solid circle badge with bold numerals',
  'Brand mark: small logo at the bottom right',
  'Mood: fresh, cold, clean, commercial',
]
