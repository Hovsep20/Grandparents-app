export function editDistance(left: string[], right: string[]): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let row = 1; row <= left.length; row++) {
    let diagonal = previous[0]
    previous[0] = row
    for (let column = 1; column <= right.length; column++) {
      const above = previous[column]
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (left[row - 1] === right[column - 1] ? 0 : 1),
      )
      diagonal = above
    }
  }
  return previous[right.length]
}

export function wordErrorCount(reference: string, hypothesis: string): { errors: number; words: number } {
  const words = (value: string) => value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const expected = words(reference)
  return { errors: editDistance(expected, words(hypothesis)), words: expected.length }
}

export function characterErrorCount(reference: string, hypothesis: string): { errors: number; characters: number } {
  const chars = (value: string) => Array.from(value.toLowerCase().replace(/\s+/g, ' ').trim())
  const expected = chars(reference)
  return { errors: editDistance(expected, chars(hypothesis)), characters: expected.length }
}
