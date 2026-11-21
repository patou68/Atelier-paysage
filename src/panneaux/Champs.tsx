import { useEffect, useState, type ReactNode } from 'react'

/** Champ numérique : accepte la virgule, valide à la sortie du champ ou sur Entrée. */
export function Nombre({ id, valeur, sur, pas = 0.1, min, max, unite, large }: { id: string; valeur: number; sur: (n: number) => void; pas?: number; min?: number; max?: number; unite?: string; large?: boolean }) {
  const [t, setT] = useState(String(valeur))
  useEffect(() => setT(String(Math.round(valeur * 1000) / 1000).replace('.', ',')), [valeur])
  const valider = () => {
    let n = parseFloat(t.replace(',', '.'))
    if (!Number.isFinite(n)) { setT(String(valeur).replace('.', ',')); return }
    if (min !== undefined) n = Math.max(min, n)
    if (max !== undefined) n = Math.min(max, n)
    if (n !== valeur) sur(n)
    else setT(String(Math.round(valeur * 1000) / 1000).replace('.', ','))
  }
  return (
    <span className={`nombre${large ? ' large' : ''}`}>
      <input id={id} inputMode="decimal" value={t} onChange={(e) => setT(e.target.value)} onBlur={valider}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'ArrowUp') { e.preventDefault(); sur(Math.round((valeur + pas) * 1000) / 1000) } if (e.key === 'ArrowDown') { e.preventDefault(); sur(Math.round((valeur - pas) * 1000) / 1000) } }} />
      {unite && <em>{unite}</em>}
    </span>
  )
}

export function Ligne({ nom, pour, children }: { nom: string; pour?: string; children: ReactNode }) {
  return <div className="ligne"><label htmlFor={pour}>{nom}</label><div>{children}</div></div>
}

export function Section({ titre, children, actions }: { titre: string; children: ReactNode; actions?: ReactNode }) {
  return <section className="bloc"><header><h3>{titre}</h3>{actions}</header>{children}</section>
}

/** Enregistre un fichier sur l'appareil. Dans une page hébergée par Claude, passe par la capacité « downloads » (confirmation de l'utilisateur) ; sinon, téléchargement direct du navigateur. */
export async function telecharger(nom: string, contenu: Blob | string, type = 'application/octet-stream'): Promise<boolean> {
  const blob = typeof contenu === 'string' ? new Blob([contenu], { type }) : contenu
  // Nom sans accents ni signes spéciaux : certains navigateurs remplacent sinon le nom par « download ».
  nom = nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, ' ').replace(/\s+/g, ' ').trim()
  const hote = (window as unknown as { claude?: { use: (n: string) => Promise<{ save: (r: { filename: string; data: Blob }) => Promise<unknown> } | null> } }).claude
  if (hote?.use) {
    try {
      const dl = await hote.use('downloads')
      if (dl) { await dl.save({ filename: nom, data: blob }); return true }
    } catch { return false }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nom
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return true
}

/** Bouton à deux temps pour les actions destructrices (les boîtes de confirmation natives ne sont pas disponibles partout). */
export function Confirmer({ libelle, sur, className = 'danger' }: { libelle: string; sur: () => void; className?: string }) {
  const [arme, setArme] = useState(false)
  useEffect(() => { if (!arme) return; const t = setTimeout(() => setArme(false), 3000); return () => clearTimeout(t) }, [arme])
  return <button className={className} onClick={() => { if (arme) { setArme(false); sur() } else setArme(true) }}>{arme ? 'Confirmer ?' : libelle}</button>
}

export function lireFichier(accepte: string, mode: 'texte' | 'dataUrl'): Promise<string> {
  return new Promise((ok) => {
    const i = document.createElement('input')
    i.type = 'file'
    i.accept = accepte
    i.onchange = () => {
      const f = i.files?.[0]
      if (!f) return
      const r = new FileReader()
      r.onload = () => ok(String(r.result))
      if (mode === 'texte') r.readAsText(f); else r.readAsDataURL(f)
    }
    i.click()
  })
}

/** Réduit une image à une largeur maximale pour tenir dans la sauvegarde locale. */
export function reduireImage(dataUrl: string, maxi = 1600, qualite = 0.8): Promise<{ dataUrl: string; ratio: number }> {
  return new Promise((ok) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, maxi / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      ok({ dataUrl: c.toDataURL('image/jpeg', qualite), ratio: img.height / img.width })
    }
    img.src = dataUrl
  })
}
