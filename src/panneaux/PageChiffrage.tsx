import { useMemo } from 'react'
import { useMagasin, useProjet, useVariante } from '../modele/magasin'
import { LOTS, type Lot, type Prix } from '../modele/types'
import { nomLatin } from '../donnees/vegetaux'
import { calculerDevis, calculerMetre } from '../calculs/metre'
import { euro, fmt, uid } from '../calculs/geometrie'
import { Nombre } from './Champs'

const CATS: Record<Prix['categorie'], string> = { fourniture: 'Ouvrages (fourniture)', materiau: 'Matériaux et terrassement', 'main-oeuvre': 'Main-d’œuvre', location: 'Location de matériel' }

export function PageChiffrage() {
  const s = useMagasin()
  const p = useProjet()
  const v = useVariante()!
  const m = useMemo(() => calculerMetre(v, s.vegetaux), [v, s.vegetaux])
  const d = useMemo(() => calculerDevis(p, v, s.vegetaux, s.prix), [p, v, s.vegetaux, s.prix])
  const majLibre = (id: string, patch: object) => s.majVariante((x) => ({ ...x, lignesLibres: x.lignesLibres.map((l) => (l.id === id ? { ...l, ...patch } : l)) }), false)
  const ecart = p.client.budget > 0 ? d.ttc - p.client.budget : 0

  return (
    <div>
      <h1>Métré et devis</h1>
      <p className="chapeau">{v.nom}. Les quantités sont mesurées sur le plan et le devis se recalcule à chaque modification. Seuls les éléments au statut « projeté » sont chiffrés.</p>
      <div className="synthese">
        <div><span>Total HT</span><strong>{euro(d.ht)}</strong></div>
        <div><span>TVA {fmt(p.tva, 1)} %</span><strong>{euro(d.tva)}</strong></div>
        <div><span>Total TTC</span><strong>{euro(d.ttc)}</strong></div>
        <div><span>Déboursé sec</span><strong>{euro(d.debourse)}</strong></div>
        <div><span>Marge brute</span><strong>{euro(d.marge)}</strong></div>
        {p.client.budget > 0 && <div><span>Budget client {euro(p.client.budget)}</span><strong className={ecart > 0 ? 'depasse' : 'tenu'}>{ecart > 0 ? `dépassé de ${euro(ecart)}` : `reste ${euro(-ecart)}`}</strong></div>}
        <div><span>Marge appliquée</span><Nombre id="marge" valeur={p.marge} unite="%" pas={1} min={0} max={200} sur={(n) => s.majProjet((x) => ({ ...x, marge: n }))} /></div>
        <div><span>Taux de TVA</span><Nombre id="tva" valeur={p.tva} unite="%" pas={0.5} min={0} max={30} sur={(n) => s.majProjet((x) => ({ ...x, tva: n }))} /></div>
      </div>

      <h2>Devis par lots</h2>
      <div className="tableau">
        <table>
          <thead><tr><th>Désignation</th><th>Unité</th><th className="n">Quantité</th><th className="n">Coût unitaire</th><th className="n">Prix de vente HT</th><th className="n">Total HT</th></tr></thead>
          <tbody>
            {d.parLot.map((lot) => [
              <tr key={lot.lot} className="lot"><td colSpan={5}>{LOTS[lot.lot]}</td><td className="n">{euro(lot.total)}</td></tr>,
              ...lot.lignes.map((l, i) => <tr key={lot.lot + i}><td>{l.designation}</td><td>{l.unite}</td><td className="n">{fmt(l.quantite)}</td><td className="n">{euro(l.cout)}</td><td className="n">{euro(l.pu)}</td><td className="n">{euro(l.total)}</td></tr>),
            ])}
            <tr className="total"><td colSpan={5}>Total HT</td><td className="n">{euro(d.ht)}</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Lignes libres (location, sous-traitance, divers)</h2>
      <div className="tableau">
        <table>
          <thead><tr><th>Désignation</th><th>Lot</th><th>Unité</th><th className="n">Quantité</th><th className="n">Coût unitaire</th><th /></tr></thead>
          <tbody>
            {v.lignesLibres.map((l) => (
              <tr key={l.id}>
                <td><input aria-label="Désignation" value={l.designation} onChange={(e) => majLibre(l.id, { designation: e.target.value })} /></td>
                <td><select aria-label="Lot" value={l.lot} onChange={(e) => majLibre(l.id, { lot: e.target.value as Lot })}>{Object.entries(LOTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></td>
                <td><input aria-label="Unité" value={l.unite} style={{ width: 60 }} onChange={(e) => majLibre(l.id, { unite: e.target.value })} /></td>
                <td className="n"><Nombre id={`ll-q-${l.id}`} valeur={l.quantite} pas={1} min={0} sur={(n) => majLibre(l.id, { quantite: n })} /></td>
                <td className="n"><Nombre id={`ll-p-${l.id}`} valeur={l.prixUnitaire} unite="€" pas={10} min={0} sur={(n) => majLibre(l.id, { prixUnitaire: n })} /></td>
                <td><button className="danger" onClick={() => s.majVariante((x) => ({ ...x, lignesLibres: x.lignesLibres.filter((y) => y.id !== l.id) }))}>Retirer</button></td>
              </tr>
            ))}
            {!v.lignesLibres.length && <tr><td colSpan={6} className="note">Aucune ligne libre.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="barre-page">
        <button onClick={() => s.majVariante((x) => ({ ...x, lignesLibres: [...x.lignesLibres, { id: uid(), lot: 'divers', designation: 'Nouvelle ligne', unite: 'u', quantite: 1, prixUnitaire: 0 }] }))}>Ajouter une ligne</button>
        {s.prix.filter((x) => x.categorie === 'location').map((x) => (
          <button key={x.id} onClick={() => s.majVariante((k) => ({ ...k, lignesLibres: [...k.lignesLibres, { id: uid(), lot: 'divers', designation: `Location ${x.designation.toLowerCase()}`, unite: x.unite, quantite: 1, prixUnitaire: x.prix }] }))}>+ {x.designation}</button>
        ))}
      </div>

      <h2>Métré</h2>
      <div className="tableau">
        <table>
          <thead><tr><th>Poste</th><th>Unité</th><th className="n">Quantité</th><th className="n">Main-d’œuvre</th></tr></thead>
          <tbody>
            <tr className="lot"><td colSpan={4}>Surfaces</td></tr>
            {m.surfaces.map((l) => <tr key={l.cle}><td>{l.designation}</td><td>{l.unite}</td><td className="n">{fmt(l.quantite)}</td><td /></tr>)}
            {m.terrassement.length > 0 && <tr className="lot"><td colSpan={4}>Terrassement</td></tr>}
            {m.terrassement.map((l) => <tr key={l.cle}><td>{l.designation}</td><td>{l.unite}</td><td className="n">{fmt(l.quantite)}</td><td /></tr>)}
            <tr className="lot"><td colSpan={4}>Ouvrages et réseaux</td></tr>
            {m.ouvrages.map((l) => <tr key={l.cle}><td>{l.designation}</td><td>{l.unite}</td><td className="n">{fmt(l.quantite)}</td><td className="n">{fmt(l.heures, 1)} h</td></tr>)}
            <tr className="lot"><td colSpan={4}>Matériaux en vrac (couches des ouvrages, massifs, fosses)</td></tr>
            {m.materiaux.map((l) => <tr key={l.cle}><td>{l.designation}</td><td>{l.unite}</td><td className="n">{fmt(l.quantite)}</td><td /></tr>)}
            <tr className="lot"><td colSpan={3}>Végétaux</td><td className="n">{fmt(m.heures.plantations, 1)} h de plantation</td></tr>
            {m.plantes.map((l) => <tr key={l.vegetal.id + l.conditionnement}><td><em>{nomLatin(l.vegetal)}</em>, {l.vegetal.nomCommun}, {l.conditionnement}</td><td>u</td><td className="n">{l.quantite}</td><td /></tr>)}
          </tbody>
        </table>
      </div>

      <h2>Bibliothèque de prix unitaires</h2>
      <p className="chapeau">Coûts de revient hors marge, communs à tous vos projets. Le prix des végétaux se règle par conditionnement dans chaque fiche de la base végétale.</p>
      <div className="tableau">
        <table>
          <thead><tr><th>Désignation</th><th>Unité</th><th className="n">Coût unitaire HT</th></tr></thead>
          <tbody>
            {(Object.keys(CATS) as Prix['categorie'][]).map((c) => [
              <tr key={c} className="lot"><td colSpan={3}>{CATS[c]}</td></tr>,
              ...s.prix.filter((x) => x.categorie === c).map((x) => (
                <tr key={x.id}><td>{x.designation}</td><td>{x.unite}</td><td className="n"><Nombre id={`prix-${x.id}`} valeur={x.prix} unite="€" pas={1} min={0} sur={(n) => s.set({ prix: s.prix.map((y) => (y.id === x.id ? { ...y, prix: n } : y)) })} /></td></tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
    </div>
  )
}
