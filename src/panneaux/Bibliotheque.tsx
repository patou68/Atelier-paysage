import { useMemo, useState } from 'react'
import { ACCEPTE_FORME_LIBRE, useMagasin, useProjet, type Placement } from '../modele/magasin'
import { CALQUES, ZONES, type Calque, type Vegetal } from '../modele/types'
import { FAMILLES, OUVRAGES } from '../donnees/catalogue'
import { CATEGORIES, nomLatin } from '../donnees/vegetaux'
import { fmt } from '../calculs/geometrie'

const EXPO = { soleil: 'S', 'mi-ombre': 'M', ombre: 'O' } as const

export function adapte(v: Vegetal, c: { zone: string; sol: string; ph: number; exposition: keyof typeof EXPO }) {
  const zone = ZONES.find((z) => z.id === c.zone)
  const annuelle = v.categorie === 'potagere' && v.rusticite > -6
  return v.exposition.includes(EXPO[c.exposition]) && (v.sols.includes('tous') || v.sols.includes(c.sol)) && c.ph >= v.phMin && c.ph <= v.phMax && (annuelle || !zone || v.rusticite <= zone.tempMin)
}

export function Bibliotheque() {
  const s = useMagasin()
  const projet = useProjet()
  const [onglet, setOnglet] = useState<'elements' | 'vegetaux' | 'calques'>('elements')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [pal, setPal] = useState('')
  const [seulAdaptes, setSeulAdaptes] = useState(false)
  const [mode, setMode] = useState<'point' | 'rect' | 'poly' | 'ligne'>('point')
  const [surfaces, setSurfaces] = useState<'rect' | 'poly'>('rect')

  const choisir = (pl: Placement) => s.set({ placement: s.placement?.ref === pl.ref && s.placement.forme === pl.forme ? null : pl, outil: 'selection', selection: [], vue: s.vue === '3d' || s.vue === 'comparer' ? 'split' : s.vue })
  const glisser = (pl: Placement) => (e: React.DragEvent) => { e.dataTransfer.setData('text/plain', JSON.stringify(pl)); e.dataTransfer.effectAllowed = 'copy' }

  const liste = useMemo(() => {
    const t = q.trim().toLowerCase()
    const palette = s.palettes.find((p) => p.id === pal)
    return s.vegetaux.filter((v) => (!cat || v.categorie === cat) && (!palette || palette.vegetaux.includes(v.id)) && (!seulAdaptes || adapte(v, projet.client))
      && (!t || `${v.nomCommun} ${nomLatin(v)}`.toLowerCase().includes(t)))
  }, [s.vegetaux, s.palettes, q, cat, pal, seulAdaptes, projet.client])

  return (
    <aside className="panneau gauche">
      <nav className="onglets-mini">
        {([['elements', 'Éléments'], ['vegetaux', 'Végétaux'], ['calques', 'Calques']] as const).map(([id, nom]) => <button key={id} className={onglet === id ? 'actif' : ''} onClick={() => setOnglet(id)}>{nom}</button>)}
      </nav>
      {onglet === 'elements' && (
        <>
        <div className="filtres">
          <div className="segments" role="group" aria-label="Forme des surfaces">
            <button className={surfaces === 'rect' ? 'actif' : ''} onClick={() => setSurfaces('rect')}>Rectangle</button>
            <button className={surfaces === 'poly' ? 'actif' : ''} onClick={() => setSurfaces('poly')}>Forme libre</button>
          </div>
          <p className="note">{surfaces === 'poly' ? 'Gazon, allées, terrasses, dallages et bassins se tracent point par point.' : 'Les surfaces se posent en rectangle, à redimensionner ensuite.'}</p>
        </div>
        <div className="defile">
          {FAMILLES.map((f) => (
            <div key={f} className="famille">
              <h4>{f}</h4>
              {OUVRAGES.filter((o) => o.famille === f).map((o) => {
                const pl: Placement = { genre: 'ouvrage', ref: o.id, forme: surfaces === 'poly' && o.forme === 'rect' && ACCEPTE_FORME_LIBRE('ouvrage', o.id) ? 'poly' : (o.forme as Placement['forme']) }
                return (
                  <button key={o.id} className={`item${s.placement?.ref === o.id ? ' actif' : ''}`} draggable onDragStart={glisser(pl)} onClick={() => choisir(pl)} title="Cliquez puis posez sur le plan, ou glissez-déposez">
                    <i className={`pastille ${o.forme}`} style={{ background: o.couleur }} />
                    <span>{o.nom}</span>
                    <small>{pl.forme === 'poly' ? 'forme libre' : o.forme === 'rect' ? `${fmt(o.largeur, 1)} × ${fmt(o.profondeur, 1)} m` : o.forme === 'ligne' ? 'linéaire' : 'ponctuel'}</small>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        </>
      )}
      {onglet === 'vegetaux' && (
        <>
          <div className="filtres">
            <input id="recherche-vegetal" type="search" placeholder="Nom commun ou latin" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="duo">
              <select id="filtre-categorie" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie">
                <option value="">Toutes catégories</option>
                {Object.entries(CATEGORIES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
              <select id="filtre-palette" value={pal} onChange={(e) => setPal(e.target.value)} aria-label="Palette">
                <option value="">Toute la base</option>
                {s.palettes.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
              </select>
            </div>
            <label className="coche"><input id="filtre-adaptes" type="checkbox" checked={seulAdaptes} onChange={(e) => setSeulAdaptes(e.target.checked)} />Adaptés à ce jardin (sol, pH, exposition, climat)</label>
            <div className="segments" role="group" aria-label="Mode de plantation">
              {([['point', 'Isolé'], ['rect', 'Massif'], ['poly', 'Massif libre'], ['ligne', 'Haie']] as const).map(([m, n]) => <button key={m} className={mode === m ? 'actif' : ''} onClick={() => setMode(m)}>{n}</button>)}
            </div>
          </div>
          <div className="defile">
            {liste.map((v) => {
              const pl: Placement = { genre: 'vegetal', ref: v.id, forme: mode }
              const ok = adapte(v, projet.client)
              return (
                <button key={v.id} className={`item vegetal${s.placement?.ref === v.id ? ' actif' : ''}`} draggable onDragStart={glisser(pl)} onClick={() => choisir(pl)}>
                  <i className="pastille point" style={{ background: v.couleurFeuillage, boxShadow: v.couleurFleur ? `inset 0 0 0 3px ${v.couleurFleur}` : undefined }} />
                  <span>{v.nomCommun}<em>{nomLatin(v)}</em></span>
                  <small>{fmt(v.hauteur, 1)} × {fmt(v.largeur, 1)} m{!ok && <b title="Ne convient pas aux conditions du jardin"> !</b>}</small>
                </button>
              )
            })}
            {!liste.length && <p className="vide">Aucun végétal ne correspond à ces critères.</p>}
          </div>
        </>
      )}
      {onglet === 'calques' && (
        <div className="defile calques">
          {(Object.keys(CALQUES) as Calque[]).map((c) => (
            <div key={c} className="calque">
              <span>{CALQUES[c]}</span>
              <label className="coche"><input id={`vis-${c}`} type="checkbox" checked={!s.calquesMasques.includes(c)} onChange={(e) => s.set({ calquesMasques: e.target.checked ? s.calquesMasques.filter((x) => x !== c) : [...s.calquesMasques, c] })} />Visible</label>
              <label className="coche"><input id={`ver-${c}`} type="checkbox" checked={s.calquesVerrouilles.includes(c)} onChange={(e) => s.set({ calquesVerrouilles: e.target.checked ? [...s.calquesVerrouilles, c] : s.calquesVerrouilles.filter((x) => x !== c) })} />Verrouillé</label>
            </div>
          ))}
          <p className="note">Le calque « Existant » regroupe tous les objets au statut existant conservé ou à supprimer, quelle que soit leur nature.</p>
        </div>
      )}
    </aside>
  )
}
