import { AlertTriangle, Users } from 'lucide-react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { portrait } from '../../../shared/data/avatars'
import { demoFamilyContacts } from '../../../shared/data/family'
import { familyGroupId } from '../../../shared/chat/chat'

export const photosStorageKey = 'tatik-family-photos-v1'

type PhotoState = { photos: Record<string, string>; setPhoto: (id: string, url: string) => void; removePhoto: (id: string) => void }
export const usePhotos = create<PhotoState>()(persist((set) => ({
  photos: {},
  setPhoto: (id, url) => set(({ photos }) => ({ photos: { ...photos, [id]: url } })),
  removePhoto: (id) => set(({ photos }) => {
    const next = { ...photos }
    delete next[id]
    return { photos: next }
  }),
}), { name: photosStorageKey }))

/** Square-crops and shrinks a chosen picture so it can be kept on the device. */
export function resizePhoto(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const side = Math.min(image.naturalWidth, image.naturalHeight)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      canvas.getContext('2d')!.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image could not be read')) }
    image.src = url
  })
}

/** One avatar everywhere in the Family section: own photo → drawn portrait → initial. */
export function Avatar({ id, className = '' }: { id: string; className?: string }) {
  const photo = usePhotos(state => state.photos[id])
  const classes = 'contact-avatar ' + className
  if (id === familyGroupId) return <span className={classes} aria-hidden="true"><Users /></span>
  const contact = demoFamilyContacts.find(item => item.id === id)
  if (!contact) return <span className={classes + ' avatar-stranger'} aria-hidden="true"><AlertTriangle /></span>
  const src = photo ?? portrait(id)
  return <span className={classes} aria-hidden="true">{src ? <img src={src} alt="" /> : contact.initials}</span>
}
