import { play } from '../../world/sound.ts'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useOS } from '../../store.ts'
import { completions, run, type Line } from '../terminal.ts'

const PROMPT = 'chris@uh:~$ '

type Block = { id: number; input?: string; lines: Line[] }

const WELCOME: Block[] = [
  { id: 0, input: 'whoami', lines: run('whoami').lines },
  { id: 1, input: 'cat now.txt', lines: run('cat now.txt').lines },
  { id: 2, lines: [[{ text: "Type 'help' to see what this shell can do.", tone: 'muted' }]] },
]

export function TerminalApp() {
  const [blocks, setBlocks] = useState<Block[]>(WELCOME)
  const [value, setValue] = useState('')
  const history = useRef<string[]>([])
  const cursor = useRef(0)
  const nextId = useRef(WELCOME.length)
  const logRef = useRef<HTMLDivElement>(null)
  const inputId = useId()

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [blocks])

  const submit = () => {
    const input = value
    setValue('')
    if (input.trim()) history.current.push(input)
    cursor.current = history.current.length
    const { lines, effect } = run(input)
    if (effect && 'clear' in effect) return setBlocks([])
    setBlocks((b) => [...b, { id: nextId.current++, input, lines }])
    if (effect && 'open' in effect) useOS.getState().open(effect.open)
    if (effect && 'island' in effect) useOS.getState().toIsland()
    if (effect && 'honk' in effect) play('honk')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') return submit()
    if (e.key === 'Tab') {
      const options = completions(value)
      if (options.length === 0) return
      e.preventDefault()
      if (options.length === 1) return setValue(options[0] + (options[0].endsWith('/') ? '' : ' '))
      setBlocks((b) => [
        ...b,
        { id: nextId.current++, input: value, lines: [[{ text: options.join('   '), tone: 'muted' }]] },
      ])
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const h = history.current
      cursor.current = Math.min(Math.max(cursor.current + (e.key === 'ArrowUp' ? -1 : 1), 0), h.length)
      setValue(h[cursor.current] ?? '')
    }
  }

  return (
    <div
      className="term"
      ref={logRef}
      onClick={() => {
        if (!window.getSelection()?.toString()) document.getElementById(inputId)?.focus()
      }}
    >
      <div role="log" aria-live="polite" aria-label="Terminal output">
        {blocks.map((b) => (
          <div key={b.id}>
            {b.input !== undefined && (
              <p className="term-line">
                <span className="t-prompt">{PROMPT}</span>
                {b.input}
              </p>
            )}
            {b.lines.map((line, i) => (
              <p className="term-line" key={i}>
                {line.map((s, j) => (
                  <span key={j} className={s.tone ? `t-${s.tone}` : undefined}>
                    {s.text}
                  </span>
                ))}
              </p>
            ))}
          </div>
        ))}
      </div>
      <p className="term-line term-input-line">
        <label htmlFor={inputId} className="t-prompt">
          {PROMPT}
          <span className="sr-only">Terminal command</span>
        </label>
        <input
          id={inputId}
          className="term-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="send"
        />
      </p>
    </div>
  )
}
