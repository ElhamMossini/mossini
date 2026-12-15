import type { ProjectId } from '../config/site'

/* Illustrated product previews. Swap any of these for a real screenshot (<img>) later. */

function Window({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[6px] border border-black/10 bg-white shadow-[0_30px_70px_-30px_rgba(20,30,80,0.35)]">
      <div className="flex h-8 shrink-0 items-center gap-1.5 border-b border-black/5 px-3">
        <span className="h-2 w-2 rounded-full bg-black/15" />
        <span className="h-2 w-2 rounded-full bg-black/15" />
        <span className="h-2 w-2 rounded-full bg-black/15" />
        <span className="ml-3 truncate font-mono text-[10px] text-black/35">{title}</span>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  )
}

function Person({ tone }: { tone: string }) {
  return (
    <svg viewBox="0 0 100 70" className="h-full w-full" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="100" height="70" fill={tone} />
      <circle cx="50" cy="30" r="11" fill="rgba(0,0,0,0.10)" />
      <path d="M26 70c2-14 12-21 24-21s22 7 24 21z" fill="rgba(0,0,0,0.08)" />
    </svg>
  )
}

function ExamGuard() {
  const tiles = ['#e9ecf3', '#eceaf1', '#e7eeee', '#efece6', '#e8eaf0', '#eee9ec']
  return (
    <Window title="examguard.ai/session/live">
      <div className="grid h-full grid-cols-[minmax(0,1fr)_34%] gap-2.5 p-2.5">
        <div className="grid grid-cols-3 grid-rows-2 gap-2">
          {tiles.map((c, i) => (
            <div key={i} className="relative overflow-hidden rounded-md">
              <Person tone={c} />
              {i === 1 && (
                <>
                  <div className="absolute left-[28%] top-[14%] h-[52%] w-[44%] rounded-sm border border-[#2b50ff]" />
                  <span className="absolute left-1.5 top-1.5 rounded bg-[#2b50ff] px-1 font-mono text-[8px] text-white">gaze 0.92</span>
                </>
              )}
              {i !== 1 && <span className="absolute bottom-1 left-1.5 h-1 w-1 rounded-full bg-emerald-500" />}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5 rounded-md bg-black/[0.03] p-2">
          <span className="font-mono text-[9px] text-black/40">alerts</span>
          {[['#2b50ff', 'Looking away', '12:04'], ['#f59e0b', 'Second face', '11:58'], ['#2b50ff', 'Tab switch', '11:41'], ['#2b50ff', 'Audio spike', '11:30']].map(([c, l, tm]) => (
            <div key={l} className="flex items-center gap-1.5 rounded bg-black/[0.04] px-1.5 py-1">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c }} />
              <span className="truncate text-[9px] text-black/70">{l}</span>
              <span className="ml-auto font-mono text-[8px] text-black/30">{tm}</span>
            </div>
          ))}
          <div className="mt-auto flex h-10 items-end gap-[3px]">
            {[30, 50, 25, 70, 40, 90, 35, 55, 30, 45].map((h, i) => (
              <span key={i} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: i === 5 ? '#2b50ff' : 'rgba(0,0,0,0.1)' }} />
            ))}
          </div>
        </div>
      </div>
    </Window>
  )
}

function TaskAgent() {
  return (
    <Window title="task-agent · chat">
      <div className="grid h-full grid-cols-[minmax(0,1fr)_40%] gap-2.5 p-3">
        <div className="flex flex-col gap-2">
          <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-black/10 px-2.5 py-1.5 text-[10px] text-black/80">Plan my week around the Friday demo.</div>
          <div className="flex flex-wrap gap-1">
            {['get_calendar()', 'create_task()', 'set_priority()'].map((f, i) => (
              <span key={f} className="rounded-full border px-1.5 py-0.5 font-mono text-[8.5px]" style={{ borderColor: i === 1 ? '#2b50ff' : 'rgba(0,0,0,0.12)', color: i === 1 ? '#2b50ff' : 'rgba(0,0,0,0.5)' }}>
                {f}
              </span>
            ))}
          </div>
          <div className="max-w-[90%] rounded-xl rounded-bl-sm bg-[#2b50ff]/[0.08] px-2.5 py-1.5 text-[10px] leading-snug text-black/75">
            Done. I created 4 tasks and blocked Thursday afternoon for rehearsal.
          </div>
          <div className="mt-auto flex items-center gap-2 rounded-lg border border-black/10 px-2 py-1.5">
            <span className="h-1.5 flex-1 rounded bg-black/10" />
            <span className="grid h-4 w-4 place-items-center rounded bg-[#2b50ff] text-[8px] text-white">↑</span>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 rounded-md bg-black/[0.03] p-2">
          <span className="font-mono text-[9px] text-black/40">this week</span>
          {[['Finish API docs', 'Mon', true], ['Demo script', 'Tue', false], ['Rehearsal', 'Thu', false], ['Demo', 'Fri', false]].map(([l, d, done]) => (
            <div key={l as string} className="flex items-center gap-1.5 rounded bg-black/[0.04] px-1.5 py-1">
              <span className={`grid h-2.5 w-2.5 place-items-center rounded-[3px] border text-[7px] ${done ? 'border-[#2b50ff] bg-[#2b50ff] text-white' : 'border-black/25'}`}>{done ? '✓' : ''}</span>
              <span className={`truncate text-[9px] ${done ? 'text-black/35 line-through' : 'text-black/75'}`}>{l}</span>
              <span className="ml-auto font-mono text-[8px] text-black/30">{d}</span>
            </div>
          ))}
        </div>
      </div>
    </Window>
  )
}

export function ProjectPreview({ id, image, alt = '' }: { id: ProjectId; image?: string | null; alt?: string }) {
  if (image)
    return (
      <div className="h-full w-full overflow-hidden rounded-[6px] border border-black/10 bg-white shadow-[0_30px_70px_-30px_rgba(20,30,80,0.35)]">
        <img src={image} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
      </div>
    )
  if (id === 'examguard') return <ExamGuard />
  if (id === 'taskagent') return <TaskAgent />
  return null
}
