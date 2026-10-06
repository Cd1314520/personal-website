import { useState, type FormEvent } from 'react'
import { content } from '../../content/index.ts'

type Status = { state: 'idle' | 'sending' | 'sent' } | { state: 'error'; message: string }

export function ContactApp() {
  const { email, links } = content.profile
  const [status, setStatus] = useState<Status>({ state: 'idle' })

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setStatus({ state: 'sending' })
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error ?? 'The message could not be sent.')
      form.reset()
      setStatus({ state: 'sent' })
    } catch (err) {
      setStatus({ state: 'error', message: err instanceof Error ? err.message : 'The message could not be sent.' })
    }
  }

  return (
    <div className="contact">
      <p className="contact-intro">
        Questions, research, internships or a project idea: send a note and it goes straight to my inbox.
      </p>
      <form className="form" onSubmit={onSubmit}>
        <label>
          Name
          <input name="name" autoComplete="name" required maxLength={100} />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required maxLength={200} />
        </label>
        <label>
          Message
          <textarea name="message" rows={6} required maxLength={5000} />
        </label>
        {/* Honeypot: hidden from people, filled in by bots. */}
        <label className="hp" aria-hidden="true">
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
        <button type="submit" className="btn btn-ink" disabled={status.state === 'sending'}>
          {status.state === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        <p className="form-status" role="status">
          {status.state === 'sent' && 'Thanks! Your message is on its way.'}
          {status.state === 'error' && (
            <>
              {status.message} You can email me directly at <a href={`mailto:${email}`}>{email}</a>.
            </>
          )}
        </p>
      </form>
      <ul className="contact-links">
        <li>
          <a href={`mailto:${email}`}>{email}</a>
        </li>
        <li>
          <a href={links.linkedin}>LinkedIn</a>
        </li>
        <li>
          <a href={links.github}>GitHub</a>
        </li>
      </ul>
    </div>
  )
}
