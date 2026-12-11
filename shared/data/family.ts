export type FamilyContact = { id: string; name: string; relationship: string; city: string; timeZone: string; initials: string }

export const demoFamilyContacts: FamilyContact[] = [
  { id: 'aram', name: 'Արամ', relationship: 'son', city: 'Moscow', timeZone: 'Europe/Moscow', initials: 'Ա' },
  { id: 'mariam', name: 'Մարիամ', relationship: 'daughter', city: 'Paris', timeZone: 'Europe/Paris', initials: 'Մ' },
  { id: 'narek', name: 'Նարեկ', relationship: 'grandson', city: 'Yerevan', timeZone: 'Asia/Yerevan', initials: 'Ն' },
]

export function contactLocalTime(contact: FamilyContact, language: 'hy' | 'ru', at = new Date()) {
  return new Intl.DateTimeFormat(language === 'hy' ? 'hy-AM' : 'ru-RU', {
    timeZone: contact.timeZone, hour: '2-digit', minute: '2-digit',
  }).format(at)
}
