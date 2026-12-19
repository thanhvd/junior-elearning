import { useState, type CSSProperties, type ReactNode } from 'react'
import type { Point } from '../content/types.ts'
import { minBoardWidth } from '../board.ts'
import { Icon } from './index.tsx'

export interface Target {
  id: string
  at: Point
  /** Screen-reader label; must not give the answer away. */
  label: string
  text?: string
  fill?: string
  caption?: string
  pill?: boolean
  /** Answered (a name or word is on it): green like the prototype's filled dot. */
  done?: boolean
  /** A dashed box around a thing to colour (PHASE-1 `.dot.truck`), not a round dot. */
  box?: boolean
  /** Holds the answer of the question on screen: a yellow ring (PHASE-1 `.dot.picked`). Not the right answer, just this question's. */
  current?: boolean
}
export interface Mark {
  at: Point
  text: string
  fill?: string
}
export interface Line {
  from: Point
  to: Point
}

const pos = ([x, y]: Point): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%` })
/** Labels near the left or right edge grow inwards so they are not cut off. */
const edge = ([x]: Point) => (x < 0.15 ? ' edge-left' : x > 0.85 ? ' edge-right' : '')

/** Picture with tap targets placed by ratio, so they stay on their object at any size, zoom or rotation. */
export function PictureBoard(props: {
  image: { src: string; alt: string }
  targets: Target[]
  marks?: Mark[]
  lines?: Line[]
  onTap: (id: string) => void
  /** The column beside the picture (PHASE-1/2 `.side`): Listen, the options; Zoom goes under them. */
  side?: ReactNode
  /** Practice tests and the quest: dots do not grow on hover (PHASE-2 `.mainimg .dot`). Discovery Garden's do. */
  still?: boolean
}) {
  const [aspect, setAspect] = useState(0)
  const [zoom, setZoom] = useState(1)
  const min = aspect ? minBoardWidth(props.targets.map((t) => t.at), aspect) : 0

  return (
    <div className="work">
      <div className={'frame' + (props.still ? ' still' : '') + (aspect && aspect < 1 ? ' tall' : '')}>
        <div className="board" style={{ ['--min' as string]: `${min}px`, ['--zoom' as string]: zoom }}>
          <img
            src={props.image.src}
            alt={props.image.alt}
            onLoad={(e) => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
          />
          <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {props.lines?.map((l, i) => (
              <g key={i}>
                <line x1={l.from[0] * 100} y1={l.from[1] * 100} x2={l.to[0] * 100} y2={l.to[1] * 100} stroke="#fff" strokeWidth="7" vectorEffect="non-scaling-stroke" />
                <line x1={l.from[0] * 100} y1={l.from[1] * 100} x2={l.to[0] * 100} y2={l.to[1] * 100} stroke="#04644e" strokeWidth="4" vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
          {props.marks?.map((m, i) => (
            <span key={i} className={'mark' + edge(m.at)} style={{ ...pos(m.at), background: m.fill }}>
              {m.text}
            </span>
          ))}
          {props.targets.map((t) => (
            <button
              key={t.id}
              type="button"
              className={'spot' + (t.pill ? ' slot' : '') + (t.box ? ' truck' : '') + (t.fill ? ' filled' : '') + (t.done ? ' done' : '') + (t.current ? ' picked' : '') + edge(t.at)}
              style={{ ...pos(t.at), ...(t.fill && { ['--fill' as string]: `${t.fill}aa` }) /* see the lorry through the paint */ }}
              aria-label={t.label}
              data-spot={t.id}
              onClick={() => props.onTap(t.id)}
            >
              {t.text}
              {t.caption && <span className="caption">{t.caption}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="side">
        {props.side}
        <div className="tools">
          <button type="button" className="ghost" onClick={() => setZoom(zoom === 1 ? 2 : 1)}>
            <Icon name={zoom === 1 ? 'zoom' : 'out'} /> {zoom === 1 ? 'Zoom in' : 'Zoom out'}
          </button>
        </div>
      </div>
    </div>
  )
}
