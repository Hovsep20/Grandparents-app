const latin: Record<string, string> = {
  "ch'": 'չ', ch: 'չ', sh: 'շ', zh: 'ժ', gh: 'ղ', kh: 'խ', ts: 'ծ', dz: 'ձ',
  a: 'ա', b: 'բ', c: 'ց', d: 'դ', e: 'ե', f: 'ֆ', g: 'գ', h: 'հ', i: 'ի',
  j: 'ջ', k: 'կ', l: 'լ', m: 'մ', n: 'ն', o: 'ո', p: 'պ', q: 'ք', r: 'ր',
  s: 'ս', t: 'տ', u: 'ու', v: 'վ', w: 'վ', x: 'խ', y: 'յ', z: 'զ',
}

const words: Record<string, string> = {
  բարեվ: 'բարեւ',
  zhamy: 'ժամը', zhame: 'ժամը', qanisn: 'քանիսն', e: 'է', qani: 'քանի',
  zangi: 'զանգի', aramin: 'արամին', vcharir: 'վճարիր', luysi: 'լույսի', varcy: 'վարձը',
  свет: 'լույս', սվետ: 'լույս', газ: 'գազ', пенсия: 'թոշակ', պենսիա: 'թոշակ', позвони: 'զանգիր',
}

const numberGroups = [
  ['զրո', 'մեկ', 'երկու', 'երեք', 'չորս', 'հինգ', 'վեց', 'յոթ', 'ութ', 'ինը', 'տասը', 'տասնմեկ', 'տասներկու', 'տասներեք', 'տասնչորս', 'տասնհինգ', 'տասնվեց', 'տասնյոթ', 'տասնութ', 'տասնինը'],
  ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'],
]
const numbers = new Map(numberGroups.flatMap(group => group.map((word, value) => [word, value] as const)))
for (const [index, pair] of [
  ['քսան', 'двадцать'], ['երեսուն', 'тридцать'], ['քառասուն', 'сорок'], ['հիսուն', 'пятьдесят'],
  ['վաթսուն', 'шестьдесят'], ['յոթանասուն', 'семьдесят'], ['ութսուն', 'восемьдесят'], ['իննսուն', 'девяносто'],
].entries()) for (const word of pair) numbers.set(word, (index + 2) * 10)
for (const [index, word] of ['сто','двести','триста','четыреста','пятьсот','шестьсот','семьсот','восемьсот','девятьсот'].entries()) {
  numbers.set(word, (index + 1) * 100)
}
for (const [word, value] of [...numbers]) {
  if (value >= 20 && value < 100 && /^\p{Script=Armenian}+$/u.test(word)) {
    for (let unit = 1; unit < 10; unit++) numbers.set(word + numberGroups[0][unit], value + unit)
  }
}

function numberWords(tokens: string[]) {
  const output: string[] = []
  let total = 0
  let group = 0
  let active = false
  const flush = () => {
    if (active) output.push(String(total + group))
    total = group = 0
    active = false
  }
  for (const token of tokens) {
    const value = numbers.get(token)
    if (value !== undefined) {
      group += value
    } else if (token === 'հարյուր') {
      group = (group || 1) * 100
    } else if (/^(հազար|тысяч[аи]?)$/u.test(token)) {
      total += (group || 1) * 1000
      group = 0
    } else {
      flush()
      output.push(token)
      continue
    }
    active = true
  }
  flush()
  return output.join(' ')
}

export function normalizeUtterance(input: string) {
  const prepared = input.normalize('NFC').toLowerCase()
    .replace(/և/g, 'եւ')
    .replace(/[a-z]+(?:'[a-z]*)?/g, word => words[word] ?? word.replace(/ch'|sh|zh|gh|kh|ts|dz|ch|[a-z]/g, part => latin[part] ?? part))
    .replace(/[՞՛՜]/g, '')
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .trim()
  return numberWords(prepared.split(/\s+/).map(word => words[word] ?? word))
}

export function isTimeQuestion(input: string) {
  return /(?:ժամը.*(?:քանի|ինչքան)|который час|сколько времени)/u.test(normalizeUtterance(input))
}

