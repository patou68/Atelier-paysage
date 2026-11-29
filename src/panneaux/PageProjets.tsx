import { useMagasin, useProjet } from '../modele/magasin'
import { SOLS, ZONES, type Client } from '../modele/types'
import { enveloppeProjet, lireFichierProjet } from '../modele/migrations'
import { aire, euro, fmt } from '../calculs/geometrie'
import { Confirmer, Nombre, lireFichier, telecharger } from './Champs'

export function PageProjets() {
  const s = useMagasin()
  const p = useProjet()
  const majClient = (c: Partial<Client>) => s.majProjet((x) => ({ ...x, client: { ...x.client, ...c } }))
  const importer = async () => {
    const contenu = await lireFichier('.json,application/json', 'texte')
    try {
      const projet = lireFichierProjet(JSON.parse(contenu))
      s.importerProjet(projet)
      s.dire(`Projet « ${projet.nom} » importé`)
    } catch (e) { s.dire(e instanceof SyntaxError ? 'Ce fichier n’est pas un fichier JSON lisible.' : (e as Error).message) }
  }
  return (
    <div>
      <h1>Projets</h1>
      <div className="barre-page">
        <button className="primaire" onClick={s.nouveauProjet}>Nouveau projet</button>
        <button onClick={importer}>Importer un projet (JSON)</button>
      </div>
      <div className="cartes">
        {s.projets.map((x) => (
          <div key={x.id} className={`carte${x.id === p.id ? ' active' : ''}`}>
            <h3>{x.nom}</h3>
            <p>{x.client.nom || 'Client non renseigné'}</p>
            <p>{x.client.adresse}</p>
            <p>{x.variantes.length} variante{x.variantes.length > 1 ? 's' : ''} · terrain {fmt(aire(x.variantes[0].terrain), 0)} m² · modifié le {new Date(x.modifieLe).toLocaleDateString('fr-FR')}</p>
            <div className="boutons">
              {x.id === p.id ? <button onClick={() => s.set({ onglet: 'plan' })} className="primaire">Ouvrir le plan</button> : <button onClick={() => s.ouvrirProjet(x.id)}>Ouvrir</button>}
              <button onClick={() => { s.dupliquerProjet(x.id); s.dire('Projet dupliqué : utilisez la copie comme modèle de départ.') }}>Dupliquer</button>
              <button onClick={() => telecharger(`${x.nom}.json`.replace(/[\\/:*?"<>|]/g, ' '), JSON.stringify(enveloppeProjet(x), null, 1), 'application/json')}>Exporter</button>
              <Confirmer libelle="Supprimer" sur={() => s.supprimerProjet(x.id)} />
            </div>
          </div>
        ))}
      </div>

      <h2>Fiche du projet actif</h2>
      <div className="formulaire">
        <label>Nom du projet<input id="pj-nom" value={p.nom} onChange={(e) => s.majProjet((x) => ({ ...x, nom: e.target.value }))} /></label>
        <label>Client<input id="pj-client" value={p.client.nom} onChange={(e) => majClient({ nom: e.target.value })} /></label>
        <label>Adresse du chantier<input id="pj-adresse" value={p.client.adresse} onChange={(e) => majClient({ adresse: e.target.value })} /></label>
        <label>Téléphone<input id="pj-tel" value={p.client.telephone} onChange={(e) => majClient({ telephone: e.target.value })} /></label>
        <label>Courriel<input id="pj-mail" value={p.client.email} onChange={(e) => majClient({ email: e.target.value })} /></label>
        <label>Zone climatique<select id="pj-zone" value={p.client.zone} onChange={(e) => majClient({ zone: e.target.value })}>{ZONES.map((z) => <option key={z.id} value={z.id}>{z.nom}</option>)}</select></label>
        <label>Type de sol<select id="pj-sol" value={p.client.sol} onChange={(e) => majClient({ sol: e.target.value })}>{SOLS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>pH du sol<Nombre id="pj-ph" valeur={p.client.ph} min={3.5} max={9} sur={(n) => majClient({ ph: n })} /></label>
        <label>Exposition dominante<select id="pj-expo" value={p.client.exposition} onChange={(e) => majClient({ exposition: e.target.value as Client['exposition'] })}><option>soleil</option><option>mi-ombre</option><option>ombre</option></select></label>
        <label>Budget TTC du client (€)<Nombre id="pj-budget" valeur={p.client.budget} pas={500} min={0} sur={(n) => majClient({ budget: n })} /></label>
      </div>
      <p className="note">La zone, le sol, le pH et l’exposition alimentent les contrôles de cohérence et le filtre « adaptés à ce jardin ». La latitude de la zone règle la course du soleil en 3D.</p>

      <h2>Variantes</h2>
      <div className="tableau">
        <table>
          <thead><tr><th>Nom</th><th className="n">Objets</th><th /></tr></thead>
          <tbody>
            {p.variantes.map((v) => (
              <tr key={v.id}>
                <td><input aria-label="Nom de la variante" value={v.nom} onChange={(e) => s.majProjet((x) => ({ ...x, variantes: x.variantes.map((y) => (y.id === v.id ? { ...y, nom: e.target.value } : y)) }))} /></td>
                <td className="n">{v.objets.length}</td>
                <td><div className="boutons" style={{ marginTop: 0 }}>
                  {v.id === p.varianteActive ? <span className="badge ok">active</span> : <button onClick={() => { s.majProjet((x) => ({ ...x, varianteActive: v.id })); s.set({ selection: [], passe: [], futur: [] }) }}>Activer</button>}
                  {p.variantes.length > 1 && <Confirmer libelle="Supprimer" sur={() => s.supprimerVariante(v.id)} />}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="barre-page">
        <button onClick={() => s.nouvelleVariante(true)}>Dupliquer la variante active</button>
        <button onClick={() => s.nouvelleVariante(false)}>Nouvelle variante vierge (même terrain)</button>
        <button onClick={() => s.set({ onglet: 'plan', vue: 'comparer' })}>Comparer côte à côte</button>
        {p.client.budget > 0 && <span className="note">Budget client : {euro(p.client.budget)}</span>}
      </div>
    </div>
  )
}
