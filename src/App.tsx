import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useMagasin, useProjet, useVariante, type Onglet, type Vue } from './modele/magasin'
import { Plan2D } from './vue2d/Plan2D'
import { Bibliotheque } from './panneaux/Bibliotheque'
import { Proprietes } from './panneaux/Proprietes'
import { PageVegetaux } from './panneaux/PageVegetaux'
import { PageChiffrage } from './panneaux/PageChiffrage'
import { PageCalendrier } from './panneaux/PageCalendrier'
import { PageDocuments } from './panneaux/PageDocuments'
import { PageProjets } from './panneaux/PageProjets'
import { PageReglages } from './panneaux/PageReglages'
import { calculerDevis } from './calculs/metre'
import { controler } from './calculs/controles'
import { euro } from './calculs/geometrie'
import { quantite } from './calculs/vegetation'
import { useSauvegarde } from './modele/stockage'
import { usePwa } from './pwa'

const Scene3D = lazy(() => import('./vue3d/Scene3D'))

const ONGLETS: [Onglet, string][] = [['plan', 'Plan'], ['vegetaux', 'Végétaux'], ['chiffrage', 'Métré et devis'], ['calendrier', 'Calendrier'], ['documents', 'Documents'], ['projets', 'Projets'], ['reglages', 'Réglages']]
const VUES: [Vue, string][] = [['2d', '2D'], ['3d', '3D'], ['split', '2D + 3D'], ['comparer', 'Comparer']]

