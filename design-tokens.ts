export const design = {
  tap: 'max(72px, 4.5rem)', // Fitts’ law and tremor
  tile: 'max(150px, 9.375rem)', // Fitts’ law
  body: 'max(22px, 1.375rem)', // Ageing vision
  heading: 'max(32px, 2rem)',
  line: '1.4',
  ink: '#183a2c', // AAA contrast on cream and amber
  paper: '#fffaf0',
  undoSeconds: 10, // Error tolerance
  maxChoices: 6, // Hick’s law
} as const
export const tiles = ['family','bills','paper','medicine','services','help'] as const
