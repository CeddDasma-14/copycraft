import { ACCENTS, BADGES, BG_STYLES, FONTS, FR, LAYOUTS, SHADOWS, TEXTURES, type AccentKey, type FontKey, type FruitKey, type LayoutKey, type Style } from './presets'
import { hex } from './draw/util'

/**
 * A style recipe (plan §8): what Color Thief or Claude read from a reference poster.
 * It only ever fills in style settings; it never draws anything itself.
 */
export interface Recipe { title?: string; lines?: string[]; style: Partial<Style>; /** Best layout first, then alternatives (Explore). */ layouts?: LayoutKey[] }

const FRUITS = Object.keys(FR) as FruitKey[]
const FONT_NAMES = Object.keys(FONTS) as FontKey[]
const LAYOUT_KEYS = Object.keys(LAYOUTS) as LayoutKey[]
const ACCENT_KEYS = Object.keys(ACCENTS) as AccentKey[]
const keysOf = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[]
const COLOR_KEYS = ['bg', 'head', 'canTop', 'canBot', 'badge', 'badgeText'] as const

/** JSON schema Claude must answer in (structured outputs). Ranges are enforced again in sanitizeRecipe. */
export const RECIPE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'recipe', 'layout', 'altLayouts', ...COLOR_KEYS, 'bg2', 'bgStyle', 'texture', 'slice', 'corner', 'mint', 'droplets', 'tilt', 'h1', 'font', 'bodyFont', 'headCase', 'productShadow', 'badgeShape', 'accents'],
  properties: {
    title: { type: 'string', description: '3-6 word name for this style' },
    recipe: { type: 'array', items: { type: 'string' }, description: '6-10 short lines, each "Element: description"' },
    ...Object.fromEntries(COLOR_KEYS.map(k => [k, { type: 'string', description: 'hex colour #rrggbb' }])),
    slice: { type: 'string', enum: FRUITS },
    corner: { type: 'string', enum: FRUITS },
    mint: { type: 'boolean' },
    droplets: { type: 'boolean' },
    tilt: { type: 'number', description: 'product rotation in degrees, -30 to 30; negative = top leans left' },
    h1: { type: 'string', description: 'one short uppercase mood word' },
    font: { type: 'string', enum: FONT_NAMES },
    layout: { type: 'string', enum: LAYOUT_KEYS },
    altLayouts: { type: 'array', items: { type: 'string', enum: LAYOUT_KEYS }, description: '3 other layouts that would also suit, best first' },
    bg2: { type: 'string', description: 'second background colour #rrggbb (glow centre, gradient end, card/paper colour)' },
    bgStyle: { type: 'string', enum: keysOf(BG_STYLES) },
    texture: { type: 'string', enum: keysOf(TEXTURES) },
    bodyFont: { type: 'string', enum: FONT_NAMES },
    headCase: { type: 'string', enum: ['upper', 'asis'] },
    productShadow: { type: 'string', enum: keysOf(SHADOWS) },
    badgeShape: { type: 'string', enum: keysOf(BADGES) },
    accents: { type: 'array', items: { type: 'string', enum: ACCENT_KEYS }, description: '0-2 decorative accents' },
  },
} as const

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const pick = <T extends string>(v: unknown, list: readonly T[]): T | undefined => (list.includes(v as T) ? (v as T) : undefined)

