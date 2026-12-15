import { useI18n, type Lang } from '../i18n'

const LANGS: Lang[] = ['tr', 'en']

export function LangSwitch() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t.nav.switchTo} className="flex items-center text-[14px] font-bold">
      {LANGS.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span className="text-dim" aria-hidden="true">·</span>}
          <button
            type="button"
            aria-pressed={l === lang}
            lang={l}
            onClick={() => setLang(l)}
            className={`grid h-10 w-9 place-items-center transition-colors duration-200 ${l === lang ? 'text-blue' : 'text-dim hover:text-ink'}`}
          >
            {l.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  )
}
