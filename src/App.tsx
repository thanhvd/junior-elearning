import { useEffect, useReducer, useRef, useState } from 'react'
import { discoveryGarden as content } from './content/index.ts'
import { editProfile, type Profile } from './profiles.ts'
import { applyAction, createDraft, draftKey, firstOpenQuestion, upgradeDraft, type Action, type Draft } from './session.ts'
import { isSubmitted, listAttempts, saveAgain, submit, type AttemptRecord } from './attempts.ts'
import { browserBackend, createStore } from './storage.ts'
import { stopAudio } from './audio.ts'
import { Avatar, Dialog, Icon, Logo, Notice } from './ui/index.tsx'
import { Players, Welcome, ProfileForm } from './screens/Welcome.tsx'
import { Garden } from './screens/Garden.tsx'
import { Stage } from './screens/Stage.tsx'
import { CheckAnswers, History, Results } from './screens/Results.tsx'

const store = createStore(browserBackend())
type Screen = 'welcome' | 'players' | 'garden' | 'stage' | 'results' | 'history'
type Menu = null | 'player' | 'edit' | 'parents' | 'check'

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>(() => store.read<Profile[]>('profiles') ?? [])
  const [screen, setScreen] = useState<Screen>(profiles.length ? 'players' : 'welcome')
  const [player, setPlayer] = useState<Profile | null>(null)
  const [draft, setDraftState] = useState<Draft | null>(null)
  const draftRef = useRef<Draft | null>(null) // latest draft, so several actions in one event chain correctly
  const setDraft = (d: Draft | null) => {
    draftRef.current = d
    setDraftState(d)
  }
  const [menu, setMenu] = useState<Menu>(null)
  const [viewing, setViewing] = useState<{ record: AttemptRecord; round: number } | null>(null)
  /** A submitted round that only lives in this page because the device refused to save it. */
  const [unsaved, setUnsaved] = useState<AttemptRecord | null>(null)
  const finishing = useRef(false)
  const [effects, setEffects] = useState(true)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const status = store.status()

  useEffect(() => store.subscribe(rerender), [])
  useEffect(() => {
    const onStorage = (e: StorageEvent) => store.externalChange(e.key)
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function saveProfiles(list: Profile[]) {
    if (store.write('profiles', list) === 'stale') return false
    setProfiles(list)
    return true
  }

  function enter(p: Profile) {
    const saved = store.read<Draft>(draftKey(p.profileId, content.testId))
    setPlayer(p)
    setDraft(saved?.status === 'in-progress' && saved.answers && !isSubmitted(store, saved) ? upgradeDraft(saved, content) : null)
    setScreen('garden')
  }

  /** Saves every confirmed change straight away. */
  function commit(next: Draft) {
    if (store.status().stale || next === draftRef.current) return
    store.write(draftKey(next.profileId, next.testId), next)
    setDraft(next)
  }
  const act = (a: Action) => draftRef.current && commit(applyAction(draftRef.current, a, content))

  /** Before a new draft can overwrite the old one on the device, try once more to save the unsaved round. */
  function retryUnsaved() {
    if (unsaved && saveAgain(store, unsaved)) setUnsaved(null)
  }

  function openStage(stageId?: string) {
    if (!draftRef.current) retryUnsaved()
    let d = draftRef.current ?? createDraft(player!.profileId, content)
    if (stageId) {
      const g = content.groups.find((x) => x.id === stageId)!
      d = applyAction(d, { type: 'go', stageId, question: firstOpenQuestion(g, d) }, content)
    }
    commit(d)
    setScreen('stage')
  }

  function finish() {
    const d = draftRef.current
    if (!d || finishing.current) return
    finishing.current = true
    const res = submit(store, d, content)
    finishing.current = false
    setMenu(null)
    if (res === 'stale') return // the out-of-date notice is showing
    setUnsaved(res.saved ? null : res.record)
    setDraft(null)
    showRound(res.record.attemptId)
  }

  function showRound(attemptId: string) {
    const found = listAttempts(store, player!.profileId).find((x) => x.record.attemptId === attemptId)
    if (!found) return
    setViewing(found)
    setScreen('results')
  }

  function tryAgain() {
    retryUnsaved()
    commit(createDraft(player!.profileId, content, Date.now(), viewing!.record.attemptId))
    setScreen('stage')
  }

  function leavePlayer(to: Screen) {
    // Every confirmed change is already saved; drop this player's state from the screen.
    stopAudio()
    setMenu(null)
    setPlayer(null)
    setDraft(null)
    setViewing(null)
    setScreen(to)
  }

  const quarantinedPlayers = status.quarantined.includes('profiles')

  return (
    <>
      <header>
        <div className="brand">
          <Logo />
          <span className="brand-name">
            Little <em>Explorer</em>
          </span>
        </div>
        <div className="row">
          <button
            type="button"
            className="square"
            aria-pressed={effects}
            aria-label={effects ? 'Turn off sound effects' : 'Turn on sound effects'}
            onClick={() => setEffects(!effects)}
          >
            <Icon name={effects ? 'sound' : 'off'} />
          </button>
          {player ? (
            <button type="button" className="profile" aria-haspopup="dialog" onClick={() => setMenu('player')}>
              <Avatar id={player.avatarId} />
              <span className="name">{player.displayName}</span>
              <Icon name="down" />
            </button>
          ) : (
            <button type="button" onClick={() => setMenu('parents')}>
              <Icon name="people" />
              <span>For parents</span>
            </button>
          )}
        </div>
      </header>

      {status.stale && (
        <Notice>
          This page is out of date. Reload to keep going.{' '}
          <button type="button" onClick={() => location.reload()}>
            Reload
          </button>
        </Notice>
      )}
      {status.ephemeral && <Notice>This browser can’t save your work. Keep this page open. If you close or reload it, you’ll lose your changes.</Notice>}
      {quarantinedPlayers && <Notice>We couldn’t open the saved list of players. It has been kept safe.</Notice>}

      <main className={screen}>
        {screen === 'welcome' && (
          <Welcome
            profiles={profiles}
            ephemeral={status.ephemeral}
            onCreate={(p) => saveProfiles([...profiles, p]) && enter(p)}
            onEnter={enter}
            onChoose={() => setScreen('players')}
          />
        )}
        {screen === 'players' && <Players profiles={profiles} onEnter={enter} onAdd={() => setScreen('welcome')} />}
        {screen === 'garden' && player && (
          <Garden
            player={player}
            content={content}
            draft={draft}
            onOpen={openStage}
            onReview={() => setMenu('check')}
            onHistory={() => setScreen('history')}
          />
        )}
        {screen === 'stage' && player && draft && (
          <Stage content={content} draft={draft} act={act} onGarden={() => setScreen('garden')} />
        )}
        {screen === 'results' && player && viewing && (
          <Results
            record={viewing.record}
            round={viewing.round}
            unsaved={unsaved?.attemptId === viewing.record.attemptId}
            hasDraft={!!draft}
            onSaveAgain={retryUnsaved}
            onHistory={() => setScreen('history')}
            onHome={() => setScreen('garden')}
            onMain={() => (draft ? openStage() : tryAgain())}
          />
        )}
        {screen === 'history' && player && (
          <History
            list={listAttempts(store, player.profileId)}
            onOpen={(i) => {
              setViewing(listAttempts(store, player.profileId)[i])
              setScreen('results')
            }}
            onHome={() => setScreen('garden')}
          />
        )}
      </main>

      {menu === 'check' && player && draft && (
        <Dialog title="Check your answers" onClose={() => setMenu(null)}>
          <CheckAnswers
            content={content}
            draft={draft}
            onOpen={(id) => {
              setMenu(null)
              openStage(id)
            }}
            onFinish={finish}
            onBack={() => setMenu(null)}
          />
        </Dialog>
      )}
      {menu === 'player' && player && (
        <Dialog title={player.displayName} onClose={() => setMenu(null)}>
          <button type="button" className="person" onClick={() => leavePlayer('players')}>
            <Icon name="people" />
            <span>Switch player</span>
          </button>
          <button type="button" className="person" onClick={() => leavePlayer('welcome')}>
            <Icon name="plus" />
            <span>Add a player</span>
          </button>
          <button type="button" className="person" onClick={() => setMenu('edit')}>
            <Icon name="edit" />
            <span>Change my name or buddy</span>
          </button>
        </Dialog>
      )}
      {menu === 'edit' && player && (
        <Dialog title="Change my name or buddy" onClose={() => setMenu(null)}>
          <ProfileForm
            initialName={player.displayName}
            initialAvatar={player.avatarId}
            submitLabel="Save"
            onSubmit={(name, avatar) => {
              const edited = editProfile(player, name, avatar)!
              if (saveProfiles(profiles.map((p) => (p.profileId === edited.profileId ? edited : p)))) setPlayer(edited)
              setMenu(null)
            }}
          />
        </Dialog>
      )}
      {menu === 'parents' && (
        <Dialog title="For parents" onClose={() => setMenu(null)}>
          <p>Your child picks their player, then chooses a game. There are four games and 15 questions.</p>
          <p>Work is saved in this browser on this device. Use the same web address each time.</p>
          <p>Safari may clear saved work if this site is not opened for 7 days.</p>
          <p>Choosing a player is not a password. Anyone using this device can open any player.</p>
          <p>Only a name and a buddy picture are kept. Nothing is sent off this device.</p>
        </Dialog>
      )}
    </>
  )
}
