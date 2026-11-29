import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Image as KImage, Layer, Stage, Transformer } from 'react-konva'
import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { hitVisiblePixels } from '../engine/hit'
import type { PlacedElement, Poster, TextField } from '../engine/layout'
import type { Style } from '../engine/presets'
import { usePoster } from '../store'

interface Props { poster: Poster; placed: PlacedElement[]; stageRef: RefObject<Konva.Stage | null> }

const FIELD_LABEL: Record<TextField, string> = { h1: 'Headline line 1', h2: 'Headline line 2', mark: 'Corner mark', tagline: 'Tagline', price: 'Price', discount: 'Discount', oldPrice: 'Old price', dates: 'Dates', quote: 'Quote', author: 'Quote author' }

interface Editing { field: TextField; original: Style[TextField]; x: number; y: number; w: number }

/** Shows the poster at screen size and lets the user move, resize, rotate and retype its layers. The layers stay at full 1080 px resolution for export. */
export function PosterStage({ poster, placed, stageRef }: Props) {
  const box = useRef<HTMLDivElement>(null), trRef = useRef<Konva.Transformer>(null), inputRef = useRef<HTMLInputElement>(null)
  const [avail, setAvail] = useState({ w: 0, h: 0 })
  const [editing, setEditing] = useState<Editing | null>(null)
  const style = usePoster(s => s.style), set = usePoster(s => s.set)
  const selected = usePoster(s => s.selected), select = usePoster(s => s.select), setTransform = usePoster(s => s.setTransform)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const narrow = window.matchMedia('(max-width: 820px)').matches
      setAvail({ w: el.clientWidth, h: narrow ? Infinity : window.innerHeight - 130 })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [])

  const dw = Math.floor(Math.min(avail.w, avail.h * poster.W / poster.H))
  const s = dw / poster.W

  // Attach the resize/rotate handles to the selected layer (never to a hidden or locked one).
  useEffect(() => {
    const tr = trRef.current, st = stageRef.current
    if (!tr || !st) return
    const el = placed.find(e => e.id === selected)
    const node = el && !el.hidden && !el.locked ? st.findOne('#' + el.id) : undefined
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selected, placed, dw, stageRef])

  // Focus the text box one frame later: the double-click's own mouse handling would otherwise take focus back and close it.
  const isEditing = !!editing
  useEffect(() => {
    if (!isEditing) return
    const f = requestAnimationFrame(() => { inputRef.current?.focus(); inputRef.current?.select() })
    return () => cancelAnimationFrame(f)
  }, [isEditing])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !editing) select(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing, select])

  // Store where the user put the layer, relative to its template position.
  const commit = (id: string, node: Konva.Node) => {
    const base = poster.elements.find(e => e.id === id)
    if (!base) return
    setTransform(id, {
      dx: (node.x() - base.x) / poster.W,
      dy: (node.y() - base.y) / poster.H,
      rotation: node.rotation() - base.rotation,
      scaleX: node.scaleX(),
      scaleY: node.scaleY(),
    })
  }

  const startEdit = (field: TextField | undefined, node: Konva.Node) => {
    if (!field) return
    const r = node.getClientRect()
    select(null)
    setEditing({ field, original: style[field], x: r.x + r.width / 2, y: r.y + r.height / 2, w: Math.min(Math.max(r.width, 160), dw - 16) })
  }

  const onStageDown = (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (e.target === e.target.getStage()) select(null)
  }

  return (
    <div ref={box} className="stage-box">
      {dw > 0 && (
        <div className="poster" style={{ width: dw }}>
          <Stage ref={stageRef} width={dw} height={Math.round(poster.H * s)} scaleX={s} scaleY={s}
            onMouseDown={onStageDown} onTouchStart={onStageDown} aria-label="Poster editor">
            <Layer>
              {placed.map(el => (
                <KImage
                  key={el.id}
                  id={el.id}
                  image={el.image}
                  width={el.width} height={el.height}
                  x={el.x} y={el.y}
                  offsetX={el.offsetX} offsetY={el.offsetY}
                  rotation={el.rotation}
                  scaleX={el.scaleX} scaleY={el.scaleY}
                  visible={!el.hidden}
                  opacity={el.opacity}
                  globalCompositeOperation={el.blend}
                  listening={!el.locked}
                  draggable={!el.locked}
                  shadowEnabled={!!el.shadow}
                  shadowColor={el.shadow?.color}
                  shadowBlur={el.shadow?.blur}
                  shadowOffsetX={el.shadow?.x}
                  shadowOffsetY={el.shadow?.y}
                  // Text is picked anywhere in its box (like any editor); pictures only on their visible pixels.
                  hitFunc={el.field ? undefined : (ctx, shape) => hitVisiblePixels(ctx, shape, el.image)}
                  onMouseDown={() => select(el.id)}
                  onTouchStart={() => select(el.id)}
                  onDragEnd={e => commit(el.id, e.target)}
                  onTransformEnd={e => commit(el.id, e.target)}
                  onDblClick={e => startEdit(el.field, e.target)}
                  onDblTap={e => startEdit(el.field, e.target)}
                />
              ))}
            </Layer>
            <Layer name="ui">
              <Transformer
                ref={trRef}
                anchorSize={14}
                anchorCornerRadius={7}
                borderStroke="#1d7f3a"
                anchorStroke="#1d7f3a"
                rotationSnaps={[0, 90, 180, 270]}
                rotationSnapTolerance={4}
                boundBoxFunc={(old, next) => (Math.abs(next.width) < 20 || Math.abs(next.height) < 20 ? old : next)}
              />
            </Layer>
          </Stage>
          {editing && (
            <input
              ref={inputRef}
              className="text-edit"
              aria-label={`Edit ${FIELD_LABEL[editing.field]}`}
              value={style[editing.field]}
              style={{ left: editing.x, top: editing.y, width: editing.w }}
              onChange={e => set(editing.field, e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') setEditing(null)
                if (e.key === 'Escape') { set(editing.field, editing.original); setEditing(null) }
              }}
              onBlur={() => setEditing(null)}
            />
          )}
        </div>
      )}
    </div>
  )
}
