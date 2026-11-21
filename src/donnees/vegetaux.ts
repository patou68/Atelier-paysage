import type { Vegetal, Conditionnement } from '../modele/types'
import { VEGETAUX_CSV } from './vegetaux.csv'

export const COLONNES = ['id', 'genre', 'espece', 'cultivar', 'nomCommun', 'categorie', 'port', 'hauteur', 'largeur', 'croissance', 'exposition', 'sols', 'phMin', 'phMax', 'eau', 'rusticite', 'floraisonDebut', 'floraisonFin', 'couleurFleur', 'couleurFeuillage', 'feuillage', 'biodiversite', 'toxicite', 'conditionnements', 'verifiee'] as const

const CROISSANCE: Record<string, Vegetal['croissance']> = { l: 'lente', m: 'moyenne', r: 'rapide', lente: 'lente', moyenne: 'moyenne', rapide: 'rapide' }
const EAU: Record<string, Vegetal['eau']> = { f: 'faible', m: 'moyen', e: 'eleve', faible: 'faible', moyen: 'moyen', eleve: 'eleve' }
const FEUILLAGE: Record<string, Vegetal['feuillage']> = { c: 'caduc', p: 'persistant', s: 'semi-persistant', caduc: 'caduc', persistant: 'persistant', 'semi-persistant': 'semi-persistant' }

export const CATEGORIES: Record<Vegetal['categorie'], string> = {
  arbre: 'Arbres', arbuste: 'Arbustes', haie: 'Haies', vivace: 'Vivaces', graminee: 'Graminées',
  grimpante: 'Grimpantes', 'couvre-sol': 'Couvre-sols', potagere: 'Potager et fruitiers',
}

export function slug(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function nomLatin(v: Vegetal) {
  return [v.genre, v.espece, v.cultivar ? `'${v.cultivar}'` : ''].filter(Boolean).join(' ')
}

export function parseCond(s: string): Conditionnement[] {
  return s.split('|').map((c) => c.trim()).filter(Boolean).map((c) => {
    const i = c.lastIndexOf(':')
    return i < 0 ? { code: c, prix: 0 } : { code: c.slice(0, i).trim(), prix: parseFloat(c.slice(i + 1).replace(',', '.')) || 0 }
  })
}
export const formatCond = (c: Conditionnement[]) => c.map((x) => `${x.code}:${x.prix}`).join('|')

function decoupe(ligne: string, sep: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < ligne.length; i++) {
    const ch = ligne[i]
    if (q) {
      if (ch === '"' && ligne[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false
      else cur += ch
    } else if (ch === '"') q = true
    else if (ch === sep) { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  return out
}

const num = (s: string | undefined, d = 0) => { const n = parseFloat((s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : d }

/** Lit un CSV (séparateur ; ou ,) avec ligne d'en-tête. Les ids manquants sont dérivés du nom latin. */
export function csvVersVegetaux(csv: string, dejaPris: string[] = []): Vegetal[] {
  const lignes = csv.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim())
  if (lignes.length < 2) return []
  const sep = lignes[0].split(';').length >= lignes[0].split(',').length ? ';' : ','
  const tete = decoupe(lignes[0], sep).map((h) => h.trim())
  const pris = new Set(dejaPris)
  const res: Vegetal[] = []
  for (const l of lignes.slice(1)) {
    const c = decoupe(l, sep)
    const g = (k: string) => (c[tete.indexOf(k)] ?? '').trim()
    if (!g('genre') && !g('nomCommun')) continue
    const cat = (g('categorie') || 'vivace') as Vegetal['categorie']
    let id = g('id') || slug(`${g('genre')} ${g('espece')} ${g('cultivar')}`) || slug(g('nomCommun'))
    if (!g('id') && pris.has(id)) id = `${id}-${cat}`
    let n = 2
    const base = id
    while (!g('id') && pris.has(id)) id = `${base}-${n++}`
    pris.add(id)
    res.push({
      id, genre: g('genre'), espece: g('espece'), cultivar: g('cultivar'), nomCommun: g('nomCommun') || g('genre'),
      categorie: cat in CATEGORIES ? cat : 'vivace',
      port: (g('port') || 'touffe') as Vegetal['port'],
      hauteur: num(g('hauteur'), 1), largeur: num(g('largeur'), 1),
      croissance: CROISSANCE[g('croissance')] ?? 'moyenne',
      exposition: g('exposition').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean),
      sols: g('sols').split(',').map((x) => x.trim()).filter(Boolean),
      phMin: num(g('phMin'), 5.5), phMax: num(g('phMax'), 8),
      eau: EAU[g('eau')] ?? 'moyen', rusticite: num(g('rusticite'), -15),
      floraisonDebut: num(g('floraisonDebut')), floraisonFin: num(g('floraisonFin')),
      couleurFleur: g('couleurFleur'), couleurFeuillage: g('couleurFeuillage') || '#4a8038',
      feuillage: FEUILLAGE[g('feuillage')] ?? 'caduc',
      biodiversite: g('biodiversite'), toxicite: g('toxicite'),
      conditionnements: parseCond(g('conditionnements')),
      verifiee: ['1', 'oui', 'true'].includes(g('verifiee').toLowerCase()),
    })
  }
  return res
}

export function vegetauxVersCsv(vs: Vegetal[]): string {
  const esc = (s: string | number | boolean) => { const t = String(s); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
  const lignes = vs.map((v) => [v.id, v.genre, v.espece, v.cultivar, v.nomCommun, v.categorie, v.port, v.hauteur, v.largeur, v.croissance,
    v.exposition.join(','), v.sols.join(','), v.phMin, v.phMax, v.eau, v.rusticite, v.floraisonDebut, v.floraisonFin, v.couleurFleur,
    v.couleurFeuillage, v.feuillage, v.biodiversite, v.toxicite, formatCond(v.conditionnements), v.verifiee ? 'oui' : 'non'].map(esc).join(';'))
  return '﻿' + [COLONNES.join(';'), ...lignes].join('\n')
}

export const vegetauxInitiaux = (): Vegetal[] => csvVersVegetaux(VEGETAUX_CSV)

export function vegetalVide(): Vegetal {
  return { id: `v-${Date.now().toString(36)}`, genre: '', espece: '', cultivar: '', nomCommun: 'Nouveau végétal', categorie: 'vivace', port: 'touffe', hauteur: 0.5, largeur: 0.5,
    croissance: 'moyenne', exposition: ['S'], sols: ['tous'], phMin: 6, phMax: 7.5, eau: 'moyen', rusticite: -15, floraisonDebut: 0, floraisonFin: 0, couleurFleur: '',
    couleurFeuillage: '#4a8038', feuillage: 'caduc', biodiversite: '', toxicite: '', conditionnements: [{ code: 'C2L', prix: 7 }], verifiee: false }
}
