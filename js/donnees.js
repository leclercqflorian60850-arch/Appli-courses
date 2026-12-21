/* =========================================================
   Données : enregistrement sur l'appareil, calcul de la liste
   de courses et du prix du caddie.

   Tout est rangé dans UN objet "Etat", enregistré dans le
   stockage local du navigateur (localStorage) sous la clé
   CLE_STOCKAGE. Voir le README pour la structure détaillée.
   ========================================================= */

const CLE_STOCKAGE = 'appli-courses-v1';
const JOURS_PRIX_ANCIEN = 30;

// Ordre des rayons dans la liste de courses (modifiable ici)
const RAYONS = [
  'Fruits et légumes', 'Boulangerie', 'Frais', 'Viande et poisson',
  'Surgelés', 'Épicerie', 'Boissons', 'Hygiène', 'Entretien', 'Autre',
];
const UNITES = ['pièce', 'kg', 'L'];

/* ---------- Petits outils ---------- */
const Outils = {
  // Date du jour au format AAAA-MM-JJ, en heure locale
  dateLocale(d = new Date()) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  },
  // "2026-12-21" -> "21/12/2026"
  dateFr(iso) {
    if (!iso) return '';
    const [a, m, j] = iso.split('-');
    return `${j}/${m}/${a}`;
  },
  // Nombre de jours écoulés depuis une date AAAA-MM-JJ
  joursDepuis(iso) {
    if (!iso) return Infinity;
    const [a, m, j] = iso.split('-').map(Number);
    const d = new Date(a, m - 1, j);
    return Math.floor((Date.now() - d.getTime()) / 86400000);
  },
  euros(n) {
    if (n == null || isNaN(n)) return '—';
    return n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  },
  // Lit "1,05" ou "1.05" -> 1.05 (null si vide)
  nombre(texte) {
    if (texte == null) return null;
    const t = String(texte).replace(/\s/g, '').replace(',', '.');
    if (t === '') return null;
    const n = Number(t);
    return isNaN(n) ? null : n;
  },
  // Affiche un nombre "joliment" : 0.5 -> "0,5" ; 2 -> "2"
  nb(n) {
    return Number(n.toFixed(3)).toLocaleString('fr-FR');
  },
  // Protège le texte avant de l'insérer dans du HTML
  html(texte) {
    return String(texte ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  id(prefixe = 'a') {
    return `${prefixe}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  },
};

/* ---------- Lecture / écriture ---------- */
let Etat = null;

function chargerEtat() {
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (brut) {
      Etat = completerEtat(JSON.parse(brut));
      return;
    }
  } catch (e) {
    console.warn('Lecture impossible, on repart de l’exemple', e);
  }
  Etat = creerExemple();
  enregistrer();
}

// Ajoute les champs manquants (utile quand l'appli évolue
// ou quand on importe une sauvegarde plus ancienne)
function completerEtat(e) {
  const base = { version: 1, articles: [], plats: [], planning: [], extras: [], coches: {}, correspondances: {}, reglages: {} };
  e = Object.assign(base, e);
  e.reglages = Object.assign({ openPrices: false }, e.reglages);
  e.articles.forEach((a) => {
    a.historique ||= [];
    a.unite ||= 'pièce';
    a.categorie ||= 'Autre';
    a.enseigne ||= '';
    a.ean ||= '';
    a.phrase ||= '';
  });
  return e;
}

function enregistrer() {
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(Etat));
  } catch (e) {
    console.error(e);
    afficherToast('Attention : enregistrement impossible sur cet appareil');
  }
}

const trouverArticle = (id) => Etat.articles.find((a) => a.id === id);
const trouverPlat = (id) => Etat.plats.find((p) => p.id === id);

/* ---------- État d'un prix : ok, ancien ou manquant ---------- */
function etatPrix(article) {
  if (article.prix == null) return 'manquant';
  if (Outils.joursDepuis(article.majPrix) > JOURS_PRIX_ANCIEN) return 'ancien';
  return 'ok';
}

// Change le prix d'un article et garde une trace dans l'historique
function changerPrix(article, prix, { date = Outils.dateLocale(), enseigne = article.enseigne, source = 'manuel' } = {}) {
  article.prix = prix;
  article.majPrix = date;
  if (enseigne) article.enseigne = enseigne;
  article.historique.push({ date, prix, enseigne: enseigne || '', source });
  // On garde les 30 derniers prix
  article.historique.sort((x, y) => x.date.localeCompare(y.date));
  if (article.historique.length > 30) article.historique = article.historique.slice(-30);
}

/* =========================================================
   CŒUR DE L'APPLI : calcul de la liste de courses
   1. On additionne les ingrédients de tous les plats cochés
      (un même article = une seule ligne, quantités cumulées).
   2. On ajoute les articles « hors plats ».
   3. On ajoute les produits de base marqués « à acheter ».
   4. On retire les produits de base marqués « en stock ».
   ========================================================= */
function calculerListe() {
  const lignes = new Map(); // articleId -> ligne

  const ajouter = (articleId, quantite, origine) => {
    const article = trouverArticle(articleId);
    if (!article) return;
    if (article.basique && article.enStock) return; // « J'en ai déjà »
    if (!lignes.has(articleId)) {
      lignes.set(articleId, { article, quantite: 0, origines: [], extra: false });
    }
    const l = lignes.get(articleId);
    l.quantite += Number(quantite) || 0;
    if (origine && !l.origines.includes(origine)) l.origines.push(origine);
  };

  for (const platId of Etat.planning) {
    const plat = trouverPlat(platId);
    if (!plat) continue;
    plat.ingredients.forEach((ing) => ajouter(ing.articleId, ing.quantite, plat.nom));
  }
  for (const ex of Etat.extras) {
    ajouter(ex.articleId, ex.quantite, null);
    const l = lignes.get(ex.articleId);
    if (l) l.extra = true;
  }
  for (const a of Etat.articles) {
    if (a.basique && !a.enStock && !lignes.has(a.id)) ajouter(a.id, 1, 'Placard vide');
  }

  // Quantité à acheter et prix de chaque ligne
  for (const l of lignes.values()) {
    const a = l.article;
    // Un produit « à la pièce » s'achète entier : 1,5 paquet -> 2 paquets
    l.aAcheter = a.unite === 'pièce' ? Math.max(1, Math.ceil(l.quantite - 1e-9)) : l.quantite;
    l.etatPrix = etatPrix(a);
    l.cout = a.prix == null ? null : l.aAcheter * a.prix;
  }

  // Regroupement par rayon, dans l'ordre de RAYONS
  const parRayon = new Map();
  [...lignes.values()]
    .sort((x, y) => x.article.nom.localeCompare(y.article.nom, 'fr'))
    .forEach((l) => {
      const r = RAYONS.includes(l.article.categorie) ? l.article.categorie : 'Autre';
      if (!parRayon.has(r)) parRayon.set(r, []);
      parRayon.get(r).push(l);
    });
  const rayons = RAYONS.filter((r) => parRayon.has(r)).map((r) => ({ rayon: r, lignes: parRayon.get(r) }));

  const toutes = [...lignes.values()];
  return {
    rayons,
    nombre: toutes.length,
    total: toutes.reduce((s, l) => s + (l.cout || 0), 0),
    nbAnciens: toutes.filter((l) => l.etatPrix === 'ancien').length,
    nbManquants: toutes.filter((l) => l.etatPrix === 'manquant').length,
  };
}

// Texte de quantité lisible : "2", "0,4 kg", "1,5 L"
function texteQuantite(article, q) {
  if (article.unite === 'pièce') return `× ${Outils.nb(q)}`;
  if (article.unite === 'kg' && q < 1) return `${Math.round(q * 1000)} g`;
  if (article.unite === 'L' && q < 1) return `${Math.round(q * 100)} cl`;
  return `${Outils.nb(q)} ${article.unite}`;
}
