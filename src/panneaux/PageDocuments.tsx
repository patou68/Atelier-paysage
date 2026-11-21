import { useState } from 'react'
import type { jsPDF } from 'jspdf'
import { useMagasin, useProjet, useVariante } from '../modele/magasin'
import { pdfCarnet, pdfDevis, pdfPlan, pdfPlantation, pdfSynthese, type Contexte } from '../exports/pdf'
import { telecharger } from './Champs'

export function PageDocuments() {
  const s = useMagasin()
  const p = useProjet()
  const v = useVariante()!
  const [format, setFormat] = useState<'a4' | 'a3'>('a3')
  const c: Contexte = { projet: p, variante: v, vegetaux: s.vegetaux, prix: s.prix, entreprise: s.entreprise, captures: s.captures }
  const nom = (suffixe: string) => `${p.nom} - ${suffixe}.pdf`.replace(/[\\/:*?"<>|]/g, ' ')
  const sortir = async (doc: jsPDF, suffixe: string, info = '') => {
    const ok = await telecharger(nom(suffixe), doc.output('blob'), 'application/pdf')
    s.dire(ok ? `« ${suffixe} » généré${info}` : 'Enregistrement annulé')
  }
  const plan = (plantation: boolean) => {
    const r = plantation ? pdfPlantation(c, format, s.echelle) : pdfPlan(c, format, s.echelle)
    sortir(r.doc, plantation ? 'Plan de plantation' : 'Plan de masse', r.echelle !== s.echelle ? `. Le plan ne tient pas au 1/${s.echelle} en ${format.toUpperCase()} : édité au 1/${r.echelle}.` : ` au 1/${r.echelle}`)
  }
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
        <div className="carte"><h3>Plan de masse</h3><p>Plan vectoriel à l’échelle avec cartouche, légende, nord, barre d’échelle et cotes du terrain.</p><div className="boutons"><button className="primaire" onClick={() => plan(false)}>Générer le PDF</button></div></div>
        <div className="carte"><h3>Plan de plantation</h3><p>Végétaux repérés par numéro, suivis de la nomenclature : nom latin, conditionnement, quantité.</p><div className="boutons"><button className="primaire" onClick={() => plan(true)}>Générer le PDF</button></div></div>
        <div className="carte"><h3>Devis</h3><p>Devis par lots avec quantités issues du métré, prix de vente, TVA et totaux.</p><div className="boutons"><button className="primaire" onClick={() => sortir(pdfDevis(c), 'Devis')}>Générer le PDF</button></div></div>
        <div className="carte"><h3>Carnet d’entretien</h3><p>Calendrier annuel des interventions et fiches des végétaux avec leurs points de vigilance.</p><div className="boutons"><button className="primaire" onClick={() => sortir(pdfCarnet(c), 'Carnet d’entretien')}>Générer le PDF</button></div></div>
        <div className="carte"><h3>Note de synthèse illustrée</h3><p>Contexte du jardin, surfaces, montant, points à arbitrer et vues 3D capturées ({s.captures.length}).</p><div className="boutons"><button className="primaire" onClick={() => sortir(pdfSynthese(c), 'Note de synthèse')}>Générer le PDF</button></div></div>
        <div className="carte"><h3>Fichier du projet</h3><p>Export JSON complet du projet et de ses variantes, à archiver ou à rouvrir sur un autre poste.</p><div className="boutons"><button onClick={() => telecharger(`${p.nom}.json`.replace(/[\\/:*?"<>|]/g, ' '), JSON.stringify(p, null, 1), 'application/json')}>Exporter en JSON</button></div></div>
      </div>
      <h2>Vues 3D capturées</h2>
      {s.captures.length === 0 && <p className="note">Aucune capture pour l’instant. Dans la vue 3D, cadrez puis cliquez « Capturer la vue » : l’image s’ajoute ici et à la note de synthèse. Les captures ne sont pas conservées après fermeture de l’application.</p>}
      <div className="captures">
        {s.captures.map((cap, i) => <figure key={i}><img src={cap} alt={`Vue 3D ${i + 1}`} /><button onClick={() => s.set({ captures: s.captures.filter((_, j) => j !== i) })} aria-label="Retirer la capture">×</button></figure>)}
      </div>
    </div>
  )
}
