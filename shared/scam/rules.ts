export type ScamSignal = 'secret-code' | 'blocked-card' | 'pension-error' | 'relative-danger' | 'urgency' | 'install-or-link' | 'prize-or-refund' | 'unknown-foreign-number'
export type ScamInput = { text: string; unknownForeignNumber?: boolean }
export type ScamAssessment = { score: number; threshold: number; signals: ScamSignal[]; suspicious: boolean }

export const scamThreshold = 4

const rules: Array<{ signal: ScamSignal; weight: number; matches: RegExp; flag?: (input: ScamInput) => boolean }> = [
  { signal: 'secret-code', weight: 5, matches: /կոդ|ծածկագիր|գաղտնաբառ|pin|парол|код|sms.?code/iu },
  { signal: 'blocked-card', weight: 4, matches: /քարտ.{0,20}(արգելափակ|փակ)|արգելափակ.{0,20}քարտ|карт.{0,24}заблокир|заблокир.{0,24}карт/iu },
  { signal: 'pension-error', weight: 5, matches: /թոշակ.{0,30}(սխալ|հաշվ|շտկ)|կենսաթոշակ.{0,30}(սխալ|հաշվ)|пенсион.{0,35}(ошиб|сч[её]т)|пфр.{0,30}ошиб/iu },
  { signal: 'relative-danger', weight: 5, matches: /(թոռ|որդի|աղջիկ|հարազատ).{0,35}(վթար|պատահար|բանտ|ոստիկան)|(?:внук|сын|дочь|родственник).{0,35}(?:авари|полици|задерж|бед[её])/iu },
  { signal: 'urgency', weight: 1, matches: /շտապ|հիմա|անհապաղ|срочно|немедленно|прямо сейчас/iu },
  { signal: 'install-or-link', weight: 2, matches: /հղում|սեղմիր|սեղմեք|տեղադրիր|տեղադրեք|հավելված|ссылк|нажми|установи|приложени|кликни/iu },
  { signal: 'prize-or-refund', weight: 3, matches: /մրցանակ|շահել|շահում|վերադարձ|փոխհատուցում|приз|выигрыш|возврат|компенсац/iu },
  { signal: 'unknown-foreign-number', weight: 1, matches: /$^/u, flag: input => Boolean(input.unknownForeignNumber) },
]

export function assessScam(input: ScamInput): ScamAssessment {
  const signals = rules.filter(rule => rule.flag ? rule.flag(input) : rule.matches.test(input.text)).map(rule => rule.signal)
  const score = rules.reduce((total, rule) => total + (signals.includes(rule.signal) ? rule.weight : 0), 0)
  return { score, threshold: scamThreshold, signals, suspicious: score >= scamThreshold }
}
