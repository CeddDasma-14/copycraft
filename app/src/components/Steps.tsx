// The guided flow: Reference → Product → Explore → Design → Export. Any step can be opened at any time.

export const STEPS = [
  { key: 'reference', name: 'Reference', hint: 'Upload a poster whose style you like.' },
  { key: 'product', name: 'Product', hint: 'Add your product photo and cut it out.' },
  { key: 'explore', name: 'Choose', hint: 'Pick one of three designs made from your reference.' },
  { key: 'design', name: 'Design', hint: 'Fine-tune colours, text, layout and brand.' },
  { key: 'export', name: 'Export', hint: 'Download PNG, JPG or PDF in any size.' },
] as const
export type StepKey = typeof STEPS[number]['key']

const STORAGE_KEY = 'psc:step'

/** The last step this viewer had open (a per-browser convenience; falls back to the first step). */
export function loadStep(): StepKey {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return STEPS.some(x => x.key === s) ? (s as StepKey) : 'reference'
  } catch {
    return 'reference'
  }
}

export function saveStep(s: StepKey) {
  try { localStorage.setItem(STORAGE_KEY, s) } catch { /* storage blocked: the step just isn't remembered */ }
}

/** Numbered step tabs at the top of the controls. */
export function Steps({ step, onStep }: { step: StepKey; onStep: (s: StepKey) => void }) {
  const at = STEPS.findIndex(s => s.key === step)
  return (
    <nav className="steps" aria-label="Steps">
      <ol>
        {STEPS.map((s, i) => (
          <li key={s.key}>
            <button className={[i === at && 'on', i < at && 'done'].filter(Boolean).join(' ') || undefined}
              aria-current={i === at ? 'step' : undefined} onClick={() => onStep(s.key)}>
              <span className="num">{i + 1}</span><span className="sname">{s.name}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="hint">{STEPS[at].hint}</p>
    </nav>
  )
}

/** Back / Next buttons at the end of a step. */
export function StepNav({ step, onStep }: { step: StepKey; onStep: (s: StepKey) => void }) {
  const at = STEPS.findIndex(s => s.key === step), prev = STEPS[at - 1], next = STEPS[at + 1]
  return (
    <div className="stepnav">
      {prev ? <button onClick={() => onStep(prev.key)}>← {prev.name}</button> : <span />}
      {next && <button className="pri" onClick={() => onStep(next.key)}>Next: {next.name} →</button>}
    </div>
  )
}