function Comparaison() {
  const s = useMagasin()
  const p = useProjet()
  const [g, setG] = useState(p.variantes[0].id)
  const [d, setD] = useState(p.variantes[1]?.id ?? p.variantes[0].id)
  const colonne = (id: string, set: (x: string) => void, cle: string) => {
    const v = p.variantes.find((x) => x.id === id) ?? p.variantes[0]
    const devis = calculerDevis(p, v, s.vegetaux, s.prix)
    const plants = v.objets.filter((o) => o.genre === 'vegetal' && o.statut === 'projete').reduce((n, o) => n + quantite(o, s.vegetaux.find((x) => x.id === o.ref)), 0)
    const alertes = controler(v, p.client, s.vegetaux).filter((a) => a.niveau === 'alerte').length
    return (
      <div className="compare-col">
        <div className="compare-tete">
          <select id={`comparer-${cle}`} value={v.id} onChange={(e) => set(e.target.value)} aria-label="Variante">{p.variantes.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</select>
          <dl>
            <div><dt>Total HT</dt><dd>{euro(devis.ht)}</dd></div>
            <div><dt>TTC</dt><dd>{euro(devis.ttc)}</dd></div>
            <div><dt>Plants</dt><dd>{plants}</dd></div>
            <div><dt>Alertes</dt><dd>{alertes}</dd></div>
            {p.client.budget > 0 && <div><dt>Budget</dt><dd className={devis.ttc > p.client.budget ? 'depasse' : 'tenu'}>{devis.ttc > p.client.budget ? `+${euro(devis.ttc - p.client.budget)}` : 'tenu'}</dd></div>}
          </dl>
        </div>
        <Plan2D variante={v} lectureSeule />
      </div>
    )
  }
  if (p.variantes.length < 2) return <div className="vide-centre"><p>Ce projet n’a qu’une variante. Créez-en une seconde avec le bouton « + Variante » pour les comparer côte à côte.</p></div>
  return <div className="compare">{colonne(g, setG, 'g')}{colonne(d, setD, 'd')}</div>
}

export default function App() {
  const s = useMagasin()
  const p = useProjet()
  const v = useVariante()
  const [volets, setVolets] = useState<'' | 'g' | 'd'>('')

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      const st = useMagasin.getState()
      if (st.onglet !== 'plan') return
      const ctrl = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (ctrl && k === 'z') { e.preventDefault(); if (e.shiftKey) st.retablir(); else st.annuler() }
      else if (ctrl && k === 'y') { e.preventDefault(); st.retablir() }
      else if (ctrl && k === 'd') { e.preventDefault(); st.dupliquer(st.selection) }
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (st.selection.length) { e.preventDefault(); st.supprimer(st.selection) } }
      else if (e.key === 'Escape') st.set({ placement: null, selection: [], outil: 'selection' })
      else if (e.key.startsWith('Arrow') && st.selection.length) {
        e.preventDefault()
        const pas = e.shiftKey ? 1 : st.pasGrille
        const dx = e.key === 'ArrowLeft' ? -pas : e.key === 'ArrowRight' ? pas : 0, dy = e.key === 'ArrowUp' ? -pas : e.key === 'ArrowDown' ? pas : 0
        st.majObjets(st.selection, (o) => ({ x: o.x + dx, y: o.y + dy, points: o.points.map((q) => ({ x: q.x + dx, y: q.y + dy })) }))
      } else if (!ctrl && k === 'r' && st.selection.length) st.majObjets(st.selection, (o) => {
        // Rectangles et points : angle ; formes libres et lignes : rotation des sommets autour de leur centre.
        if (!o.points.length || o.forme === 'rect') return { rotation: (o.rotation + 90) % 360 }
        const c = o.points.reduce((a, p) => ({ x: a.x + p.x / o.points.length, y: a.y + p.y / o.points.length }), { x: 0, y: 0 })
        return { points: o.points.map((p) => ({ x: c.x - (p.y - c.y), y: c.y + (p.x - c.x) })) }
      })
      else if (!ctrl && k === 'v') st.set({ outil: 'selection', placement: null })
      else if (!ctrl && k === 't') st.set({ outil: 'terrain', placement: null })
      else if (!ctrl && k === 'm') st.set({ outil: 'mesure', placement: null })
      else if (!ctrl && k === 'c') st.set({ outil: 'cote', placement: null })
      else if (!ctrl && k === '2') st.set({ vue: '2d' })
      else if (!ctrl && k === '3') st.set({ vue: '3d' })
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [])

  const devis = useMemo(() => (v ? calculerDevis(p, v, s.vegetaux, s.prix) : null), [p, v, s.vegetaux, s.prix])
  const sauvegarde = useSauvegarde()
  const pwa = usePwa()
  if (!sauvegarde.pret) return <div className="demarrage"><p>Ouverture de vos projets…</p></div>
  if (!v) return null

  return (
    <div className="app">
      <header className="barre">
        <div className="marque"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 22V11M12 11C12 6 8 3 3 3c0 5 3 8 9 8Zm0 3c0-4 3-7 9-7 0 5-3 7-9 7Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg><span>Atelier Paysage</span></div>
        <button className="projet-nom" onClick={() => s.set({ onglet: 'projets' })} title="Ouvrir la fiche du projet">{p.nom}</button>
        <select id="variante" className="variante" value={v.id} aria-label="Variante" onChange={(e) => { s.majProjet((x) => ({ ...x, varianteActive: e.target.value })); s.set({ selection: [], passe: [], futur: [] }) }}>
          {p.variantes.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
        </select>
        <button title="Créer une variante à partir de celle-ci" onClick={() => s.nouvelleVariante(true)}>+ Variante</button>
        <nav className="onglets">
          {ONGLETS.map(([id, nom]) => <button key={id} className={s.onglet === id ? 'actif' : ''} onClick={() => s.set({ onglet: id })}>{nom}</button>)}
        </nav>
        {devis && <button className="total" title="Total du devis, mis à jour à chaque modification du plan" onClick={() => s.set({ onglet: 'chiffrage' })}>{euro(devis.ht)} HT</button>}
      </header>

      {sauvegarde.erreur && (
        <div className="bandeau alerte" role="alert">
          <strong>Enregistrement impossible.</strong> {sauvegarde.erreur}
          <button onClick={() => s.set({ onglet: 'reglages' })}>Exporter une sauvegarde</button>
        </div>
      )}
      {pwa.majDispo && (
        <div className="bandeau info" role="status">
          Une nouvelle version d’Atelier Paysage est prête.
          <button className="primaire" onClick={pwa.mettreAJour}>Mettre à jour</button>
        </div>
      )}
      {s.onglet === 'plan' ? (
        <>
          <div className="sous-barre">
            <button className="volet-btn" onClick={() => setVolets(volets === 'g' ? '' : 'g')}>Bibliothèque</button>
            <div className="segments">
              {VUES.map(([id, nom]) => <button key={id} className={s.vue === id ? 'actif' : ''} onClick={() => s.set({ vue: id })}>{nom}</button>)}
            </div>
            <button onClick={s.annuler} disabled={!s.passe.length} title="Annuler (Ctrl+Z)">Annuler</button>
            <button onClick={s.retablir} disabled={!s.futur.length} title="Rétablir (Ctrl+Y)">Rétablir</button>
            <span className="raccourcis">Suppr · Ctrl+D dupliquer · R pivoter · flèches déplacer</span>
            <button className="volet-btn" onClick={() => setVolets(volets === 'd' ? '' : 'd')}>Propriétés</button>
          </div>
          <main className={`atelier volet-${volets}`}>
            <Bibliotheque />
            <div className={`centre vue-${s.vue}`}>
              {s.vue === 'comparer' ? <Comparaison /> : (
                <>
                  {s.vue !== '3d' && <Plan2D />}
                  {s.vue !== '2d' && <Suspense fallback={<div className="vide-centre"><p>Chargement de la vue 3D…</p></div>}><Scene3D /></Suspense>}
                </>
              )}
            </div>
            <Proprietes />
          </main>
        </>
      ) : (
        <main className="page">
          {s.onglet === 'vegetaux' && <PageVegetaux />}
          {s.onglet === 'chiffrage' && <PageChiffrage />}
          {s.onglet === 'calendrier' && <PageCalendrier />}
          {s.onglet === 'documents' && <PageDocuments />}
          {s.onglet === 'projets' && <PageProjets />}
          {s.onglet === 'reglages' && <PageReglages />}
        </main>
      )}
      {s.message && <div className="toast" role="status">{s.message}</div>}
    </div>
  )
}
