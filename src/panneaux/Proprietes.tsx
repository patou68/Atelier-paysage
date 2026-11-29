import { useMemo } from 'react'
import { ACCEPTE_FORME_LIBRE, useMagasin, useProjet, useVariante } from '../modele/magasin'
import { STATUTS, type Objet, type Statut } from '../modele/types'
import { ouvrage, materiau } from '../donnees/catalogue'
import { nomLatin } from '../donnees/vegetaux'
import { aire, boite, coins, dist, emprise, fmt, longueur, contour } from '../calculs/geometrie'
import { quantite } from '../calculs/vegetation'
import { controler } from '../calculs/controles'
import { Ligne, Nombre, Section, lireFichier, reduireImage } from './Champs'
import { Relief } from './Relief'

export function Proprietes() {
  const s = useMagasin()
  const projet = useProjet()
  const v = useVariante()!
  const sel = v.objets.filter((o) => s.selection.includes(o.id))
  const alertes = useMemo(() => controler(v, projet.client, s.vegetaux), [v, projet.client, s.vegetaux])
  const maj = (patch: Partial<Objet>) => s.majObjets(s.selection, patch)

  const aligner = (mode: 'g' | 'cx' | 'd' | 'h' | 'cy' | 'b') => {
    const b = boite(sel.flatMap(emprise))
    s.majObjets(s.selection, (o) => {
      const e = boite(emprise(o))
      const dx = mode === 'g' ? b.minX - e.minX : mode === 'd' ? b.maxX - e.maxX : mode === 'cx' ? b.cx - e.cx : 0
      const dy = mode === 'h' ? b.minY - e.minY : mode === 'b' ? b.maxY - e.maxY : mode === 'cy' ? b.cy - e.cy : 0
      return { x: o.x + dx, y: o.y + dy, points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })) }
    })
  }

  const importerFond = async () => {
    const brut = await lireFichier('image/*', 'dataUrl')
    const { dataUrl, ratio } = await reduireImage(brut)
    const b = boite(v.terrain)
    s.majVariante((x) => ({ ...x, fond: { dataUrl, ratio, x: b.minX, y: b.minY, largeurM: b.l || 20, opacite: 0.6 } }))
    s.dire('Image importée. Utilisez « Mettre à l’échelle » pour la caler.')
  }

  const o = sel[0]
  const m = o?.genre === 'ouvrage' ? ouvrage(o.ref) : undefined
  const veg = o?.genre === 'vegetal' ? s.vegetaux.find((x) => x.id === o.ref) : undefined

  return (
    <aside className="panneau droite">
      <div className="defile">
        {sel.length === 0 && (
          <>
            <Section titre="Terrain">
              <Ligne nom="Surface"><output>{fmt(aire(v.terrain))} m²</output></Ligne>
              <Ligne nom="Périmètre"><output>{fmt(longueur(v.terrain, true))} m</output></Ligne>
              <Ligne nom="Nord" pour="nord"><Nombre id="nord" valeur={v.nord} unite="°" pas={5} min={-180} max={360} sur={(n) => s.majVariante((x) => ({ ...x, nord: n }))} /></Ligne>
              <p className="note">Pour chaque sommet : son altitude, puis la longueur du côté qui le relie au suivant (le sommet suivant se déplace dans l’axe du côté).</p>
              <div className="sommets">
                <span>Sommet</span><span>Altitude</span><span>Côté</span>
                {v.terrain.map((a, i) => {
                  const b = v.terrain[(i + 1) % v.terrain.length]
                  return [
                    <label key={`n${i}`} htmlFor={`z-${i}`}>{i + 1}</label>,
                    <Nombre key={`z${i}`} id={`z-${i}`} valeur={a.z ?? 0} unite="m" pas={0.05} min={-50} max={500} sur={(z) => s.majVariante((x) => ({ ...x, terrain: x.terrain.map((p, k) => (k === i ? { ...p, z } : p)) }))} />,
                    <Nombre key={`c${i}`} id={`cote-${i}`} valeur={Math.round(dist(a, b) * 100) / 100} unite="m" min={0.1} sur={(l) => {
                      const d = dist(a, b) || 1
                      const j = (i + 1) % v.terrain.length
                      s.majVariante((x) => ({ ...x, terrain: x.terrain.map((p, k) => (k === j ? { ...p, x: a.x + ((b.x - a.x) / d) * l, y: a.y + ((b.y - a.y) / d) * l } : p)) }))
                    }} />,
                  ]
                })}
              </div>
            </Section>
            <Relief />
            <Section titre="Fond de plan">
              {v.fond ? (
                <>
                  <Ligne nom="Largeur réelle" pour="fond-l"><Nombre id="fond-l" valeur={v.fond.largeurM} unite="m" min={1} sur={(n) => s.majVariante((x) => ({ ...x, fond: { ...x.fond!, largeurM: n } }))} /></Ligne>
                  <Ligne nom="Position x" pour="fond-x"><Nombre id="fond-x" valeur={v.fond.x} unite="m" sur={(n) => s.majVariante((x) => ({ ...x, fond: { ...x.fond!, x: n } }))} /></Ligne>
                  <Ligne nom="Position y" pour="fond-y"><Nombre id="fond-y" valeur={v.fond.y} unite="m" sur={(n) => s.majVariante((x) => ({ ...x, fond: { ...x.fond!, y: n } }))} /></Ligne>
                  <Ligne nom="Opacité" pour="fond-o"><input id="fond-o" type="range" min={0.1} max={1} step={0.05} value={v.fond.opacite} onChange={(e) => s.majVariante((x) => ({ ...x, fond: { ...x.fond!, opacite: +e.target.value } }), false)} /></Ligne>
                  <div className="boutons">
                    <button onClick={() => s.set({ outil: 'calibrer', placement: null, vue: s.vue === '3d' ? '2d' : s.vue })}>Mettre à l’échelle</button>
                    <button onClick={() => s.majVariante((x) => ({ ...x, fond: undefined }))}>Retirer</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="note">Plan cadastral, relevé de géomètre ou photo aérienne, à caler ensuite sur une distance connue.</p>
                  <div className="boutons"><button onClick={importerFond}>Importer une image</button></div>
                </>
              )}
            </Section>
          </>
        )}

        {sel.length > 1 && (
          <Section titre={`${sel.length} objets sélectionnés`}>
            <Ligne nom="Statut" pour="statut-multi">
              <select id="statut-multi" value="" onChange={(e) => e.target.value && maj({ statut: e.target.value as Statut })}>
                <option value="">Modifier…</option>
                {Object.entries(STATUTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </Ligne>
            <p className="note">Alignement sur l’emprise de la sélection</p>
            <div className="boutons grille3">
              <button onClick={() => aligner('g')}>Gauche</button><button onClick={() => aligner('cx')}>Centre</button><button onClick={() => aligner('d')}>Droite</button>
              <button onClick={() => aligner('h')}>Haut</button><button onClick={() => aligner('cy')}>Milieu</button><button onClick={() => aligner('b')}>Bas</button>
            </div>
            <div className="boutons"><button onClick={() => s.dupliquer(s.selection)}>Dupliquer</button><button className="danger" onClick={() => s.supprimer(s.selection)}>Supprimer</button></div>
          </Section>
        )}

        {sel.length === 1 && o && (
          <Section titre={veg ? veg.nomCommun : m?.nom ?? 'Cotation'}>
            {veg && <p className="latin">{nomLatin(veg)}</p>}
            {o.genre !== 'cote' && (
              <Ligne nom="Statut" pour="statut">
                <select id="statut" value={o.statut} onChange={(e) => maj({ statut: e.target.value as Statut })}>
                  {Object.entries(STATUTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
                </select>
              </Ligne>
            )}
            {o.forme === 'rect' && (
              <>
                <Ligne nom="Largeur" pour="p-l"><Nombre id="p-l" valeur={o.largeur} unite="m" min={0.05} sur={(n) => maj({ largeur: n })} /></Ligne>
                <Ligne nom="Profondeur" pour="p-p"><Nombre id="p-p" valeur={o.profondeur} unite="m" min={0.05} sur={(n) => maj({ profondeur: n })} /></Ligne>
                <Ligne nom="Rotation" pour="p-r"><Nombre id="p-r" valeur={o.rotation} unite="°" pas={15} sur={(n) => maj({ rotation: n })} /></Ligne>
              </>
            )}
            {o.forme === 'poly' && (
              <>
                <Ligne nom="Bords" pour="p-lisse"><label className="coche"><input id="p-lisse" type="checkbox" checked={!!o.lisse} onChange={(e) => maj({ lisse: e.target.checked })} />Arrondis</label></Ligne>
                <p className="note">{o.points.length} points. Glissez-les pour modeler la forme ; double-cliquez sur la forme pour ajouter un point, sur un point pour le retirer. R la fait pivoter d’un quart de tour.{o.lisse ? ' Avec les bords arrondis, la courbe passe par chaque point et s’arrondit vers l’extérieur entre eux : ajoutez des points pour la tenir au plus près.' : ''}</p>
              </>
            )}
            {o.forme !== 'ligne' && o.forme !== 'cote' && (
              <>
                {/* Pour une forme libre, la position est celle de son centre : la modifier déplace tous ses points. */}
                <Ligne nom="Position x" pour="p-x"><Nombre id="p-x" valeur={Math.round(o.x * 100) / 100} unite="m" sur={(n) => maj(o.forme === 'poly' ? { x: n, points: o.points.map((p) => ({ ...p, x: p.x + n - o.x })) } : { x: n })} /></Ligne>
                <Ligne nom="Position y" pour="p-y"><Nombre id="p-y" valeur={Math.round(o.y * 100) / 100} unite="m" sur={(n) => maj(o.forme === 'poly' ? { y: n, points: o.points.map((p) => ({ ...p, y: p.y + n - o.y })) } : { y: n })} /></Ligne>
              </>
            )}
            {(o.forme === 'ligne' || o.forme === 'cote') && <Ligne nom="Longueur"><output>{fmt(longueur(o.points))} m</output></Ligne>}
            {o.forme === 'ligne' && m && <Ligne nom="Épaisseur" pour="p-e"><Nombre id="p-e" valeur={o.largeur} unite="m" min={0.01} pas={0.05} sur={(n) => maj({ largeur: n })} /></Ligne>}
            {(o.forme === 'rect' || o.forme === 'poly') && <Ligne nom="Surface"><output>{fmt(aire(contour(o)))} m²</output></Ligne>}
            {o.forme === 'poly' && <Ligne nom="Périmètre"><output>{fmt(longueur(contour(o), true))} m</output></Ligne>}
            {o.forme === 'rect' && o.genre !== 'cote' && ACCEPTE_FORME_LIBRE(o.genre, o.ref) && <div className="boutons"><button onClick={() => s.enFormeLibre(o.id)}>Transformer en forme libre</button></div>}
            {m && m.calque !== 'reseaux' && m.id !== 'talus' && m.id !== 'plateforme' && <Ligne nom="Hauteur" pour="p-h"><Nombre id="p-h" valeur={o.hauteur || m.hauteur} unite="m" min={0} sur={(n) => maj({ hauteur: n })} /></Ligne>}
            {m && (o.forme === 'rect' || o.forme === 'poly') && <Ligne nom={m.id === 'talus' ? 'Cote haute' : 'Cote'} pour="p-a"><Nombre id="p-a" valeur={o.altitude} unite="m" min={-50} max={500} sur={(n) => maj({ altitude: n })} /></Ligne>}
            {m?.id === 'talus' && <Ligne nom="Cote basse" pour="p-af"><Nombre id="p-af" valeur={o.altitudeFin ?? 0} unite="m" min={-50} max={500} sur={(n) => maj({ altitudeFin: n })} /></Ligne>}
            {m && m.rendu === 'dalle' && !['plateforme', 'talus'].includes(m.id) && <p className="note">Cote 0 : posé sur le terrain et suit sa pente. Autre valeur : surface plane à cette altitude.</p>}
            {o.rayon !== undefined && m && <Ligne nom={m.rendu === 'luminaire' ? 'Portée' : 'Rayon arrosé'} pour="p-ray"><Nombre id="p-ray" valeur={o.rayon} unite="m" min={0} sur={(n) => maj({ rayon: n })} /></Ligne>}
            {m && m.lot === 'arrosage' && m.id !== 'drain' && <Ligne nom="Secteur" pour="p-sec"><Nombre id="p-sec" valeur={o.secteur ?? 1} pas={1} min={1} max={12} sur={(n) => maj({ secteur: Math.round(n) })} /></Ligne>}
            {veg && (
              <>
                <Ligne nom="Conditionnement" pour="p-cond">
                  <select id="p-cond" value={o.conditionnement ?? ''} onChange={(e) => maj({ conditionnement: e.target.value })}>
                    {veg.conditionnements.map((c) => <option key={c.code} value={c.code}>{c.code} ({fmt(c.prix)} €)</option>)}
                  </select>
                </Ligne>
                {(o.forme === 'rect' || o.forme === 'poly') && <Ligne nom="Densité" pour="p-d"><Nombre id="p-d" valeur={o.densite ?? 1} unite="u/m²" min={0.1} pas={0.5} sur={(n) => maj({ densite: n })} /></Ligne>}
                {o.forme === 'ligne' && <Ligne nom="Espacement" pour="p-esp"><Nombre id="p-esp" valeur={o.espacement ?? 1} unite="m" min={0.1} sur={(n) => maj({ espacement: n })} /></Ligne>}
                <Ligne nom="Quantité"><output>{quantite(o, veg)} plant{quantite(o, veg) > 1 ? 's' : ''}</output></Ligne>
                <dl className="fiche">
                  <dt>Taille adulte</dt><dd>{fmt(veg.hauteur, 1)} × {fmt(veg.largeur, 1)} m, croissance {veg.croissance}</dd>
                  <dt>Exposition</dt><dd>{veg.exposition.map((e) => ({ S: 'soleil', M: 'mi-ombre', O: 'ombre' })[e]).join(', ')}</dd>
                  <dt>Sol</dt><dd>{veg.sols.join(', ')}, pH {fmt(veg.phMin, 1)} à {fmt(veg.phMax, 1)}</dd>
                  <dt>Rusticité</dt><dd>{veg.rusticite} °C, eau : besoin {veg.eau === 'eleve' ? 'élevé' : veg.eau}</dd>
                  {veg.biodiversite && <><dt>Biodiversité</dt><dd>{veg.biodiversite}</dd></>}
                  {veg.toxicite && <><dt>Vigilance</dt><dd>{veg.toxicite}</dd></>}
                </dl>
                {!veg.verifiee && <p className="badge attention">Fiche à vérifier</p>}
              </>
            )}
            {m && m.couches.length > 0 && (
              <dl className="fiche">
                <dt>Composition</dt>
                <dd>{m.couches.map((c) => `${materiau(c.materiau)?.nom ?? c.materiau} ${Math.round(c.epaisseur * 100)} cm`).join(' · ')}</dd>
              </dl>
            )}
            <Ligne nom="Note" pour="p-note"><input id="p-note" value={o.note ?? ''} onChange={(e) => s.majObjets([o.id], { note: e.target.value }, false)} /></Ligne>
            <div className="boutons"><button onClick={() => s.dupliquer(s.selection)}>Dupliquer</button><button className="danger" onClick={() => s.supprimer(s.selection)}>Supprimer</button></div>
          </Section>
        )}

        <Section titre={`Contrôles (${alertes.filter((a) => a.niveau === 'alerte').length})`}>
          {alertes.length === 0 && <p className="note">Aucune incohérence détectée.</p>}
          <ul className="alertes">
            {alertes.map((a, i) => (
              <li key={i} className={a.niveau}>
                <button onClick={() => s.set({ selection: [a.objet] })}><strong>{a.titre}</strong><span>{a.message}</span></button>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </aside>
  )
}