/** Treats a recipe from Claude (or any file) as untrusted: keeps only known fields with valid, clamped values. */
export function sanitizeRecipe(raw: unknown): Recipe {
  if (!raw || typeof raw !== 'object') throw new Error('The style reply was empty or not in the expected format.')
  const v = raw as Record<string, unknown>, style: Partial<Style> = {}
  for (const k of COLOR_KEYS) if (isHex(v[k])) style[k] = (v[k] as string).toLowerCase()
  const slice = pick(v.slice, FRUITS), corner = pick(v.corner, FRUITS), font = pick(v.font, FONT_NAMES)
  if (slice) style.slice = slice
  if (corner) style.corner = corner
  if (font) style.font = font
  if (typeof v.mint === 'boolean') style.mint = v.mint
  if (typeof v.droplets === 'boolean') style.droplets = v.droplets
  if (Number.isFinite(Number(v.tilt))) style.tilt = Math.max(-30, Math.min(30, Math.round(Number(v.tilt))))
  if (typeof v.h1 === 'string' && v.h1.trim()) style.h1 = v.h1.trim().slice(0, 14).toUpperCase()
  const lines = Array.isArray(v.recipe) ? v.recipe.filter((s): s is string => typeof s === 'string' && !!s.trim()).slice(0, 10).map(s => s.trim().slice(0, 140)) : []
  const title = typeof v.title === 'string' && v.title.trim() ? v.title.trim().slice(0, 60) : undefined
  if (title) style.recipeTitle = `Style recipe: ${title}`
  if (lines.length) style.recipe = lines
  if (isHex(v.bg2)) style.bg2 = (v.bg2 as string).toLowerCase()
  const bodyF = pick(v.bodyFont, FONT_NAMES), bgStyle = pick(v.bgStyle, keysOf(BG_STYLES)), tex = pick(v.texture, keysOf(TEXTURES))
  const headCase = pick(v.headCase, ['upper', 'asis'] as const), shadow = pick(v.productShadow, keysOf(SHADOWS)), badge = pick(v.badgeShape, keysOf(BADGES))
  if (bodyF) style.bodyFont = bodyF
  if (bgStyle) style.bgStyle = bgStyle
  if (tex) style.texture = tex
  if (headCase) style.headCase = headCase
  if (shadow) style.productShadow = shadow
  if (badge) style.badgeShape = badge
  if (Array.isArray(v.accents)) style.accents = [...new Set(v.accents.filter((a): a is AccentKey => ACCENT_KEYS.includes(a as AccentKey)))].slice(0, 2)
  const layout = pick(v.layout, LAYOUT_KEYS)
  const alts = Array.isArray(v.altLayouts) ? v.altLayouts.filter((l): l is LayoutKey => LAYOUT_KEYS.includes(l as LayoutKey)) : []
  const layouts = [...new Set([...(layout ? [layout] : []), ...alts])].slice(0, 4)
  if (layout) style.layout = layout
  return { title, lines, style, layouts }
}

// --- Colour helpers (hex in, hex out) ---
const toHex = (rgb: number[]) => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const mixHex = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)) }
const luminance = (h: string) => { const [r, g, b] = hex(h).map(v => v / 255); return .2126 * r + .7152 * g + .0722 * b }
function hsl(h: string) {
  const [r, g, b] = hex(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  return { l, s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)) }
}

/**
 * Turns a reference poster's palette (largest share first) into poster colours:
 * lightest → background, most vivid → headline and can, darkest → price badge.
 */
export function paletteToRecipe(colors: { hex: string; share: number }[]): Recipe {
  if (!colors.length) throw new Error('No colours were found in that image.')
  const info = colors.map(c => ({ ...c, ...hsl(c.hex) }))
  const bgC = [...info].sort((a, b) => b.l - a.l)[0]
  const bg = bgC.l > .8 ? bgC.hex : mixHex(bgC.hex, '#ffffff', .75)
  const rest = info.filter(c => c !== bgC)
  const vivid = rest.filter(c => c.l > .18 && c.l < .72).sort((a, b) => b.s * (.5 + b.share) - a.s * (.5 + a.share))
  const head = vivid[0]?.hex ?? mixHex(rest[0]?.hex ?? '#1f8a3c', '#000000', .3)
  const dark = rest.filter(c => c.hex !== head).sort((a, b) => a.l - b.l)[0]
  const badge = dark && dark.l < .35 ? dark.hex : mixHex(head, '#000000', .45)
  const canTop = vivid.find(c => c.hex !== head)?.hex ?? badge
  return {
    title: 'Colours from your reference',
    style: { bg, head, badge, badgeText: luminance(badge) < .45 ? '#ffffff' : '#1a1a1a', canTop, canBot: head },
  }
}
