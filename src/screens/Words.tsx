// Word Garden (openspec change word-garden-science, design D4, D5): Science words in 8 lessons. Learn shows one word per
// card (picture, word, meaning, the booklet's Vietnamese meaning, Listen) and saves nothing; Play and Check are practice
// rounds opened by the app. Built from the PHASE-3 parts: lesson cards (.book), the round picker rows, the practice card.
import { useEffect, useRef, useState } from 'react'
import { lessonGames, wordLessonRounds, wordLessons, type WordLesson } from '../content/words.ts'
import type { Draft } from '../session.ts'
import { Dialog, Icon, SpeakButton } from '../ui/index.tsx'

const spoken = (word: string) => word.replace(/ \/ /g, ', ')

export function WordGarden(props: {
  learned: Set<string>
  total: number
  drafts: Record<string, Draft>
  submitted: Set<string>
  onRound: (testId: string) => void
  onHome: () => void
}) {
  const [learn, setLearn] = useState<{ lesson: WordLesson; i: number } | null>(null)
  const [games, setGames] = useState<WordLesson | null>(null)
  if (learn) return <LearnCard lesson={learn.lesson} i={learn.i} onMove={(i) => setLearn({ ...learn, i })} onBack={() => setLearn(null)} onPlay={() => (setLearn(null), setGames(learn.lesson))} />
  const check = (l: WordLesson) => wordLessonRounds(l).at(-1)!.testId
  return (
    <div className="home-wide">
      <div className="between top">
        <div>
          <div className="kicker">Word Garden</div>
          <h2>Science words</h2>
        </div>
        <div className="row wrap">
          <span className="pill past">
            {props.learned.size}/{props.total} words
          </span>
          <button type="button" className="ghost" onClick={props.onHome}>
            <Icon name="home" /> Home
          </button>
        </div>
      </div>
      <section className="card practice-garden">
        <p>Learn the words. Then play and check.</p>
        <div className="library word-library">
          {wordLessons.map((l) => {
            const known = l.words.filter((w) => props.learned.has(w.id)).length
            return (
              <div key={l.id} className="book practice-lesson word-lesson">
                <span className="thumb" aria-hidden="true">
                  <img src={l.words[0].image} alt="" loading="lazy" />
                </span>
                <span>
                  <b>{l.title}</b>
                  <small>
                    {known} of {l.words.length} words
                  </small>
                </span>
                <div className="row wrap word-actions">
                  <button type="button" className="secondary" aria-label={`Learn: ${l.title}`} onClick={() => setLearn({ lesson: l, i: 0 })}>
                    Learn
                  </button>
                  <button type="button" className="secondary" aria-label={`Play: ${l.title}`} onClick={() => setGames(l)}>
                    Play
                  </button>
                  <button type="button" className="action" aria-label={`Check: ${l.title}`} onClick={() => props.onRound(check(l))}>
                    {props.drafts[check(l)] ? 'Continue' : 'Check'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
      {games && (
        <Dialog title={games.title} onClose={() => setGames(null)}>
          <p>Pick a game.</p>
          <div className="checklist">
            {lessonGames(games).map((g) => {
              const testId = `words-science-${games.id}-${g.id}`
              const d = props.drafts[testId]
              const done = props.submitted.has(testId)
              return (
                <button key={g.id} type="button" className="person round" onClick={() => (setGames(null), props.onRound(testId))}>
                  <span>
                    {g.name}
                    <br />
                    <small>{g.instruction}</small>
                  </span>
                  <span className="go">{d ? 'Continue' : done ? 'Play again' : 'Start'}</span>
                </button>
              )
            })}
          </div>
        </Dialog>
      )}
    </div>
  )
}

/** One word to learn: never scored, never saved. The Vietnamese line is the booklet's, marked as Vietnamese, never read aloud. */
function LearnCard(props: { lesson: WordLesson; i: number; onMove: (i: number) => void; onBack: () => void; onPlay: () => void }) {
  const { lesson, i } = props
  const w = lesson.words[i]
  const n = lesson.words.length
  const last = i === n - 1
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => head.current?.focus(), [i])
  return (
    <section className="card stack practice-card learn-card">
      <div className="card-top">
        <button type="button" className="flat back-home" onClick={props.onBack}>
          <Icon name="back" /> Lessons
        </button>
        <div className="card-title">
          <p className="kicker">
            {lesson.title} · Word {i + 1} of {n}
          </p>
          <h2 ref={head} tabIndex={-1} className="card-head">
            Learn the word.
          </h2>
        </div>
        <b className="card-count" aria-hidden="true">
          {i + 1} / {n}
        </b>
      </div>
      <div className="bar" aria-hidden="true">
        <div style={{ width: `${((i + 1) / n) * 100}%` }} />
      </div>
      <div className="problem learn-word">
        <div className="item-picture">
          <img className="figure" src={w.image} alt={w.alt} />
        </div>
        <div className="stack learn-text">
          <p className="big">{w.word}</p>
          <p className="prompt">{w.meaning}</p>
          <p className="vi" lang="vi">
            {w.vi}
          </p>
          <SpeakButton text={spoken(w.word)} label="Listen" />
        </div>
      </div>
      <div className="between">
        <button type="button" className="secondary" onClick={() => (i ? props.onMove(i - 1) : props.onBack())}>
          <Icon name="back" /> Back
        </button>
        {last ? (
          <button type="button" className="action" onClick={props.onPlay}>
            Play now <Icon name="arr" />
          </button>
        ) : (
          <button type="button" className="action" onClick={() => props.onMove(i + 1)}>
            Next <Icon name="arr" />
          </button>
        )}
      </div>
    </section>
  )
}
