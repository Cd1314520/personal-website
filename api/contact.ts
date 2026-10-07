/// <reference types="node" />
// Vercel Function: POST /api/contact → email via Resend's REST API.
// Env vars (Vercel → Settings → Environment Variables): RESEND_API_KEY (required),
// CONTACT_TO and CONTACT_FROM (optional; CONTACT_FROM needs a domain verified in Resend).
const TO = process.env.CONTACT_TO ?? 'dongqizan@gmail.com'
const FROM = process.env.CONTACT_FROM ?? 'ChrisOS <onboarding@resend.dev>'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const json = (body: unknown, status = 200) => Response.json(body, { status })

export async function POST(request: Request): Promise<Response> {
  const key = process.env.RESEND_API_KEY
  if (!key) return json({ error: 'The contact form is not set up yet.' }, 503)

  let data: Record<string, unknown>
  try {
    data = (await request.json()) as Record<string, unknown>
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }
  const field = (k: string, max: number) => (typeof data[k] === 'string' ? data[k].trim().slice(0, max) : '')

  // Honeypot filled in: pretend it worked so bots don't retry.
  if (field('company', 200)) return json({ ok: true })

  const name = field('name', 100).replace(/[\r\n]+/g, ' ')
  const email = field('email', 200)
  const message = field('message', 5000)
  if (!name || !message || !EMAIL.test(email)) {
    return json({ error: 'Please fill in your name, a valid email and a message.' }, 400)
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: FROM,
      to: [TO],
      reply_to: email,
      subject: `Portfolio message from ${name}`,
      text: `${message}\n\n— ${name} <${email}>`,
    }),
  })
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text())
    return json({ error: 'The message could not be sent.' }, 502)
  }
  return json({ ok: true })
}
