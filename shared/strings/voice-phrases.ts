export const fixedVoicePhrases = {
  hy: {
    greeting: 'Բարև։ Ես Տատիկն եմ։ Ինչո՞վ կարող եմ օգնել։',
    notHeard: 'Չլսեցի։ Խնդրում եմ, մի քիչ ավելի բարձր ասեք։',
    scamCode: 'Բանկը երբեք կոդ չի հարցնում։ Ոչ մեկին կոդը մի՛ ասեք։',
    calmMode: 'Եկեք մի փոքր հանգստանանք և զանգենք Արամին։ Շտապելու կարիք չկա։',
  },
  ru: {
    greeting: 'Здравствуйте. Я Татик. Чем я могу помочь?',
    notHeard: 'Я не расслышала. Пожалуйста, повторите немного громче.',
    scamCode: 'Банк никогда не спрашивает код. Не сообщайте код никому.',
    calmMode: 'Давайте немного подождём и позвоним Араму. Спешить не нужно.',
  },
} as const

export type VoiceLanguage = keyof typeof fixedVoicePhrases
export type VoiceStyle = 'female' | 'male'
export type FixedPhraseId = keyof typeof fixedVoicePhrases.hy

export function fixedPhraseId(language: VoiceLanguage, text: string): FixedPhraseId | undefined {
  return (Object.keys(fixedVoicePhrases[language]) as FixedPhraseId[])
    .find(id => fixedVoicePhrases[language][id] === text)
}
