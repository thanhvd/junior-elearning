import { useEffect, useReducer, useRef, useState } from 'react'
import { discoveryGarden as content } from './content/index.ts'
import { editProfile, type Profile } from './profiles.ts'
import { applyAction, createDraft, draftKey, firstOpenQuestion, type Action, type Draft } from './session.ts'
import { browserBackend, createStore } from './storage.ts'
import { stopAudio } from './audio.ts'
import { Avatar, Dialog, Icon, Logo, Notice } from './ui/index.tsx'
import { Players, Welcome, ProfileForm } from './screens/Welcome.tsx'
import { Garden } from './screens/Garden.tsx'
import { Stage } from './screens/Stage.tsx'

const store = createStore(browserBackend())
type Screen = 'welcome' | 'players' | 'garden' | 'stage'
type Menu = null | 'player' | 'edit' | 'parents'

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
    setDraft(saved?.status === 'in-progress' && saved.answers ? saved : null)
    setScreen('garden')
  }

  /** Saves every confirmed change straight away. */
  function commit(next: Draft) {
    if (store.status().stale || next === draftRef.current) return
    store.write(draftKey(next.profileId, next.testId), next)
    setDraft(next)
  }
  const act = (a: Action) => draftRef.current && commit(applyAction(draftRef.current, a, content))

  function openStage(stageId?: string) {
    let d = draftRef.current ?? createDraft(player!.profileId, content)
    if (stageId) {
      const g = content.groups.find((x) => x.id === stageId)!
      d = applyAction(d, { type: 'go', stageId, question: firstOpenQuestion(g, d) }, content)
    }
    commit(d)
    setScreen('stage')
  }

  function leavePlayer(to: Screen) {
    // Every confirmed change is already saved; drop this player's state from the screen.
    stopAudio()
    setMenu(null)
    setPlayer(null)
    setDraft(null)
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
        {screen === 'garden' && player && <Garden player={player} content={content} draft={draft} onOpen={openStage} />}
        {screen === 'stage' && player && draft && (
          <Stage content={content} draft={draft} act={act} onGarden={() => setScreen('garden')} />
        )}
      </main>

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
