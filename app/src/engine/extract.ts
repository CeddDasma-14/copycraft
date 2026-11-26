// Loaded only when the user presses "Extract style", so the Claude SDK never weighs down the first page load.
import Anthropic from '@anthropic-ai/sdk'
import { ctx, makeCanvas } from './draw/util'
import { RECIPE_SCHEMA } from './recipe'

const MODEL = 'claude-opus-5-5'
/** Longest side sent to Claude: plenty to read a poster's style, and keeps each request cheap. */
const SEND_MAX = 1024

function toJpegBase64(im: HTMLImageElement): string {
  const s = Math.min(1, SEND_MAX / Math.max(im.naturalWidth, im.naturalHeight))
  const cv = makeCanvas(im.naturalWidth * s, im.naturalHeight * s), c = ctx(cv)
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height) // transparent PNGs become white, not black
  c.drawImage(im, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', .85).split(',')[1]
}

const prompt = (brand: string) => `You are a design analyst. Look at the attached reference poster or photo and describe its visual style so it can be re-applied to a different drink product named "${brand}".
Fill every field:
- title: a 3-6 word name for this style.
- recipe: 6-10 short lines (max 14 words each) covering layout, colour palette, lighting, texture, typography, depth and mood. Start each with the element name and a colon.
- bg, head, canTop, canBot, badge, badgeText: hex colours "#rrggbb". bg = background, head = headline text, canTop/canBot = product colours that fit the palette, badge = accent badge, badgeText = text on the badge (must contrast with badge).
- slice, corner: the garnish closest to what the reference shows ("none" if there is no fruit).
- mint: true if leaves or herbs appear. droplets: true if there is condensation.
- tilt: product rotation in degrees from -30 to 30 (negative = top leans left).
- h1: one short uppercase mood word for the headline. Never a brand name from the reference.
- font: the listed font closest to the headline typeface.
Describe only the style. Do not copy the reference's brand, logo or wording.`

/** Plain-language message for anything that can go wrong talking to Claude. */
function explain(e: unknown): Error {
  if (e instanceof Anthropic.AuthenticationError) return new Error('That API key was not accepted. Check it and enter it again.')
  if (e instanceof Anthropic.PermissionDeniedError) return new Error('This API key is not allowed to use that model.')
  if (e instanceof Anthropic.RateLimitError) return new Error('Too many requests right now. Wait a minute and try again.')
  if (e instanceof Anthropic.BadRequestError) return new Error(`Claude could not take that request: ${e.message}`)
  if (e instanceof Anthropic.APIConnectionError) return new Error('Could not reach Claude. Check your internet connection.')
  if (e instanceof Anthropic.APIError) {
    return new Error(e.status === 529 || (e.status ?? 0) >= 500 ? 'Claude is busy right now. Try again in a moment.' : `Claude returned an error (${e.status}).`)
  }
  return e instanceof Error ? e : new Error(String(e))
}

/** Sends the reference to Claude and returns its (still untrusted) style reply. One request per call. */
export async function extractStyle(apiKey: string, image: HTMLImageElement, brand: string): Promise<unknown> {
  try {
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 90_000 })
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4096, // cost cap: a recipe is short, and low effort keeps thinking brief
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default', // if the model declines, the API retries on a fallback model inside the same call
      output_config: { effort: 'low', format: { type: 'json_schema', schema: RECIPE_SCHEMA } },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: toJpegBase64(image) } },
          { type: 'text', text: prompt(brand) },
        ],
      }],
    })
    if (res.stop_reason === 'refusal') throw new Error('Claude declined to read that image. Try another reference.')
    if (res.stop_reason === 'max_tokens') throw new Error('The style reply was cut short. Try again.')
    const text = res.content.find(b => b.type === 'text')
    if (!text || text.type !== 'text') throw new Error('Claude did not return a style.')
    try {
      return JSON.parse(text.text)
    } catch {
      throw new Error('The style reply was not readable. Try again.')
    }
  } catch (e) {
    throw explain(e)
  }
}
