export const awardXP = 10
export const qualifyingSeconds = 15
export const ranks = ['Común', 'Guerrero', 'Legendario'] as const
export type Rank = typeof ranks[number]

export function profile(xp: number) {
  const rank: Rank = xp >= 100 ? 'Legendario' : xp >= 30 ? 'Guerrero' : 'Común'
  return { xp, rank, next: xp < 30 ? 30 : xp < 100 ? 100 : null }
}

export const localIdentity = (alias: string) =>
  'local:' + alias.trim().normalize('NFC').toLocaleLowerCase('es')
