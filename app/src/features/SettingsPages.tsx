import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ClipboardList, Hand, Languages, MessageSquareText, MonitorPlay, ShieldCheck, Type, Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'
import type { hy } from '../../../shared/strings/hy'
import { VoiceCheck } from '../voice/VoiceCheck'

type Labels = typeof hy
type Language = 'hy' | 'ru'

function copy(language: Language) {
  return language === 'hy' ? {
    general: 'Ընդհանուր', voiceGroup: 'Ձայն և խոսք', privacyGroup: 'Ընտանիք և գաղտնիություն', demoGroup: 'Ցուցադրում և հետազոտություն',
    language: 'Լեզու', languageValue: 'Հայերեն', otherLanguage: 'Русский',
    biggerHint: 'Ամեն ինչ 20%-ով մեծ', holdHint: 'Խոսել՝ կոճակը պահելով',
    female: 'Կին ձայն', male: 'Տղամարդու ձայն', slow: 'դանդաղ', normal: 'սովորական',
    study: 'Օգտագործելիության ուսումնասիրություն', studyHint: 'Համաձայնություն, ժամաչափ, SUS հարցաթերթ',
    adminHint: 'Հինգ ցուցադրական սցենար և վերակայում',
    newMessages: 'Նոր հաղորդագրություններ', autoRead: 'Ավտոմատ կարդալ բարձրաձայն', autoReadHint: 'Նոր նամակները կարդացվում են, երբ բացում եք զրույցը',
  } : {
    general: 'Общие', voiceGroup: 'Голос и речь', privacyGroup: 'Семья и конфиденциальность', demoGroup: 'Показ и исследование',
    language: 'Язык', languageValue: 'Русский', otherLanguage: 'Հայերեն',
    biggerHint: 'Всё крупнее на 20%', holdHint: 'Говорить, удерживая кнопку',
    female: 'Женский голос', male: 'Мужской голос', slow: 'медленно', normal: 'обычно',
    study: 'Исследование удобства', studyHint: 'Согласие, таймер, анкета SUS',
    adminHint: 'Пять демо-сценариев и сброс',
    newMessages: 'Новые сообщения', autoRead: 'Читать вслух автоматически', autoReadHint: 'Новые сообщения читаются, когда вы открываете чат',
  }
}

function Row({ icon, title, hint, children, ...rest }: { icon: ReactNode; title: string; hint?: string; children?: ReactNode } & ({ to: string } | { onClick: () => void; pressed: boolean })) {
  const text = <span className="settings-text"><strong>{title}</strong>{hint && <small>{hint}</small>}</span>
  const iconChip = <span className="settings-icon" aria-hidden="true">{icon}</span>
  if ('to' in rest) return <Link className="settings-row" to={rest.to}>{iconChip}{text}{children ?? <ChevronRight className="settings-chevron" aria-hidden="true" />}</Link>
  return <button type="button" className="settings-row" aria-pressed={rest.pressed} onClick={rest.onClick}>{iconChip}{text}<span className="switch" aria-hidden="true" /></button>
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <section className="settings-group"><h2>{title}</h2><div className="settings-list">{children}</div></section>
}

function Back({ labels }: { labels: Labels }) {
  return <Link className="back-link" to="/settings"><ChevronLeft aria-hidden="true" />{labels.settings}</Link>
}

export function SettingsHome({ labels, language, large, hold, voice, speed, sharing, onLanguage, onLarge, onHold }: {
  labels: Labels; language: Language; large: boolean; hold: boolean; voice: 'female' | 'male'; speed: 'slow' | 'normal'; sharing: boolean
  onLanguage: () => void; onLarge: () => void; onHold: () => void
}) {
  const c = copy(language)
  return <section className="settings-page">
    <h1>{labels.settings}</h1>
    <section className="settings-group"><h2>{c.general}</h2><div className="settings-list">
      <button type="button" className="settings-row" onClick={onLanguage}>
        <span className="settings-icon" aria-hidden="true"><Languages /></span>
        <span className="settings-text"><strong>{c.language}</strong><small>{c.languageValue}</small></span>
        <span className="settings-value" lang={language === 'hy' ? 'ru' : 'hy'}>{c.otherLanguage}</span>
      </button>
      <Row icon={<Type />} title={labels.bigger} hint={c.biggerHint} pressed={large} onClick={onLarge} />
      <Row icon={<Hand />} title={labels.holdSetting} hint={c.holdHint} pressed={hold} onClick={onHold} />
    </div></section>
    <Group title={c.voiceGroup}>
      <Row icon={<Volume2 />} title={labels.voiceSetting} hint={`${voice === 'female' ? c.female : c.male} · ${speed === 'slow' ? c.slow : c.normal}`} to="/settings/voice" />
    </Group>
    <Group title={c.privacyGroup}>
      <Row icon={<ShieldCheck />} title={labels.familyPrivacy} hint={sharing ? labels.sharingOn : labels.sharingOff} to="/settings/privacy" />
    </Group>
    <Group title={c.demoGroup}>
      <Row icon={<MonitorPlay />} title={labels.admin} hint={c.adminHint} to="/admin" />
      <Row icon={<ClipboardList />} title={c.study} hint={c.studyHint} to="/study" />
    </Group>
    <p className="settings-note">{labels.demo}</p>
  </section>
}

export function VoiceSettings({ labels, language, voice, speed, autoRead, onVoice, onSpeed, onAutoRead }: {
  labels: Labels; language: Language; voice: 'female' | 'male'; speed: 'slow' | 'normal'; autoRead: boolean
  onVoice: (voice: 'female' | 'male') => void; onSpeed: (speed: 'slow' | 'normal') => void; onAutoRead: () => void
}) {
  const c = copy(language)
  return <section className="settings-page">
    <Back labels={labels} />
    <h1>{labels.voiceSetting}</h1>
    <section className="settings-group"><h2>{labels.voiceSetting}</h2><div className="setting-options">
      <button type="button" aria-pressed={voice === 'female'} onClick={() => onVoice('female')}>{labels.femaleVoice}</button>
      <button type="button" aria-pressed={voice === 'male'} onClick={() => onVoice('male')}>{labels.maleVoice}</button>
    </div></section>
    <section className="settings-group"><h2>{labels.speedSetting}</h2><div className="setting-options">
      <button type="button" aria-pressed={speed === 'slow'} onClick={() => onSpeed('slow')}>{labels.slowSpeed}</button>
      <button type="button" aria-pressed={speed === 'normal'} onClick={() => onSpeed('normal')}>{labels.normalSpeed}</button>
    </div></section>
    <Group title={c.newMessages}>
      <Row icon={<MessageSquareText />} title={c.autoRead} hint={c.autoReadHint} pressed={autoRead} onClick={onAutoRead} />
    </Group>
    <section className="panel"><VoiceCheck language={language} voice={voice} speed={speed} /></section>
    <p className="settings-note">{labels.demo}</p>
  </section>
}

export function PrivacySettings({ labels, sharing, onSharing }: { labels: Labels; sharing: boolean; onSharing: () => void }) {
  return <section className="settings-page">
    <Back labels={labels} />
    <h1>{labels.familyPrivacy}</h1>
    <div className="settings-list">
      <Row icon={<ShieldCheck />} title={labels.sharingToggle} hint={sharing ? labels.sharingOn : labels.sharingOff} pressed={sharing} onClick={onSharing} />
    </div>
    <p className="fam-card">{labels.sharingConsent}</p>
    <p className="settings-note">{labels.demo}</p>
  </section>
}
