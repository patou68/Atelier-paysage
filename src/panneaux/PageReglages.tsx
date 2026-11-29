import { useEffect, useState } from 'react'
import { useMagasin } from '../modele/magasin'
import type { Entreprise } from '../modele/types'
import { enveloppeSauvegarde, lireSauvegarde, type DonneesPersistees } from '../modele/migrations'
import { useSauvegarde } from '../modele/stockage'
import { usePwa } from '../pwa'
import { Confirmer, lireFichier, reduireImage, telecharger } from './Champs'

const mo = (n: number) => `${(n / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`

function Stockage() {
  const derniere = useSauvegarde((x) => x.derniere)
  const [estim, setEstim] = useState<{ usage: number; quota: number } | null>(null)
  const [persistant, setPersistant] = useState<boolean | null>(null)
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setEstim({ usage: e.usage ?? 0, quota: e.quota ?? 0 })).catch(() => {})
    navigator.storage?.persisted?.().then(setPersistant).catch(() => {})
  }, [derniere])
  return (
    <>
      {estim && estim.quota > 0 && (
        <>
          <div className="jauge" aria-hidden="true"><i style={{ width: `${Math.max(1, Math.min(100, (estim.usage / estim.quota) * 100))}%` }} /></div>
          <p className="note">{mo(estim.usage)} utilisés sur {mo(estim.quota)} disponibles dans ce navigateur.</p>
        </>
      )}
      <p className="note">
        {derniere ? `Dernier enregistrement à ${new Date(derniere).toLocaleTimeString('fr-FR')}. ` : ''}
        {persistant === true && 'Le navigateur s’est engagé à ne pas effacer ces données automatiquement.'}
        {persistant === false && 'Le navigateur peut effacer ces données s’il manque de place : installez l’application et exportez régulièrement une sauvegarde complète.'}
      </p>
    </>
  )
}

function Installation() {
  const pwa = usePwa()
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (pwa.installee) return <p className="note">L’application est installée sur cet appareil.{pwa.horsLignePret ? ' Elle fonctionne aussi hors connexion.' : ''}</p>
  return (
    <>
      <p className="chapeau">Une fois installée, l’application s’ouvre depuis une icône, dans sa propre fenêtre, et fonctionne sans connexion. Elle se met à jour d’elle-même quand une nouvelle version est publiée.</p>
      {pwa.invitation && <div className="barre-page"><button className="primaire" onClick={pwa.installer}>Installer Atelier Paysage</button></div>}
      {!pwa.invitation && ios && <p className="note">Sur iPad ou iPhone : ouvrez l’application dans Safari, touchez le bouton Partager, puis « Sur l’écran d’accueil ».</p>}
      {!pwa.invitation && !ios && <p className="note">Si aucun bouton d’installation n’apparaît : dans Chrome ou Edge, utilisez l’icône d’installation de la barre d’adresse ou le menu « Installer Atelier Paysage ». L’installation n’est possible que depuis l’adresse web de l’application, pas depuis un fichier ouvert sur le disque.</p>}
    </>
  )
}

export function PageReglages() {
  const s = useMagasin()
  const e = s.entreprise
  const maj = (p: Partial<Entreprise>) => s.set({ entreprise: { ...e, ...p } })
  const [restauration, setRestauration] = useState<DonneesPersistees | null>(null)
  const logo = async () => { const { dataUrl } = await reduireImage(await lireFichier('image/*', 'dataUrl'), 400, 0.9); maj({ logo: dataUrl }) }
  const exporter = () => {
    const d: DonneesPersistees = { projets: s.projets, projetActif: s.projetActif, vegetaux: s.vegetaux, prix: s.prix, entreprise: s.entreprise, palettes: s.palettes }
    const jour = new Date().toISOString().slice(0, 10)
    void telecharger(`Atelier Paysage - sauvegarde ${jour}.json`, JSON.stringify(enveloppeSauvegarde(d)), 'application/json')
  }
  const choisirSauvegarde = async () => {
    const contenu = await lireFichier('.json,application/json', 'texte')
    try { setRestauration(lireSauvegarde(JSON.parse(contenu))) } catch (x) { s.dire(x instanceof SyntaxError ? 'Ce fichier n’est pas un fichier JSON lisible.' : (x as Error).message) }
  }
  return (
    <div>
      <h1>Réglages</h1>
      <p className="version">Atelier Paysage, version {__VERSION__}</p>

      <h2>Installer l’application</h2>
      <Installation />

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

      <h2>Données et sauvegarde</h2>
      <p className="chapeau">Projets, base végétale, prix et réglages sont enregistrés sur cet appareil, dans ce navigateur. Exportez régulièrement une sauvegarde complète : c’est elle qui vous protège d’une perte de l’appareil et qui permet de passer d’un poste à l’autre.</p>
      <Stockage />
      <div className="barre-page">
        <button className="primaire" onClick={exporter}>Exporter une sauvegarde complète</button>
        <button onClick={choisirSauvegarde}>Restaurer une sauvegarde…</button>
      </div>
      {restauration && (
        <div className="carte" role="alertdialog" aria-label="Confirmer la restauration">
          <h3>Remplacer les données de cet appareil ?</h3>
          <p>La sauvegarde contient {restauration.projets.length} projet{restauration.projets.length > 1 ? 's' : ''} ({restauration.projets.map((p) => p.nom).join(', ')}){restauration.vegetaux ? `, ${restauration.vegetaux.length} fiches végétales` : ''}. Les données actuelles seront remplacées : exportez-les d’abord si besoin.</p>
          <div className="boutons">
            <button className="danger" onClick={() => { s.restaurer(restauration); setRestauration(null); s.dire('Sauvegarde restaurée') }}>Remplacer par la sauvegarde</button>
            <button onClick={() => setRestauration(null)}>Annuler</button>
          </div>
        </div>
      )}
      <div className="barre-page"><Confirmer libelle="Tout réinitialiser (projet d’exemple, base et prix d’origine)" sur={() => { s.reinitialiser(); s.dire('Application réinitialisée') }} /></div>

      <h2>Raccourcis clavier du plan</h2>
      <div className="tableau"><table><tbody>
        {[['V, T, M, C', 'Outils sélection, terrain, mesure, cote'], ['2, 3', 'Vue 2D, vue 3D'], ['Suppr', 'Supprimer la sélection'], ['Ctrl + D', 'Dupliquer'], ['R', 'Pivoter de 90°'], ['Flèches', 'Déplacer d’un pas de grille (Maj : 1 m)'], ['Ctrl + Z, Ctrl + Y', 'Annuler, rétablir'], ['Maj + clic', 'Ajouter à la sélection'], ['Entrée, double-clic', 'Terminer un tracé linéaire'], ['Échap', 'Annuler l’action en cours']].map(([k, d]) => <tr key={k}><td><strong>{k}</strong></td><td>{d}</td></tr>)}
      </tbody></table></div>
    </div>
  )
}
