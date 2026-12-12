import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, FileSearch, Pill, ShieldAlert, WalletCards, RotateCcw } from 'lucide-react'
import { demoResetKeys, familyResetBoundaryKey } from '../../../shared/demo/reset'

const copy = {
  hy: {
    title: 'Ներկայացման ռեժիմ', intro: 'Հինգ կարճ սցենար՝ ցուցադրելու Տատիկի հիմնական հոսքերը։ Բոլորը demo են։', reset: 'Վերակայել demo տվյալները',
    confirmTitle: 'Վերակայե՞լ demo տվյալները', confirm: 'Կմաքրվեն demo հաշիվները, դեղերը, առողջության էջն ու օրագիրը, պայմանավորվածություններն ու check-in-երը։ Անձնական Հիշողությունների օրագիրը կմնա։', yes: 'Վերակայել', no: 'Չեղարկել', done: 'Demo վիճակը վերակայվեց։',
    scenarios: [
      { title: 'Ընտանիք և խնամք', steps: ['Նշել այսօրվա ստուգումը', 'Տեսնել յոթօրյա առաջընթացը', 'Փորձել SOS demo ազդանշանը'], route: '/elder/medicine/diary', action: 'Բացել խնամքի սցենարը' },
      { title: 'Դեղեր և առողջություն', steps: ['Տեսնել այսօրվա խորհուրդները', 'Գտնել մետֆորմին մոտակա դեղատանը', 'Հարցնել՝ «Կարո՞ղ եմ իբուպրոֆեն խմել»'], route: '/elder/medicine', action: 'Բացել դեղերը' },
      { title: 'Խարդախ հաղորդագրություն', steps: ['Ընտրել կասկածելի SMS', 'Տեսնել բացատրելի զգուշացումը', 'Փորձել անվտանգ հաջորդ քայլը'], route: '/elder/help', action: 'Բացել պաշտպանությունը' },
      { title: 'Փաստաթուղթ կարդալ', steps: ['Ընտրել վեց demo նմուշներից', 'Տեսնել OCR fallback-ը', 'Կարդալ վստահության զգուշացումը'], route: '/elder/paper', action: 'Բացել փաստաթուղթը' },
      { title: 'Հաշվի վճարում', steps: ['Կարդալ հաշվի գումարը', 'Հաստատել demo վճարումը', 'Փորձել 10 վայրկյանի հետարկումը'], route: '/elder/bills', action: 'Բացել հաշիվները' },
    ],
  },
  ru: {
    title: 'Режим презентации', intro: 'Пять коротких сценариев для показа основных функций Татика. Всё работает в демо-режиме.', reset: 'Сбросить демо-данные',
    confirmTitle: 'Сбросить демо-данные?', confirm: 'Будут очищены демо-счета, лекарства, страница здоровья и дневник, записи и отметки. Личный журнал воспоминаний останется.', yes: 'Сбросить', no: 'Отмена', done: 'Демо-состояние сброшено.',
    scenarios: [
      { title: 'Семья и забота', steps: ['Отметить проверку за сегодня', 'Посмотреть прогресс за неделю', 'Проверить демо-сигнал SOS'], route: '/elder/medicine/diary', action: 'Открыть сценарий заботы' },
      { title: 'Лекарства и здоровье', steps: ['Посмотреть советы на сегодня', 'Найти метформин в ближайшей аптеке', 'Спросить: «Можно ли мне ибупрофен?»'], route: '/elder/medicine', action: 'Открыть лекарства' },
      { title: 'Мошенническое сообщение', steps: ['Выбрать подозрительное SMS', 'Посмотреть объяснение предупреждения', 'Проверить безопасное действие'], route: '/elder/help', action: 'Открыть защиту' },
      { title: 'Чтение документа', steps: ['Выбрать один из шести примеров', 'Посмотреть OCR fallback', 'Проверить предупреждение о точности'], route: '/elder/paper', action: 'Открыть документ' },
      { title: 'Оплата счёта', steps: ['Посмотреть сумму', 'Подтвердить демо-платёж', 'Проверить отмену в течение 10 секунд'], route: '/elder/bills', action: 'Открыть счета' },
    ],
  },
}

const icons = [CalendarCheck, Pill, ShieldAlert, FileSearch, WalletCards]

export function presenterScenarioCount(language: 'hy' | 'ru') {
  return copy[language].scenarios.length
}

export function PresenterView({ language }: { language: 'hy' | 'ru' }) {
  const t = copy[language]
  const [confirmReset, setConfirmReset] = useState(false)
  const [notice, setNotice] = useState('')

  function reset() {
    for (const key of demoResetKeys()) localStorage.removeItem(key)
    localStorage.setItem(familyResetBoundaryKey, new Date().toISOString())
    window.dispatchEvent(new Event('tatik-demo-reset'))
    setConfirmReset(false)
    setNotice(t.done)
  }

  return <section className="presenter-view">
    <header className="presenter-heading"><div><h1>{t.title}</h1><p>{t.intro}</p></div><span className="prototype-badge">DEMO</span></header>
    <div className="scenario-grid">{t.scenarios.map((scenario, index) => {
      const Icon = icons[index]
      return <article className="scenario-card" key={scenario.title}>
        <Icon aria-hidden="true" size={34} /><h2>{scenario.title}</h2><ol>{scenario.steps.map(step => <li key={step}>{step}</li>)}</ol>
        <Link className="scenario-link" to={scenario.route}>{scenario.action}</Link>
      </article>
    })}</div>
    <button className="presenter-reset" type="button" onClick={() => { setNotice(''); setConfirmReset(true) }}><RotateCcw aria-hidden="true" />{t.reset}</button>
    {notice && <p className="care-notice" role="status">{notice}</p>}
    {confirmReset && <section className="reset-dialog" role="alertdialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-description">
      <h2 id="reset-title">{t.confirmTitle}</h2><p id="reset-description">{t.confirm}</p>
      <div className="wellbeing-actions"><button className="yes-button" type="button" onClick={reset}>{t.yes}</button><button type="button" onClick={() => setConfirmReset(false)}>{t.no}</button></div>
    </section>}
  </section>
}
