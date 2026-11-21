import { useMemo } from 'react'
import { useMagasin, useVariante } from '../modele/magasin'
import { MOIS } from '../modele/types'
import { calendrier } from '../calculs/calendrier'

export function PageCalendrier() {
  const s = useMagasin()
  const v = useVariante()!
  const taches = useMemo(() => calendrier(v, s.vegetaux), [v, s.vegetaux])
  return (
    <div>
      <h1>Calendrier de plantation et d’entretien</h1>
      <p className="chapeau">Généré à partir des végétaux et équipements posés sur le plan ({v.nom}). Il alimente le carnet d’entretien remis au client.</p>
      {!taches.length && <p className="vide">Posez des végétaux sur le plan pour obtenir le calendrier.</p>}
      {taches.length > 0 && (
        <div className="tableau">
          <table className="cal">
            <thead><tr><th>Intervention</th>{MOIS.map((m) => <th key={m} className="n">{m}</th>)}</tr></thead>
            <tbody>
              {taches.map((t, i) => (
                <tr key={i}>
                  <td><strong>{t.type}</strong> · {t.libelle}<small>{t.vegetaux.join(', ')}</small></td>
                  {MOIS.map((_, m) => <td key={m} className="m">{t.mois.includes(m + 1) && <i className={t.type} title={`${t.type}, ${MOIS[m]}`} />}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
