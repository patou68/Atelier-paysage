import { useState } from 'react'
import { useMagasin, useVariante } from '../modele/magasin'
import { cote, fmt, rad } from '../calculs/geometrie'
import { equidistanceAuto, penteMax, relief } from '../calculs/relief'
import { Ligne, Nombre, Section } from './Champs'

const DIRECTIONS: [string, number][] = [['le nord', 0], ['le nord-est', 45], ['l’est', 90], ['le sud-est', 135], ['le sud', 180], ['le sud-ouest', 225], ['l’ouest', 270], ['le nord-ouest', 315]]

/** Relief du terrain : résumé, équidistance des courbes, pente uniforme et points cotés. */
export function Relief() {
  const s = useMagasin()
  const v = useVariante()!
  const r = relief(v)
  const [pente, setPente] = useState(3)
  const [sens, setSens] = useState(180)

  /** Donne au terrain une pente constante descendant vers la direction choisie, le point haut gardant l'altitude la plus haute actuelle. */
  const appliquerPente = () => {
    const a = rad(v.nord + sens)
    const d = { x: Math.sin(a), y: -Math.cos(a) } // direction de descente, dans le repère du plan
    const tous = [...v.terrain, ...v.pointsCotes]
    const proj = tous.map((p) => p.x * d.x + p.y * d.y)
    const min = Math.min(...proj)
    const haut = Math.max(0, ...v.terrain.map((p) => p.z ?? 0))
    const z = (p: { x: number; y: number }) => Math.round((haut - ((p.x * d.x + p.y * d.y) - min) * (pente / 100)) * 100) / 100
    s.majVariante((x) => ({ ...x, terrain: x.terrain.map((p) => ({ ...p, z: z(p) })), pointsCotes: x.pointsCotes.map((p) => ({ ...p, z: z(p) })) }))
    s.dire(`Pente de ${fmt(pente, 1)} % vers ${DIRECTIONS.find(([, a]) => a === sens)?.[0]} appliquée. Annulable avec Ctrl+Z.`)
  }
  const majPoint = (id: string, z: number) => s.majVariante((x) => ({ ...x, pointsCotes: x.pointsCotes.map((p) => (p.id === id ? { ...p, z } : p)) }))

  return (
    <Section titre="Relief">
      {r.plat
        ? <p className="note">Terrain plat à la cote {cote(r.zMin)} m. Saisissez l’altitude des sommets ci-dessus, posez des points cotés ou appliquez une pente.</p>
        : <>
          <Ligne nom="Altitudes"><output>{cote(r.zMin)} à {cote(r.zMax)} m</output></Ligne>
          <Ligne nom="Dénivelé"><output>{fmt(r.zMax - r.zMin)} m, pente max. {fmt(penteMax(r), 1)} %</output></Ligne>
          <Ligne nom="Courbes" pour="equidistance">
            <select id="equidistance" value={v.equidistance ?? 0} onChange={(e) => s.majVariante((x) => ({ ...x, equidistance: +e.target.value }))}>
              <option value={0}>Automatique ({fmt(equidistanceAuto(r))} m)</option>
              {[0.1, 0.2, 0.25, 0.5, 1, 2].map((e) => <option key={e} value={e}>Tous les {fmt(e)} m</option>)}
            </select>
          </Ligne>
        </>}

      <h4 className="sous-titre">Points cotés</h4>
      {v.pointsCotes.length === 0 && <p className="note">Aucun. Avec l’outil Terrain (touche T), cliquez dans la parcelle pour en poser un.</p>}
      {v.pointsCotes.map((p, i) => (
        <div key={p.id} className="point-cote">
          <label htmlFor={`pc-${p.id}`}>P{i + 1} <small>{fmt(p.x, 1)} ; {fmt(p.y, 1)}</small></label>
          <Nombre id={`pc-${p.id}`} valeur={p.z} unite="m" pas={0.05} min={-50} max={500} sur={(z) => majPoint(p.id, z)} />
          <button className="danger" aria-label={`Retirer le point P${i + 1}`} onClick={() => s.majVariante((x) => ({ ...x, pointsCotes: x.pointsCotes.filter((q) => q.id !== p.id) }))}>×</button>
        </div>
      ))}
      <div className="boutons"><button onClick={() => s.set({ outil: 'terrain', placement: null, vue: s.vue === '3d' ? 'split' : s.vue })}>Poser des points cotés</button></div>

      <h4 className="sous-titre">Pente uniforme</h4>
      <p className="note">Recalcule les altitudes des sommets et des points cotés. Le point haut garde l’altitude la plus haute actuelle.</p>
      <Ligne nom="Pente" pour="pente-uniforme"><Nombre id="pente-uniforme" valeur={pente} unite="%" pas={0.5} min={0} max={100} sur={setPente} /></Ligne>
      <Ligne nom="Descend vers" pour="sens-pente">
        <select id="sens-pente" value={sens} onChange={(e) => setSens(+e.target.value)}>{DIRECTIONS.map(([n, a]) => <option key={a} value={a}>{n}</option>)}</select>
      </Ligne>
      <div className="boutons"><button onClick={appliquerPente}>Appliquer la pente</button></div>
    </Section>
  )
}
