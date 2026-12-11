/** Hand-drawn style portraits for the demo family, so the prototype ships without photo files. */
type Look = { bg: string; skin: string; shirt: string; hair: string; style: 'short' | 'long' | 'messy'; beard?: boolean }

const looks: Record<string, Look> = {
  aram: { bg: '#cfe0f0', skin: '#e9b98f', shirt: '#2b4a6f', hair: '#2d211b', style: 'short', beard: true },
  mariam: { bg: '#f3d6d0', skin: '#f0c4a0', shirt: '#8a3346', hair: '#4a2a1c', style: 'long' },
  narek: { bg: '#d9e9cf', skin: '#efc39b', shirt: '#2f6b40', hair: '#5a3b24', style: 'messy' },
}

function hair(look: Look) {
  if (look.style === 'long') return {
    back: `<path d="M30 58 Q30 20 60 20 Q90 20 90 58 L94 104 L26 104 Z" fill="${look.hair}"/>`,
    front: `<path d="M37 50 Q40 26 60 25 Q82 26 84 52 Q74 38 60 37 Q46 38 37 50Z" fill="${look.hair}"/>`,
  }
  if (look.style === 'messy') return {
    back: '',
    front: `<path d="M36 50 Q34 24 58 22 Q66 16 72 24 Q88 26 84 50 Q80 36 70 37 Q64 31 56 37 Q44 34 36 50Z" fill="${look.hair}"/>`,
  }
  return { back: '', front: `<path d="M37 48 Q37 24 60 24 Q83 24 83 48 Q78 34 60 34 Q42 34 37 48Z" fill="${look.hair}"/>` }
}

export function portrait(contactId: string) {
  const look = looks[contactId]
  if (!look) return undefined
  const { back, front } = hair(look)
  const beard = look.beard ? `<path d="M40 60 Q42 84 60 86 Q78 84 80 60 Q74 74 60 74 Q46 74 40 60Z" fill="${look.hair}" opacity=".9"/>` : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${look.bg}"/>${back}<path d="M18 120 Q22 90 60 88 Q98 90 102 120Z" fill="${look.shirt}"/><rect x="52" y="74" width="16" height="16" rx="6" fill="${look.skin}"/><ellipse cx="60" cy="56" rx="23" ry="27" fill="${look.skin}"/>${beard}${front}<circle cx="51" cy="56" r="2.6" fill="#2a1d17"/><circle cx="69" cy="56" r="2.6" fill="#2a1d17"/><path d="M52 68 Q60 74 68 68" stroke="#7a3b2c" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
