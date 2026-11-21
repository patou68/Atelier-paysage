import { useMemo, useState } from 'react'
import { useMagasin, useProjet } from '../modele/magasin'
import { MOIS, SOLS, type Vegetal } from '../modele/types'
import { CATEGORIES, csvVersVegetaux, formatCond, nomLatin, parseCond, vegetalVide, vegetauxInitiaux, vegetauxVersCsv } from '../donnees/vegetaux'
import { fmt, uid } from '../calculs/geometrie'
import { adapte } from './Bibliotheque'
import { Confirmer, Nombre, lireFichier, telecharger } from './Champs'

const PORTS: Vegetal['port'][] = ['boule', 'cone', 'colonne', 'etale', 'touffe', 'nappe']

function Fiche({ v, fermer }: { v: Vegetal; fermer: () => void }) {
  const s = useMagasin()
  const [f, setF] = useState<Vegetal>(v)
  const [cond, setCond] = useState(formatCond(v.conditionnements).replace(/\|/g, ', '))
  const existe = s.vegetaux.some((x) => x.id === v.id)
  const utilise = s.projets.some((p) => p.variantes.some((x) => x.objets.some((o) => o.ref === v.id)))
  const maj = (p: Partial<Vegetal>) => setF({ ...f, ...p })
  const bascule = (cle: 'exposition' | 'sols', val: string) => maj({ [cle]: f[cle].includes(val) ? f[cle].filter((x) => x !== val) : [...f[cle].filter((x) => x !== 'tous'), val] })
  const enregistrer = () => {
    const fiche = { ...f, conditionnements: parseCond(cond.replace(/,\s*/g, '|')) }
    s.set({ vegetaux: existe ? s.vegetaux.map((x) => (x.id === v.id ? fiche : x)) : [...s.vegetaux, fiche] })
    s.dire('Fiche enregistrée')
    fermer()
  }
  return (
    <div className="modale-fond" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="modale" role="dialog" aria-label="Fiche végétale">
        <header><h2>{f.nomCommun || 'Fiche végétale'}</h2><button onClick={fermer}>Fermer</button></header>
        <div className="formulaire">
          <label>Nom commun<input id="f-nom" value={f.nomCommun} onChange={(e) => maj({ nomCommun: e.target.value })} /></label>
          <label>Genre<input id="f-genre" value={f.genre} onChange={(e) => maj({ genre: e.target.value })} /></label>
          <label>Espèce<input id="f-espece" value={f.espece} onChange={(e) => maj({ espece: e.target.value })} /></label>
          <label>Cultivar<input id="f-cultivar" value={f.cultivar} onChange={(e) => maj({ cultivar: e.target.value })} /></label>
          <label>Catégorie<select id="f-cat" value={f.categorie} onChange={(e) => maj({ categorie: e.target.value as Vegetal['categorie'] })}>{Object.entries(CATEGORIES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          <label>Port (volume 3D)<select id="f-port" value={f.port} onChange={(e) => maj({ port: e.target.value as Vegetal['port'] })}>{PORTS.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Hauteur adulte (m)<Nombre id="f-h" valeur={f.hauteur} min={0.02} sur={(n) => maj({ hauteur: n })} /></label>
          <label>Largeur adulte (m)<Nombre id="f-l" valeur={f.largeur} min={0.02} sur={(n) => maj({ largeur: n })} /></label>
          <label>Croissance<select id="f-cr" value={f.croissance} onChange={(e) => maj({ croissance: e.target.value as Vegetal['croissance'] })}><option>lente</option><option>moyenne</option><option>rapide</option></select></label>
          <label>Feuillage<select id="f-fe" value={f.feuillage} onChange={(e) => maj({ feuillage: e.target.value as Vegetal['feuillage'] })}><option>caduc</option><option>persistant</option><option>semi-persistant</option></select></label>
          <label>Besoin en eau<select id="f-eau" value={f.eau} onChange={(e) => maj({ eau: e.target.value as Vegetal['eau'] })}><option value="faible">faible</option><option value="moyen">moyen</option><option value="eleve">élevé</option></select></label>
          <label>Rusticité (°C)<Nombre id="f-rus" valeur={f.rusticite} pas={1} sur={(n) => maj({ rusticite: n })} /></label>
          <label>pH minimum<Nombre id="f-phmin" valeur={f.phMin} min={3} max={9} sur={(n) => maj({ phMin: n })} /></label>
          <label>pH maximum<Nombre id="f-phmax" valeur={f.phMax} min={3} max={9} sur={(n) => maj({ phMax: n })} /></label>
          <label>Début de floraison<select id="f-fd" value={f.floraisonDebut} onChange={(e) => maj({ floraisonDebut: +e.target.value })}><option value={0}>Sans objet</option>{MOIS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label>Fin de floraison<select id="f-ff" value={f.floraisonFin} onChange={(e) => maj({ floraisonFin: +e.target.value })}><option value={0}>Sans objet</option>{MOIS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label>Couleur du feuillage<input id="f-cf" type="color" value={f.couleurFeuillage || '#4a8038'} onChange={(e) => maj({ couleurFeuillage: e.target.value })} /></label>
          <label>Couleur de la fleur<input id="f-cfl" type="color" value={f.couleurFleur || '#ffffff'} onChange={(e) => maj({ couleurFleur: e.target.value })} /></label>
          <label>Exposition<span className="boutons">{[['S', 'Soleil'], ['M', 'Mi-ombre'], ['O', 'Ombre']].map(([k, n]) => <button type="button" key={k} className={f.exposition.includes(k) ? 'actif' : ''} onClick={() => bascule('exposition', k)}>{n}</button>)}</span></label>
          <label>Sols<span className="boutons"><button type="button" className={f.sols.includes('tous') ? 'actif' : ''} onClick={() => maj({ sols: ['tous'] })}>tous</button>{SOLS.map((k) => <button type="button" key={k} className={f.sols.includes(k) ? 'actif' : ''} onClick={() => bascule('sols', k)}>{k}</button>)}</span></label>
          <label>Conditionnements et prix (ex. C3L:9, C10L:24)<input id="f-cond" value={cond} onChange={(e) => setCond(e.target.value)} /></label>
          <label>Intérêt pour la biodiversité<input id="f-bio" value={f.biodiversite} onChange={(e) => maj({ biodiversite: e.target.value })} /></label>
          <label>Toxicité, points de vigilance<input id="f-tox" value={f.toxicite} onChange={(e) => maj({ toxicite: e.target.value })} /></label>
          <label className="coche"><input id="f-ver" type="checkbox" checked={f.verifiee} onChange={(e) => maj({ verifiee: e.target.checked })} />Fiche vérifiée par mes soins</label>
        </div>
        <div className="boutons">
          <button className="primaire" onClick={enregistrer}>Enregistrer</button>
          {existe && !utilise && <Confirmer libelle="Supprimer la fiche" sur={() => { s.set({ vegetaux: s.vegetaux.filter((x) => x.id !== v.id) }); fermer() }} />}
          {existe && utilise && <span className="note">Utilisée dans un projet : suppression impossible.</span>}
        </div>
      </div>
    </div>
  )
}

export function PageVegetaux() {
  const s = useMagasin()
  const p = useProjet()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [etat, setEtat] = useState('')
  const [pal, setPal] = useState('')
  const [fiche, setFiche] = useState<Vegetal | null>(null)
  const palette = s.palettes.find((x) => x.id === pal)
  const liste = useMemo(() => {
    const t = q.trim().toLowerCase()
    return s.vegetaux.filter((v) => (!cat || v.categorie === cat) && (!etat || (etat === 'ok') === v.verifiee) && (!t || `${v.nomCommun} ${nomLatin(v)} ${v.biodiversite}`.toLowerCase().includes(t)))
      .sort((a, b) => nomLatin(a).localeCompare(nomLatin(b)))
  }, [s.vegetaux, q, cat, etat])
  const verifiees = s.vegetaux.filter((v) => v.verifiee).length

  const importer = async () => {
    const csv = await lireFichier('.csv,text/csv', 'texte')
    const lus = csvVersVegetaux(csv)
    if (!lus.length) return s.dire('Aucune fiche lisible dans ce fichier. Vérifiez la ligne d’en-tête.')
    const ids = new Set(lus.map((v) => v.id))
    s.set({ vegetaux: [...s.vegetaux.filter((v) => !ids.has(v.id)), ...lus] })
    s.dire(`${lus.length} fiches importées (les fiches de même identifiant sont remplacées)`)
  }
  const basculePalette = (id: string) => palette && s.set({ palettes: s.palettes.map((x) => (x.id !== palette.id ? x : { ...x, vegetaux: x.vegetaux.includes(id) ? x.vegetaux.filter((y) => y !== id) : [...x.vegetaux, id] })) })

  return (
    <div>
      <h1>Base végétale</h1>
      <p className="chapeau">{s.vegetaux.length} fiches, dont {verifiees} vérifiées. Les fiches d’origine ont été générées par IA : relisez-les avant de les faire figurer dans un document client, puis cochez « vérifiée ».</p>
      <div className="barre-page">
        <input id="bv-q" type="search" placeholder="Rechercher un nom, un intérêt…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select id="bv-cat" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie"><option value="">Toutes catégories</option>{Object.entries(CATEGORIES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        <select id="bv-etat" value={etat} onChange={(e) => setEtat(e.target.value)} aria-label="État de vérification"><option value="">Toutes les fiches</option><option value="ok">Vérifiées</option><option value="non">À vérifier</option></select>
        <button className="primaire" onClick={() => setFiche(vegetalVide())}>Ajouter une fiche</button>
        <button onClick={importer}>Importer un CSV</button>
        <button onClick={() => telecharger('base-vegetale.csv', vegetauxVersCsv(s.vegetaux), 'text/csv')}>Exporter en CSV</button>
        <Confirmer libelle="Restaurer la base d’origine" sur={() => s.set({ vegetaux: vegetauxInitiaux() })} />
      </div>
      <div className="barre-page">
        <strong>Palettes favorites</strong>
        <select id="bv-pal" value={pal} onChange={(e) => setPal(e.target.value)} aria-label="Palette"><option value="">Choisir une palette à composer</option>{s.palettes.map((x) => <option key={x.id} value={x.id}>{x.nom} ({x.vegetaux.length})</option>)}</select>
        <button onClick={() => { const id = uid(); s.set({ palettes: [...s.palettes, { id, nom: `Palette ${s.palettes.length + 1}`, vegetaux: [] }] }); setPal(id) }}>Nouvelle palette</button>
        {palette && <><input id="bv-palnom" value={palette.nom} aria-label="Nom de la palette" onChange={(e) => s.set({ palettes: s.palettes.map((x) => (x.id === palette.id ? { ...x, nom: e.target.value } : x)) })} />
          <Confirmer libelle="Supprimer la palette" sur={() => { s.set({ palettes: s.palettes.filter((x) => x.id !== palette.id) }); setPal('') }} /></>}
      </div>
      <div className="tableau">
        <table>
          <thead><tr>{palette && <th>Palette</th>}<th>Nom latin</th><th>Nom commun</th><th>Catégorie</th><th className="n">H × L (m)</th><th>Exposition</th><th>Sol, pH</th><th className="n">Rusticité</th><th>Floraison</th><th>Ce jardin</th><th>Vérifiée</th></tr></thead>
          <tbody>
            {liste.map((v) => (
              <tr key={v.id} className="cliquable" onClick={() => setFiche(v)}>
                {palette && <td onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Dans la palette" checked={palette.vegetaux.includes(v.id)} onChange={() => basculePalette(v.id)} /></td>}
                <td><i className="pastille point" style={{ background: v.couleurFeuillage, display: 'inline-block', verticalAlign: 'middle', marginRight: 6, boxShadow: v.couleurFleur ? `inset 0 0 0 3px ${v.couleurFleur}` : undefined }} /><em>{nomLatin(v)}</em></td>
                <td>{v.nomCommun}</td><td>{CATEGORIES[v.categorie]}</td><td className="n">{fmt(v.hauteur, 1)} × {fmt(v.largeur, 1)}</td>
                <td>{v.exposition.map((e) => ({ S: 'soleil', M: 'mi-ombre', O: 'ombre' })[e]).join(', ')}</td><td>{v.sols.join(', ')} · {fmt(v.phMin, 1)} à {fmt(v.phMax, 1)}</td>
                <td className="n">{v.rusticite} °C</td><td>{v.floraisonDebut ? `${MOIS[v.floraisonDebut - 1]} à ${MOIS[v.floraisonFin - 1]}` : ''}</td>
                <td>{adapte(v, p.client) ? <span className="badge ok">adapté</span> : <span className="badge attention">inadapté</span>}</td>
                <td onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Fiche vérifiée" checked={v.verifiee} onChange={(e) => s.set({ vegetaux: s.vegetaux.map((x) => (x.id === v.id ? { ...x, verifiee: e.target.checked } : x)) })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {fiche && <Fiche v={fiche} fermer={() => setFiche(null)} />}
    </div>
  )
}
