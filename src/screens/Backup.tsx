// Parent Hub · Backup (p5-backup-restore D7, PHASE-5 p5-d-09): export one player or the family, check a file, preview, restore.
import { useRef, useState } from 'react'
import { applyRestore, backupName, checkBackup, ERRORS, exportBackup, MAX_BYTES, type BackupFile, type Plan, type Scope } from '../backup.ts'
import type { Profile } from '../profiles.ts'
import type { Store } from '../storage.ts'
import { Avatar } from '../ui/index.tsx'
import { Head } from './ParentHub.tsx'

/** Downloads the file in the browser. Nothing is sent anywhere. */
export function download(file: BackupFile) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = backupName(file.scope, Date.parse(file.exportedAt))
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Every player on this device (and work held only in this page), as one file. */
export const saveFamily = async (store: Store) =>
  download(await exportBackup(store, 'family', (store.read<Profile[]>('profiles') ?? []).map((p) => p.profileId)))

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const count = (n: number, word: string, words = `${word}s`) => `${n} ${n === 1 ? word : words}`

function counts(records: Record<string, unknown>) {
  const keys = Object.keys(records)
  const open = keys.filter((k) => k.startsWith('draft:') && (records[k] as { status?: string }).status === 'in-progress').length
  const speak = keys.filter((k) => k.startsWith('speak:')).length // backup v2 (p6-history-parent-hub D6): shown only when there are some
  return `${count(keys.filter((k) => k.startsWith('attempt:')).length, 'result')} · ${count(open, 'round')} in progress · ${count(keys.filter((k) => k.startsWith('review:')).length, 'review')}${speak ? ` · ${count(speak, 'speaking try', 'speaking tries')}` : ''}`
}

export function BackupScreen(props: { store: Store; player: Profile | null; profiles: Profile[]; onRestored: () => void }) {
  const { store } = props
  const [plan, setPlan] = useState<Plan | null>(null)
  const [message, setMessage] = useState<{ text: string; error?: true } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  /** Each file choice gets a number; a slower read of an older choice is dropped. */
  const ticket = useRef(0)
  const ephemeral = store.status().ephemeral

  async function exportScope(scope: Scope) {
    const ids = scope === 'player' ? [props.player!.profileId] : props.profiles.map((p) => p.profileId)
    download(await exportBackup(store, scope, ids))
  }

  async function choose(file: File | undefined) {
    const mine = ++ticket.current
    setPlan(null)
    setMessage(null)
    if (!file) return
    const result = file.size > MAX_BYTES ? { error: ERRORS.big } : await checkBackup(await file.text().catch(() => ''), props.profiles, (id) => store.keys(`${id}:`).length > 0)
    if (mine !== ticket.current) return
    if ('error' in result) return setMessage({ text: result.error, error: true })
    setPlan(result.ok)
  }

  function restore() {
    if (!plan) return
    const res = applyRestore(store, plan)
    setPlan(null)
    if (res === 'ok') {
      props.onRestored()
      setMessage({ text: 'Restored. Choose the player to keep going.' })
    } else setMessage({ text: 'Restore failed. Your players are unchanged.', error: true })
  }

  return (
    <>
      <Head title="Backup" note="Backups stay on this device until you choose where to save them." />
      <p className="warning">Backup files contain player names and learning history. They are not encrypted. Keep them private.</p>
      <div className="grid cols backup-cols">
        <div className="card">
          <h3>Export</h3>
          <p>Download one player or all family data as a JSON file.</p>
          <div className="grid">
            {props.player && (
              <button type="button" className="primary" onClick={() => exportScope('player')}>
                Export this player
              </button>
            )}
            <button type="button" className="outline" onClick={() => exportScope('family')}>
              Export all family data
            </button>
          </div>
        </div>
        <div className="card">
          <h3>Restore</h3>
          <p>Choose a Little Explorer backup file. Nothing changes before you confirm.</p>
          <div className="drop">
            <b>Choose a backup file</b>
            <button type="button" className="outline" onClick={() => input.current?.click()}>
              Restore from a file
            </button>
            <input
              ref={input}
              type="file"
              accept="application/json,.json"
              aria-label="Choose a backup file"
              hidden
              onChange={(e) => {
                void choose(e.target.files?.[0])
                e.target.value = '' // the same file can be chosen again
              }}
            />
          </div>
        </div>
      </div>
      <p className="hub-note">On iPhone and iPad, the Home Screen app keeps its own data. Use a backup file to move it.</p>
      {message && (
        <p className={message.error ? 'warning' : 'done-note'} role={message.error ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
      {plan && (
        <section className="preview stack" aria-label="Backup preview">
          <div>
            <p className="kicker">Backup preview</p>
            <h3>{plan.scope === 'family' ? 'All family data' : 'One player'}</h3>
            <p>
              Exported {DAY.format(Date.parse(plan.exportedAt))} · App {plan.appVersion}
            </p>
          </div>
          <ul className="backup-players">
            {plan.players.map((p) => (
              <li key={p.profile.profileId}>
                <Avatar id={p.profile.avatarId} />
                <div>
                  <b>{p.copyOf ? `Will be added as a copy: ${p.profile.displayName}` : `Will be added: ${p.profile.displayName}`}</b>
                  <small>{counts(p.records)}</small>
                </div>
              </li>
            ))}
          </ul>
          {plan.players.some((p) => p.copyOf) && <p>A player who is already here comes back as a copy. Players here stay unchanged.</p>}
          {ephemeral && <p className="warning">This browser can’t save right now, so it can’t restore.</p>}
          <div className="row wrap">
            <button type="button" className="primary" disabled={ephemeral} onClick={restore}>
              Restore backup
            </button>
            <button
              type="button"
              className="outline"
              onClick={() => {
                ticket.current++
                setPlan(null)
              }}
            >
              Cancel
            </button>
          </div>
        </section>
      )}
    </>
  )
}
