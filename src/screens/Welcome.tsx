import { useState, type FormEvent } from 'react'
import { cleanName, createProfile, NAME_MAX, sameName, type AvatarId, type Profile } from '../profiles.ts'
import { Avatar, AvatarPicker, Dialog, Icon } from '../ui/index.tsx'

/** Name + buddy form, shared by Welcome and "Change my name or buddy". */
export function ProfileForm(props: {
  initialName?: string
  initialAvatar?: AvatarId
  submitLabel: string
  onSubmit: (name: string, avatar: AvatarId) => void
}) {
  const [name, setName] = useState(props.initialName ?? '')
  const [avatar, setAvatar] = useState<AvatarId>(props.initialAvatar ?? 'fox')
  const [error, setError] = useState(false)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!cleanName(name)) return setError(true)
    props.onSubmit(name, avatar)
  }

  return (
    <form className="stack" noValidate onSubmit={submit}>
      <div>
        <label className="label" htmlFor="name">
          What’s your name?
        </label>
        <div className="entry">
          <Icon name="edit" />
          <input
            id="name"
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            placeholder="Type your name"
            aria-invalid={error}
            aria-describedby={error ? 'name-error' : undefined}
            onChange={(e) => (setName(e.target.value), setError(false))}
          />
        </div>
        {error && (
          <p id="name-error" className="error" role="alert">
            Please type your name.
          </p>
        )}
      </div>
      <div>
        <div className="label">Pick a buddy</div>
        <AvatarPicker value={avatar} onChange={setAvatar} />
      </div>
      <button type="submit" className="action">
        {props.submitLabel} <Icon name="arr" />
      </button>
    </form>
  )
}

export function Welcome(props: {
  profiles: Profile[]
  ephemeral: boolean
  onCreate: (p: Profile) => void
  onEnter: (p: Profile) => void
  onChoose: () => void
}) {
  const [twins, setTwins] = useState<{ name: string; avatar: AvatarId; same: Profile[] } | null>(null)

  function submit(name: string, avatar: AvatarId) {
    const same = sameName(props.profiles, name)
    if (same.length) return setTwins({ name, avatar, same })
    props.onCreate(createProfile(name, avatar)!)
  }

  return (
    <div className="landing">
      <div className="hero">
        <h1>
          Let’s learn
          <br />
          <b>and explore!</b>
        </h1>
      </div>
      <section className="card login stack">
        <h2>Hello, explorer!</h2>
        <ProfileForm submitLabel="Let’s go!" onSubmit={submit} />
        {props.profiles.length > 0 && (
          <button type="button" className="ghost" onClick={props.onChoose}>
            Choose a player
          </button>
        )}
        <p className="hint">
          <Icon name="shield" />
          {props.ephemeral ? 'Your work is only kept on this page.' : 'Your work is saved on this device.'}
        </p>
      </section>
      {twins && (
        <Dialog title="Is this you?" onClose={() => setTwins(null)}>
          <p>Pick your profile to keep playing, or make a new one.</p>
          {twins.same.map((p) => (
            <button key={p.profileId} type="button" className="person" onClick={() => props.onEnter(p)}>
              <Avatar id={p.avatarId} />
              <span>{p.displayName}</span>
              <Icon name="arr" />
            </button>
          ))}
          <button type="button" className="person" onClick={() => props.onCreate(createProfile(twins.name, twins.avatar)!)}>
            <Avatar id={twins.avatar} />
            <span>Make a new profile</span>
          </button>
          <button type="button" className="ghost" onClick={() => setTwins(null)}>
            Back
          </button>
        </Dialog>
      )}
    </div>
  )
}

export function Players(props: { profiles: Profile[]; onEnter: (p: Profile) => void; onAdd: () => void }) {
  return (
    <section className="card login stack" style={{ margin: '0 auto' }}>
      <h2>Who’s playing today?</h2>
      {props.profiles.map((p) => (
        <button key={p.profileId} type="button" className="person" onClick={() => props.onEnter(p)}>
          <Avatar id={p.avatarId} />
          <span>{p.displayName}</span>
          <Icon name="arr" />
        </button>
      ))}
      <button type="button" className="action" onClick={props.onAdd}>
        <Icon name="plus" /> Add a player
      </button>
    </section>
  )
}
