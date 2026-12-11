import { normalizeUtterance } from './normalize'

export function sharingCommand(input: string): 'pause' | 'resume' | undefined {
  const normalized = normalizeUtterance(input)
  if (/(դադարեցրու.*կիս|մի կիսիր|останови.*обмен|прекрати.*делиться)/u.test(normalized)) return 'pause'
  if (/(միացրու.*կիս|վերսկսիր.*կիս|включи.*обмен|возобнови.*обмен)/u.test(normalized)) return 'resume'
  return undefined
}
