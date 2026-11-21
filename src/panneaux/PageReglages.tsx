import { useMagasin } from '../modele/magasin'
import type { Entreprise } from '../modele/types'
import { Confirmer, lireFichier, reduireImage } from './Champs'

export function PageReglages() {
  const s = useMagasin()
  const e = s.entreprise
  const maj = (p: Partial<Entreprise>) => s.set({ entreprise: { ...e, ...p } })
  const logo = async () => { const { dataUrl } = await reduireImage(await lireFichier('image/*', 'dataUrl'), 400, 0.9); maj({ logo: dataUrl }) }
  return (
    <div>
      <h1>Réglages</h1>
      <h2>Votre entreprise</h2>
      <p className="chapeau">Ces informations figurent dans le cartouche des plans et l’en-tête des devis et carnets.</p>
      <div className="formulaire">
        <label>Raison sociale<input id="ent-nom" value={e.nom} onChange={(x) => maj({ nom: x.target.value })} /></label>
        <label>Adresse<input id="ent-adresse" value={e.adresse} onChange={(x) => maj({ adresse: x.target.value })} /></label>
        <label>Téléphone<input id="ent-tel" value={e.telephone} onChange={(x) => maj({ telephone: x.target.value })} /></label>
        <label>Courriel<input id="ent-mail" value={e.email} onChange={(x) => maj({ email: x.target.value })} /></label>
        <label>SIRET<input id="ent-siret" value={e.siret} onChange={(x) => maj({ siret: x.target.value })} /></label>
        <div>
          <div className="boutons" style={{ alignItems: 'center' }}>
            {e.logo && <img src={e.logo} alt="Logo de l’entreprise" style={{ height: 48 }} />}
            <button onClick={logo}>{e.logo ? 'Changer le logo' : 'Importer un logo'}</button>
            {e.logo && <button onClick={() => maj({ logo: '' })}>Retirer</button>}
          </div>
        </div>
      </div>
      <h2>Données</h2>
      <p className="chapeau">Projets, base végétale, prix et réglages sont enregistrés dans ce navigateur uniquement. Exportez vos projets en JSON et votre base en CSV pour les sauvegarder ou les transférer sur un autre poste.</p>
      <div className="barre-page"><Confirmer libelle="Tout réinitialiser (projet d’exemple, base et prix d’origine)" sur={() => { s.reinitialiser(); s.dire('Application réinitialisée') }} /></div>
      <h2>Raccourcis clavier du plan</h2>
      <div className="tableau"><table><tbody>
        {[['V, T, M, C', 'Outils sélection, terrain, mesure, cote'], ['2, 3', 'Vue 2D, vue 3D'], ['Suppr', 'Supprimer la sélection'], ['Ctrl + D', 'Dupliquer'], ['R', 'Pivoter de 90°'], ['Flèches', 'Déplacer d’un pas de grille (Maj : 1 m)'], ['Ctrl + Z, Ctrl + Y', 'Annuler, rétablir'], ['Maj + clic', 'Ajouter à la sélection'], ['Entrée, double-clic', 'Terminer un tracé linéaire'], ['Échap', 'Annuler l’action en cours']].map(([k, d]) => <tr key={k}><td><strong>{k}</strong></td><td>{d}</td></tr>)}
      </tbody></table></div>
    </div>
  )
}
