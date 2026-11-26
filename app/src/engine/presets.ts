// Style data ported from the prototype (poster-copier.html). Values match plan §8.

export const FONTS = {
  Anton: [400, 'Anton'],
  'Bebas Neue': [400, "'Bebas Neue'"],
  Oswald: [700, 'Oswald'],
  'Archivo Black': [400, "'Archivo Black'"],
} as const satisfies Record<string, readonly [number, string]>
export type FontKey = keyof typeof FONTS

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

export type Ratio = '4:5' | '1:1' | '9:16'
export const RATIOS: Record<Ratio, string> = { '4:5': '4:5 feed post', '1:1': '1:1 square', '9:16': '9:16 story' }

export interface Style {
  brand: string
  flavorName: string
  flavor: FlavorKey
  slice: FruitKey
  corner: FruitKey
  bg: string
  head: string
  canTop: string
  canBot: string
  badge: string
  badgeText: string
  h1: string
  h2: string
  font: FontKey
  cur: string
  price: string
  tagline: string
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
  tilt: -10, scale: 100, droplets: true, mint: true, showSlices: true, showCorners: true, showBadge: true, blurCorners: true,
  ratio: '4:5', rmbg: false, tol: 30,
} as const satisfies Partial<Style>

export function flavorFields(k: FlavorKey): Pick<Style, FlavorFields | 'flavor'> {
  const { n: _n, ...fields } = FL[k]
  return { ...fields, flavor: k }
}

export const defaultStyle = (ratio: Ratio = '4:5'): Style =>
  ({ ...BASE, ...flavorFields('lemonlime'), ratio, recipeTitle: RECIPE_TITLE, recipe: RECIPE })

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
