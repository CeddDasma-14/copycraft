import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Image as KImage, Layer, Stage } from 'react-konva'
import type Konva from 'konva'
import type { Poster } from '../engine/layout'

interface Props { poster: Poster; stageRef: RefObject<Konva.Stage | null> }

/** Shows the poster at screen size; the layers stay at full 1080 px resolution for export. */
export function PosterStage({ poster, stageRef }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [avail, setAvail] = useState({ w: 0, h: 0 })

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

  return (
    <div ref={box} className="stage-box">
      {dw > 0 && (
        <div className="poster" style={{ width: dw }}>
          <Stage ref={stageRef} width={dw} height={Math.round(poster.H * s)} scaleX={s} scaleY={s} aria-label="Poster preview">
            <Layer listening={false}>
              {poster.elements.map(el => (
                <KImage
                  key={el.id}
                  image={el.image}
                  x={el.x} y={el.y}
                  offsetX={el.offsetX} offsetY={el.offsetY}
                  rotation={el.rotation}
                  shadowEnabled={!!el.shadow}
                  shadowColor={el.shadow?.color}
                  shadowBlur={el.shadow?.blur}
                  shadowOffsetX={el.shadow?.x}
                  shadowOffsetY={el.shadow?.y}
                />
              ))}
            </Layer>
          </Stage>
        </div>
      )}
    </div>
  )
}
