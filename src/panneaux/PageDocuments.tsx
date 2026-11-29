import { useState } from 'react'
import type { jsPDF } from 'jspdf'
import { enveloppeProjet } from '../modele/migrations'
import { useMagasin, useProjet, useVariante } from '../modele/magasin'
import type { Contexte } from '../exports/pdf'
import { telecharger } from './Champs'

export function PageDocuments() {
  const s = useMagasin()
  const p = useProjet()
  const v = useVariante()!
  const [format, setFormat] = useState<'a4' | 'a3'>('a3')
  const [enCours, setEnCours] = useState('')
  const c: Contexte = { projet: p, variante: v, vegetaux: s.vegetaux, prix: s.prix, entreprise: s.entreprise, captures: p.captures }
  const nom = (suffixe: string) => `${p.nom} - ${suffixe}.pdf`.replace(/[\\/:*?"<>|]/g, ' ')
  /** Le module PDF (jsPDF) n'est chargé qu'au premier export, pour alléger l'ouverture de l'application. */
  const generer = async (suffixe: string, fabriquer: (m: typeof import('../exports/pdf')) => jsPDF | { doc: jsPDF; echelle: number }) => {
    setEnCours(suffixe)
    try {
      const m = await import('../exports/pdf')
      const r = fabriquer(m)
      if ('doc' in r) await sortir(r.doc, suffixe, r.echelle !== s.echelle ? `. Le plan ne tient pas au 1/${s.echelle} en ${format.toUpperCase()} : édité au 1/${r.echelle}.` : ` au 1/${r.echelle}`)
      else await sortir(r, suffixe)
    } catch {
      s.dire('La génération du PDF a échoué. Vérifiez votre connexion si l’application vient d’être mise à jour, puis réessayez.')
    } finally { setEnCours('') }
  }
  const sortir = async (doc: jsPDF, suffixe: string, info = '') => {
    const ok = await telecharger(nom(suffixe), doc.output('blob'), 'application/pdf')
    s.dire(ok ? `« ${suffixe} » généré${info}` : 'Enregistrement annulé')
  }
  const plan = (plantation: boolean) => generer(plantation ? 'Plan de plantation' : 'Plan de masse', (m) => (plantation ? m.pdfPlantation(c, format, s.echelle) : m.pdfPlan(c, format, s.echelle)))
  const bouton = (suffixe: string, action: () => void) => <button className="primaire" disabled={!!enCours} onClick={action}>{enCours === suffixe ? 'Génération…' : 'Générer le PDF'}</button>
  const verifiees = v.objets.filter((o) => o.genre === 'vegetal').map((o) => s.vegetaux.find((x) => x.id === o.ref)).filter((x) => x && !x.verifiee)
  const nonVerifiees = new Set(verifiees.map((x) => x!.id)).size

  return (
    <div>
      <h1>Documents à remettre au client</h1>
      <p className="chapeau">{p.nom}, {v.nom}. Les documents reprennent le logo et les coordonnées saisis dans les réglages.</p>
      {nonVerifiees > 0 && <p className="badge attention">{nonVerifiees} végétaux du projet ont une fiche non vérifiée : relisez-les avant diffusion.</p>}
      <div className="barre-page">
        <label htmlFor="doc-format">Format des plans</label>
        <select id="doc-format" value={format} onChange={(e) => setFormat(e.target.value as 'a4' | 'a3')}><option value="a4">A4 paysage</option><option value="a3">A3 paysage</option></select>
        <label htmlFor="doc-echelle">Échelle</label>
        <select id="doc-echelle" value={s.echelle} onChange={(e) => s.set({ echelle: +e.target.value })}>{[50, 100, 200, 500].map((e) => <option key={e} value={e}>1/{e}</option>)}</select>
      </div>
      <div className="cartes">
        <div className="carte"><h3>Plan de masse</h3><p>Plan vectoriel à l’échelle avec cartouche, légende, nord, barre d’échelle et cotes du terrain.</p><div className="boutons">{bouton('Plan de masse', () => plan(false))}</div></div>
        <div className="carte"><h3>Plan de plantation</h3><p>Végétaux repérés par numéro, suivis de la nomenclature : nom latin, conditionnement, quantité.</p><div className="boutons">{bouton('Plan de plantation', () => plan(true))}</div></div>
        <div className="carte"><h3>Devis</h3><p>Devis par lots avec quantités issues du métré, prix de vente, TVA et totaux.</p><div className="boutons">{bouton('Devis', () => generer('Devis', (m) => m.pdfDevis(c)))}</div></div>
        <div className="carte"><h3>Carnet d’entretien</h3><p>Calendrier annuel des interventions et fiches des végétaux avec leurs points de vigilance.</p><div className="boutons">{bouton('Carnet d’entretien', () => generer('Carnet d’entretien', (m) => m.pdfCarnet(c)))}</div></div>
        <div className="carte"><h3>Note de synthèse illustrée</h3><p>Contexte du jardin, surfaces, montant, points à arbitrer et vues 3D capturées ({p.captures.length}).</p><div className="boutons">{bouton('Note de synthèse', () => generer('Note de synthèse', (m) => m.pdfSynthese(c)))}</div></div>
        <div className="carte"><h3>Fichier du projet</h3><p>Export JSON complet du projet et de ses variantes, à archiver ou à rouvrir sur un autre poste.</p><div className="boutons"><button onClick={() => telecharger(`${p.nom}.json`.replace(/[\\/:*?"<>|]/g, ' '), JSON.stringify(enveloppeProjet(p), null, 1), 'application/json')}>Exporter en JSON</button></div></div>
      </div>
      <h2>Vues 3D capturées</h2>
      {p.captures.length === 0 && <p className="note">Aucune capture pour l’instant. Dans la vue 3D, cadrez puis cliquez « Capturer la vue » : l’image est enregistrée avec le projet et reprise dans la note de synthèse.</p>}
      <div className="captures">
        {p.captures.map((cap, i) => <figure key={i}><img src={cap} alt={`Vue 3D ${i + 1}`} /><button onClick={() => s.retirerCapture(i)} aria-label="Retirer la capture">×</button></figure>)}
      </div>
    </div>
  )
}
