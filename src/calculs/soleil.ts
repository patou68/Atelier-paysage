import { rad } from './geometrie'

const JOUR_DU_MOIS = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349]

/** Position du soleil (heure solaire) : élévation et azimut depuis le nord, sens horaire, en degrés. */
export function positionSoleil(mois: number, heure: number, latitude: number) {
  const n = JOUR_DU_MOIS[mois - 1]
  const decl = rad(23.44) * Math.sin((2 * Math.PI * (284 + n)) / 365)
  const phi = rad(latitude)
  const H = rad(15 * (heure - 12))
  const elevation = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H))
  const azimutSud = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi))
  return { elevation: (elevation * 180) / Math.PI, azimut: ((azimutSud * 180) / Math.PI + 180 + 360) % 360 }
}

/** Direction vers le soleil dans le repère 3D (x plan, y haut, z = y plan), selon l'orientation du nord du plan. */
export function directionSoleil(mois: number, heure: number, latitude: number, nord: number): [number, number, number] {
  const { elevation, azimut } = positionSoleil(mois, heure, latitude)
  const n = rad(nord), a = rad(azimut), e = rad(elevation)
  const nx = Math.sin(n), nz = -Math.cos(n) // nord
  const ex = Math.cos(n), ez = Math.sin(n) // est
  const h = Math.cos(e)
  return [(nx * Math.cos(a) + ex * Math.sin(a)) * h, Math.sin(e), (nz * Math.cos(a) + ez * Math.sin(a)) * h]
}

export function dureeJour(mois: number, latitude: number) {
  const decl = rad(23.44) * Math.sin((2 * Math.PI * (284 + JOUR_DU_MOIS[mois - 1])) / 365)
  const x = -Math.tan(rad(latitude)) * Math.tan(decl)
  return (2 * Math.acos(Math.max(-1, Math.min(1, x))) * 12) / Math.PI
}
