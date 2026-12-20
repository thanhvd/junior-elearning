// My garden (p4-garden-report D3): seven beds for the seven stages, flowers and stickers, all worked out from records.
// Never compares players, never takes a seed away.
import { stageLabel } from '../quest.ts'
import type { Garden } from '../rewards.ts'
import { Art, Icon } from '../ui/index.tsx'
import { flowerIcon, seedIcon, trophyIcon } from '../ui/art.ts'
import { seedText } from './Practice.tsx'

export function MyGarden(props: {
  garden: Garden
  /** Same label as the quest button on the home screen. */
  questLabel: string
  onBed: (stage: number) => void
  onQuest: () => void
  onHome: () => void
}) {
  const { beds, flowers, stickers, seeds, speaking } = props.garden
  const count = stickers.length + speaking.length
  return (
    <section className="card stack results-card my-garden">
      <div className="between">
        <div>
          <p className="kicker">Garden Quest</p>
          <h2>My garden</h2>
        </div>
        <button type="button" className="flat" onClick={props.onHome}>
          <Icon name="home" /> Garden
        </button>
      </div>
      <div className="garden-sum">
        <p className="sum-box">
          <Art svg={seedIcon} />
          {seedText(seeds)}
        </p>
        <p className="sum-box sum-flowers">
          <Art svg={flowerIcon} />
          {flowers} flower{flowers === 1 ? '' : 's'}
        </p>
        <p className="sum-box sum-stickers">
          <Art svg={trophyIcon} />
          {count} sticker{count === 1 ? '' : 's'}
        </p>
      </div>
      <ul className="beds" aria-label="Beds">
        {[1, 2, 3, 4, 5, 6, 7].map((k) => (
          <li key={k}>
            <button type="button" className="bed" onClick={() => props.onBed(k)}>
              <b>{stageLabel(k)}</b>
              <span className="sprouts" aria-hidden="true">
                {Array.from({ length: Math.min(beds[k], 6) }, (_, i) => (
                  <Art key={i} svg={seedIcon} />
                ))}
              </span>
              <small>{seedText(beds[k])}</small>
            </button>
          </li>
        ))}
      </ul>
      <h3>Stickers</h3>
      {count ? (
        <ul className="stickers">
          {stickers.map((s) => (
            <li key={s.questId} className="sticker">
              <Art svg={trophyIcon} /> Quest {s.questNo}
            </li>
          ))}
          {speaking.map((name) => (
            <li key={name} className="sticker">
              <Art svg={trophyIcon} /> {name}
            </li>
          ))}
        </ul>
      ) : (
        <p>Finish all seven stages with a seed in each to get a sticker.</p>
      )}
      <button type="button" className="action start" onClick={props.onQuest}>
        {props.questLabel} <Icon name="arr" />
      </button>
    </section>
  )
}
