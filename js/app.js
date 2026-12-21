/* =========================================================
   Appli Courses — écrans et actions

   Organisation du fichier :
   1. Navigation entre les écrans (adresse #liste, #repas…)
   2. Fenêtres de dialogue (confirmer, choisir un article)
   3. Les écrans : une fonction par écran, qui renvoie du HTML
   4. Les actions : ce qui se passe quand on touche un bouton
   5. Démarrage

   Pour ajouter un bouton : mettre data-action="monAction" sur
   l'élément, puis écrire Actions.monAction = (el) => { … }.
   ========================================================= */

const h = Outils.html; // raccourci : protège le texte inséré dans le HTML
const $ = (sel) => document.querySelector(sel);

/* =========================================================
   1. NAVIGATION
   ========================================================= */
let ecranActuel = '';
// Écrans "secondaires" et l'onglet du menu qu'ils allument
const ONGLET_PARENT = { plat: 'repas', idees: 'repas', article: 'articles', ticket: 'plus', 'verifier-prix': 'plus', sauvegarde: 'plus' };

function aller(nom) {
  if (location.hash === '#' + nom) afficher(true);
  else location.hash = nom;
}

function afficher(hautDePage = false) {
  let nom = location.hash.slice(1) || 'liste';
  if (!Ecrans[nom]) nom = 'liste';
  // Écrans d'édition ouverts sans brouillon (ex. après rechargement)
  if (nom === 'plat' && !brouillonPlat) nom = 'repas';
  if (nom === 'article' && !brouillonArticle) nom = 'articles';

  const change = nom !== ecranActuel;
  ecranActuel = nom;
  $('#ecran').innerHTML = Ecrans[nom]();
  const onglet = ONGLET_PARENT[nom] || nom;
  document.querySelectorAll('#menu a').forEach((a) => {
    if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  majTotal();
  if (change || hautDePage) window.scrollTo(0, 0);
  Apres[nom]?.();
}
// Redessine l'écran sans remonter en haut
const rafraichir = () => afficher(false);

// Bandeau du haut : total toujours visible
function majTotal() {
  const c = calculerListe();
  $('#total-montant').textContent = Outils.euros(c.total);
  const av = [];
  if (c.nbAnciens) av.push(`${c.nbAnciens} prix ancien${c.nbAnciens > 1 ? 's' : ''}`);
  if (c.nbManquants) av.push(`${c.nbManquants} prix manquant${c.nbManquants > 1 ? 's' : ''}`);
  $('#total-avert').innerHTML = `${c.nombre} article${c.nombre > 1 ? 's' : ''}${av.length ? '<br>⚠ ' + av.join(', ') : ''}`;
}

function afficherToast(texte) {
  const t = $('#toast');
  t.textContent = texte;
  t.style.display = 'block';
  clearTimeout(afficherToast.minuteur);
  afficherToast.minuteur = setTimeout(() => (t.style.display = 'none'), 2600);
}

/* =========================================================
   2. FENÊTRES DE DIALOGUE
   ========================================================= */
let reponseDialogue = null;

function ouvrirDialogue(html) {
  $('#dialogue-contenu').innerHTML = html;
  $('#dialogue').classList.add('ouvert');
  setTimeout(() => $('#dialogue-contenu').querySelector('input, button')?.focus(), 50);
}
function fermerDialogue(valeur = null) {
  $('#dialogue').classList.remove('ouvert');
  $('#dialogue-contenu').innerHTML = '';
  const r = reponseDialogue; reponseDialogue = null;
  r?.(valeur);
}

// Demande oui / non. Renvoie une promesse (true ou false).
function confirmer(question, { oui = 'Oui', non = 'Annuler', danger = false } = {}) {
  ouvrirDialogue(`
    <p style="font-size:17px;font-weight:600">${h(question)}</p>
    <div class="rangee">
      <button data-action="dlgRepondre" data-valeur="non">${h(non)}</button>
      <button class="${danger ? 'danger' : 'principal'}" data-action="dlgRepondre" data-valeur="oui">${h(oui)}</button>
    </div>`);
  return new Promise((ok) => (reponseDialogue = (v) => ok(v === true)));
}

// Liste d'articles avec recherche. Renvoie l'id choisi (ou null).
let filtreChoix = () => true;
function choisirArticle({ titre = 'Choisir un article', filtre = () => true, permettreNouveau = true } = {}) {
  filtreChoix = filtre;
  ouvrirDialogue(`
    <h2 style="margin-top:0">${h(titre)}</h2>
    <input type="search" id="choix-recherche" placeholder="Rechercher…" autocomplete="off" data-champ="rechercheChoix">
    ${permettreNouveau ? '<button class="large" style="margin-top:10px" data-action="dlgNouvelArticle">+ Créer un nouvel article</button>' : ''}
    <div id="choix-liste">${listeChoix('')}</div>
    <button class="large" style="margin-top:14px" data-action="dlgFermer">Annuler</button>`);
  return new Promise((ok) => (reponseDialogue = ok));
}
function listeChoix(recherche) {
  const r = sansAccents(recherche.toLowerCase());
  const liste = Etat.articles
    .filter(filtreChoix)
    .filter((a) => !r || sansAccents(a.nom.toLowerCase()).includes(r))
    .sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
  if (!liste.length) return '<p class="doux">Aucun article trouvé.</p>';
  return liste.map((a) => `
    <button class="ligne" data-action="dlgChoisir" data-id="${h(a.id)}">
      <span class="nom">${h(a.nom)}<small>${h(a.categorie)}</small></span>
      <span class="prix">${prixTexte(a)}</span>
    </button>`).join('');
}
const sansAccents = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---------- Petits morceaux d'affichage réutilisés ---------- */
function prixTexte(a) {
  if (a.prix == null) return '<span class="badge manquant">Prix ?</span>';
  return `${Outils.euros(a.prix)}${a.unite === 'pièce' ? '' : ' / ' + a.unite}`;
}
function badgePrix(a) {
  const e = etatPrix(a);
  if (e === 'manquant') return '<span class="badge manquant">Prix manquant</span>';
  if (e === 'ancien') return `<span class="badge ancien">Prix de plus de ${JOURS_PRIX_ANCIEN} jours</span>`;
  return '';
}
function coutPlat(plat) {
  return plat.ingredients.reduce((s, ing) => {
    const a = trouverArticle(ing.articleId);
    return s + (a && a.prix != null ? a.prix * ing.quantite : 0);
  }, 0);
}
// "du sel" -> "J'ai du sel" ; sans phrase -> "J'ai : Sel fin"
const phraseJai = (a) => (a.phrase ? `J'ai ${a.phrase}` : `J'ai : ${a.nom}`);

/* =========================================================
   3. LES ÉCRANS
   ========================================================= */
let brouillonPlat = null;      // plat en cours de modification
let brouillonArticle = null;   // article en cours de modification
let apresCreationArticle = null; // que faire du nouvel article (ex. l'ajouter au plat)
let ticketEnCours = null;      // ticket de caisse en cours de vérification

const Ecrans = {};
const Apres = {}; // code à lancer après l'affichage d'un écran

/* ---------- Liste de courses ---------- */
Ecrans.liste = () => {
  const c = calculerListe();
  const nbCoches = c.rayons.flatMap((r) => r.lignes).filter((l) => Etat.coches[l.article.id]).length;
  const plats = Etat.planning.map(trouverPlat).filter(Boolean).map((p) => p.nom);

  let html = `
    <h1>Ma liste de courses</h1>
    <div class="imprimable-seul">
      <p>Le ${Outils.dateFr(Outils.dateLocale())} · total estimé ${Outils.euros(c.total)}</p>
    </div>
    <p class="doux">${plats.length ? 'Au menu : ' + h(plats.join(', ')) : 'Aucun plat au menu pour le moment.'}</p>
    <div class="rangee pas-imprimer">
      <button class="principal" data-action="ajouterExtra">+ Ajouter un article</button>
      <button data-action="imprimer">Imprimer</button>
    </div>`;

  if (!c.nombre) {
    html += `<div class="carte"><p><strong>La liste est vide.</strong></p>
      <p>Cochez des plats dans <a href="#repas">Repas</a>, ou ajoutez un article avec le bouton ci-dessus.</p></div>`;
    return html;
  }

  for (const { rayon, lignes } of c.rayons) {
    html += `<div class="rayon-titre">${h(rayon)}</div>`;
    for (const l of lignes) {
      const a = l.article;
      const coche = !!Etat.coches[a.id];
      const detail = [
        l.origines.length ? 'pour : ' + l.origines.join(', ') : '',
        l.extra && !l.origines.length ? 'ajouté à la main' : '',
      ].filter(Boolean).join(' · ');
      html += `
        <div class="ligne ${coche ? 'coche' : ''}">
          <input type="checkbox" id="c-${h(a.id)}" data-action="cocher" data-id="${h(a.id)}" ${coche ? 'checked' : ''} aria-label="${h(a.nom)} pris">
          <label for="c-${h(a.id)}" class="nom">${h(a.nom)} <span style="font-weight:400">${texteQuantite(a, l.aAcheter)}</span>
            ${detail ? `<small>${h(detail)}</small>` : ''}
          </label>
          <span class="prix">${l.cout == null ? '' : Outils.euros(l.cout)}<br>${badgePrix(a).replace(/Prix de plus de \d+ jours/, 'Prix ancien')}</span>
          ${l.extra ? `<span class="pas-imprimer" style="display:flex;flex-direction:column;gap:4px">
              <button class="petit" data-action="extraPlus" data-id="${h(a.id)}" aria-label="Un de plus">+</button>
              <button class="petit" data-action="extraMoins" data-id="${h(a.id)}" aria-label="Un de moins">−</button></span>` : ''}
        </div>`;
    }
  }

  html += `
    <p class="doux">${nbCoches} sur ${c.nombre} dans le caddie.
      ${c.nbAnciens + c.nbManquants ? 'Les prix anciens ou manquants rendent le total moins précis.' : ''}</p>
    <div class="rangee pas-imprimer">
      <button data-action="nouvelleSemaine">Courses terminées : tout remettre à zéro</button>
    </div>`;
  return html;
};

/* ---------- Repas (planning + plats) ---------- */
Ecrans.repas = () => {
  const plats = [...Etat.plats].sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
  return `
    <h1>Les repas de la semaine</h1>
    <p class="doux">Touchez un plat pour le mettre au menu. Ses ingrédients vont dans la liste de courses.</p>
    ${plats.map((p) => {
      const choisi = Etat.planning.includes(p.id);
      return `
        <div style="display:flex;gap:8px;align-items:stretch">
          <button class="plat" style="flex:1" aria-pressed="${choisi}" data-action="basculerPlat" data-id="${h(p.id)}">
            <span class="coche-rond" aria-hidden="true">${choisi ? '✓' : ''}</span>
            <span class="info">${h(p.nom)}
              <small>${p.ingredients.length} ingrédient${p.ingredients.length > 1 ? 's' : ''} · environ ${Outils.euros(coutPlat(p))}</small></span>
          </button>
          <button class="discret" style="margin:8px 0" data-action="modifierPlat" data-id="${h(p.id)}">Modifier</button>
        </div>`;
    }).join('')}
    ${plats.length ? '' : '<p class="carte">Aucun plat pour le moment.</p>'}
    <div class="rangee">
      <button class="principal" data-action="nouveauPlat">+ Créer un plat</button>
      <a class="bouton" href="#idees">Idées de plats</a>
    </div>`;
};

/* ---------- Idées de plats (carnet de recettes) ---------- */
Ecrans.idees = () => `
    <h1>Idées de plats</h1>
    <p class="doux">Touchez « Ajouter » : le plat et ses ingrédients sont créés pour vous. Les quantités sont prévues pour 4 personnes, et vous pourrez les modifier.</p>
    <input type="search" id="recherche-idees" placeholder="Rechercher une idée…" data-champ="rechercheIdees" autocomplete="off">
    <div id="liste-idees">${listeIdees('')}</div>`;

function listeIdees(recherche) {
  const r = recherche.trim();
  const recettes = r ? Recettes.chercher(r) : Recettes.liste;
  if (!recettes.length) return '<p class="doux">Aucune idée trouvée. Vous pouvez créer le plat vous-même.</p>';
  const mesNoms = Etat.plats.map((p) => p.nom.toLowerCase());
  return recettes.map((rec) => {
    const deja = mesNoms.includes(rec.nom.toLowerCase());
    return `
      <div class="carte" style="display:flex;gap:12px;align-items:center">
        <div style="flex:1"><strong>${h(rec.nom)}</strong>
          <div class="doux">${h(rec.ingredients.map((i) => i.nom.replace(/\s+(boîte de \d+|x\d+|\d+([.,]\d+)?\s*(g|kg|L|cl|ml))$/i, '')).join(', '))}</div></div>
        ${deja ? '<span class="badge ok">Dans vos plats</span>'
          : `<button class="principal" data-action="ajouterIdee" data-nom="${h(rec.nom)}">Ajouter</button>`}
      </div>`;
  }).join('');
}

// Remplit un plat avec les ingrédients d'une recette du carnet.
// Les ingrédients absents du catalogue y sont ajoutés (sans prix).
function appliquerRecette(plat, recette) {
  let crees = 0, ajoutes = 0;
  for (const ing of recette.ingredients) {
    const r = Recettes.versIngredient(ing, Etat.articles);
    if (r.cree) crees++;
    if (plat.ingredients.some((i) => i.articleId === r.articleId)) continue;
    plat.ingredients.push({ articleId: r.articleId, quantite: r.quantite });
    ajoutes++;
  }
  plat.nom = recette.nom;
  enregistrer();
  return { ajoutes, crees };
}
const texteCrees = (n) => (n ? ` (${n} ${n > 1 ? 'nouveaux articles' : 'nouvel article'} sans prix)` : '');

function suggestionsRecettes(nom) {
  const trouves = Recettes.chercher(nom).slice(0, 3);
  if (!trouves.length) return '';
  return trouves.map((r) => `
    <button class="large" style="margin-top:8px" data-action="utiliserRecette" data-nom="${h(r.nom)}">
      Remplir avec la recette « ${h(r.nom)} » (${r.ingredients.length} ingrédients)</button>`).join('');
}

/* ---------- Modifier un plat ---------- */
Ecrans.plat = () => {
  const p = brouillonPlat;
  return `
    <h1>${p._nouveau ? 'Nouveau plat' : 'Modifier le plat'}</h1>
    <label for="plat-nom">Nom du plat</label>
    <input id="plat-nom" value="${h(p.nom)}" data-champ="nomPlat" placeholder="Ex. : Gratin de pâtes" autocomplete="off">
    <div id="suggestions-recettes">${suggestionsRecettes(p.nom)}</div>
    <h2>Ingrédients</h2>
    <p class="doux">Quantité pour ce plat, dans l'unité de l'article (pièce, kg ou L).</p>
    ${p.ingredients.map((ing, i) => {
      const a = trouverArticle(ing.articleId);
      if (!a) return '';
      return `
        <div class="ligne">
          <span class="nom">${h(a.nom)}<small>${h(a.categorie)}</small></span>
          <input style="width:6.5em" inputmode="decimal" value="${Outils.nb(ing.quantite)}" data-champ="qteIng" data-i="${i}" aria-label="Quantité de ${h(a.nom)}">
          <span style="width:2.6em">${h(a.unite)}</span>
          <button class="petit danger" data-action="retirerIngredient" data-i="${i}" aria-label="Retirer ${h(a.nom)}">✕</button>
        </div>`;
    }).join('')}
    <div class="rangee"><button data-action="ajouterIngredient">+ Ajouter un ingrédient</button></div>
    <div class="rangee">
      <button data-action="annulerPlat">Annuler</button>
      <button class="principal" data-action="enregistrerPlat">Enregistrer</button>
    </div>
    ${p._nouveau ? '' : '<div class="rangee"><button class="danger" data-action="supprimerPlat">Supprimer ce plat</button></div>'}`;
};

/* ---------- Placard : « J'en ai déjà » ---------- */
Ecrans.placard = () => {
  const base = Etat.articles.filter((a) => a.basique).sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
  return `
    <h1>J'en ai déjà à la maison</h1>
    <p class="doux">En vert, vous en avez : rien à acheter. Quand un produit est fini, touchez-le : il passe en orange et s'ajoute à la liste.</p>
    ${base.map((a) => `
      <button class="stock ${a.enStock ? 'oui' : 'non'}" data-action="basculerStock" data-id="${h(a.id)}" aria-pressed="${a.enStock}">
        <span>${a.enStock ? '✓' : '!'}</span>
        <span>${h(phraseJai(a))}</span>
        <span class="etat">${a.enStock ? 'En stock' : 'À acheter'}</span>
      </button>`).join('')}
    ${base.length ? '' : '<p class="carte">Aucun produit de base pour le moment.</p>'}
    <div class="rangee"><button data-action="ajouterBasique">+ Ajouter un produit de base</button></div>`;
};

/* ---------- Catalogue d'articles ---------- */
Ecrans.articles = () => {
  const aVerifier = Etat.articles.filter((a) => etatPrix(a) !== 'ok').length;
  return `
    <h1>Mes articles</h1>
    <div class="rangee">
      <button class="principal" data-action="nouvelArticle">+ Nouvel article</button>
      <a class="bouton" href="#verifier-prix">Prix à vérifier (${aVerifier})</a>
    </div>
    <input type="search" id="recherche-articles" placeholder="Rechercher un article…" data-champ="rechercheArticles" autocomplete="off">
    <div id="liste-articles">${listeArticles('')}</div>`;
};
function listeArticles(recherche) {
  const r = sansAccents(recherche.toLowerCase());
  const liste = Etat.articles.filter((a) => !r || sansAccents(a.nom.toLowerCase()).includes(r));
  if (!liste.length) return '<p class="doux">Aucun article.</p>';
  return RAYONS.map((rayon) => {
    const ici = liste.filter((a) => (RAYONS.includes(a.categorie) ? a.categorie : 'Autre') === rayon)
      .sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
    if (!ici.length) return '';
    return `<div class="rayon-titre">${h(rayon)}</div>` + ici.map((a) => `
      <button class="ligne" data-action="modifierArticle" data-id="${h(a.id)}">
        <span class="nom">${h(a.nom)}
          <small>${[a.enseigne, a.majPrix ? 'prix du ' + Outils.dateFr(a.majPrix) : ''].filter(Boolean).map(h).join(' · ')}</small></span>
        <span class="prix">${prixTexte(a)}<br>${badgePrix(a).replace(/Prix de plus de \d+ jours/, 'Ancien')}</span>
      </button>`).join('');
  }).join('');
}

/* ---------- Modifier un article ---------- */
Ecrans.article = () => {
  const a = brouillonArticle;
  const enseignes = [...new Set(Etat.articles.map((x) => x.enseigne).filter(Boolean))].sort();
  const histo = [...a.historique].reverse().slice(0, 12);
  const max = Math.max(...histo.map((x) => x.prix), 0.01);
  return `
    <h1>${a._nouveau ? 'Nouvel article' : 'Modifier l’article'}</h1>
    <label for="f-nom">Nom</label>
    <input id="f-nom" value="${h(a.nom)}" placeholder="Ex. : Lait demi-écrémé 1 L">

    <label for="f-cat">Rayon (catégorie)</label>
    <select id="f-cat">${RAYONS.map((r) => `<option ${r === a.categorie ? 'selected' : ''}>${h(r)}</option>`).join('')}</select>

    <label>Vendu à</label>
    <div class="choix">${UNITES.map((u) => `
      <label><input type="radio" name="f-unite" value="${u}" ${u === a.unite ? 'checked' : ''}><span>${u === 'pièce' ? 'la pièce' : 'au ' + u}</span></label>`).join('')}
    </div>

    <label for="f-prix">Prix (€)${a.majPrix ? ` <span class="doux">— mis à jour le ${Outils.dateFr(a.majPrix)}</span>` : ''}</label>
    <input id="f-prix" inputmode="decimal" value="${a.prix == null ? '' : a.prix.toFixed(2).replace('.', ',')}" placeholder="Ex. : 1,05">
    ${badgePrix(a)}

    <label for="f-ens">Enseigne</label>
    <input id="f-ens" list="enseignes" value="${h(a.enseigne)}" placeholder="Ex. : Leclerc">
    <datalist id="enseignes">${enseignes.map((e) => `<option value="${h(e)}">`).join('')}</datalist>

    <label style="display:flex;align-items:center;gap:12px;margin-top:20px">
      <input type="checkbox" id="f-base" ${a.basique ? 'checked' : ''}> Produit de base (placard)
    </label>
    <label for="f-phrase">Bouton du placard : « J'ai … »</label>
    <input id="f-phrase" value="${h(a.phrase)}" placeholder="Ex. : du sel, de l'huile">

    <details style="margin-top:16px">
      <summary style="min-height:44px;font-weight:600;cursor:pointer">Plus d'options</summary>
      <label for="f-ean">Code-barres (facultatif)</label>
      <input id="f-ean" inputmode="numeric" value="${h(a.ean)}" placeholder="13 chiffres sous le code-barres">
      ${Etat.reglages.openPrices && !a._nouveau ? '<div class="rangee"><button data-action="chercherPrixOuverts">Chercher un prix sur Open Prices</button></div><div id="prix-ouverts"></div>' : ''}
    </details>

    ${histo.length ? `<h2>Évolution du prix</h2>
      ${histo.map((x) => `<div class="histo">
        <span>${Outils.dateFr(x.date)}</span>
        <div class="barre" style="width:${Math.round((x.prix / max) * 100)}%" title="${h(x.enseigne)}"></div>
        <span>${Outils.euros(x.prix)}</span></div>`).join('')}` : ''}

    <div class="rangee" style="margin-top:24px">
      <button data-action="annulerArticle">Annuler</button>
      <button class="principal" data-action="enregistrerArticle">Enregistrer</button>
    </div>
    ${a._nouveau ? '' : '<div class="rangee"><button class="danger" data-action="supprimerArticle">Supprimer cet article</button></div>'}`;
};

/* ---------- Plus : outils et réglages ---------- */
Ecrans.plus = () => {
  const aVerifier = Etat.articles.filter((a) => etatPrix(a) !== 'ok').length;
  return `
    <h1>Plus</h1>
    <div class="carte">
      <h2 style="margin-top:0">Mettre les prix à jour</h2>
      <div class="rangee">
        <a class="bouton principal" href="#ticket">Avec un ticket de caisse</a>
        <a class="bouton" href="#verifier-prix">À la main (${aVerifier} à vérifier)</a>
      </div>
    </div>
    <div class="carte">
      <h2 style="margin-top:0">Sauvegarder ou partager</h2>
      <p class="doux">Vos données restent sur cet appareil. Faites une copie de temps en temps, ou envoyez-la à un proche.</p>
      <div class="rangee">
        <button data-action="exporter">Enregistrer une copie</button>
        ${navigator.canShare ? '<button data-action="partager">Envoyer à un proche</button>' : ''}
        <label class="bouton" style="margin:0">Ouvrir une copie
          <input type="file" accept=".json,application/json" data-champ="importer" hidden></label>
      </div>
    </div>
    <div class="carte">
      <h2 style="margin-top:0">Réglages</h2>
      <label style="display:flex;align-items:center;gap:12px">
        <input type="checkbox" data-champ="openPrices" ${Etat.reglages.openPrices ? 'checked' : ''}>
        Prix ouverts Open Prices (Open Food Facts)
      </label>
      <p class="doux">Désactivé par défaut. Une fois activé, un bouton apparaît sur les articles qui ont un code-barres pour proposer des prix partagés par la communauté. Aucun site d'enseigne n'est consulté.</p>
      <div class="rangee">
        <button data-action="remettreExemple">Remettre les données d'exemple</button>
        <button class="danger" data-action="toutEffacer">Tout effacer</button>
      </div>
    </div>
    <p class="doux">Pour installer l'appli : dans le menu du navigateur, choisissez « Ajouter à l'écran d'accueil ».</p>`;
};

/* ---------- Prix à vérifier (saisie manuelle) ---------- */
Ecrans['verifier-prix'] = () => {
  const liste = Etat.articles.filter((a) => etatPrix(a) !== 'ok')
    .sort((x, y) => Outils.joursDepuis(y.majPrix) - Outils.joursDepuis(x.majPrix));
  return `
    <h1>Prix à vérifier</h1>
    <p class="doux">Prix manquants ou de plus de ${JOURS_PRIX_ANCIEN} jours. Tapez le nouveau prix, ou confirmez qu'il n'a pas changé.</p>
    ${liste.length ? '' : '<p class="carte">Tous les prix sont à jour. Bravo !</p>'}
    ${liste.map((a) => `
      <div class="carte">
        <strong>${h(a.nom)}</strong>
        <p class="doux">${a.prix == null ? 'Pas encore de prix.'
          : `Dernier prix : ${prixTexte(a)}${a.enseigne ? ' chez ' + h(a.enseigne) : ''}, il y a ${Outils.joursDepuis(a.majPrix)} jours.`}</p>
        <div class="rangee">
          <input inputmode="decimal" id="vp-${h(a.id)}" placeholder="Nouveau prix (€${a.unite === 'pièce' ? '' : ' / ' + a.unite})" aria-label="Nouveau prix de ${h(a.nom)}">
          <button class="principal" data-action="validerPrix" data-id="${h(a.id)}">Enregistrer</button>
          ${a.prix == null ? '' : `<button data-action="prixInchange" data-id="${h(a.id)}">Toujours ${Outils.euros(a.prix)}</button>`}
        </div>
      </div>`).join('')}`;
};

/* ---------- Ticket de caisse ---------- */
Ecrans.ticket = () => {
  const t = ticketEnCours;
  if (t && t.etape === 'lecture') {
    return `
      <h1>Lecture du ticket…</h1>
      <p id="lecture-msg">${h(t.message || 'Préparation…')}</p>
      <progress id="lecture-prog" max="1" ${t.progres == null ? '' : `value="${t.progres}"`}></progress>
      <p class="doux">La première fois, cela peut prendre une minute (l'appli télécharge l'outil de lecture). Tout se passe sur votre appareil.</p>`;
  }
  if (t && t.etape === 'verif') return ecranVerifTicket(t);

  return `
    <h1>Mettre à jour les prix avec un ticket</h1>
    <p class="doux">Prenez le ticket bien à plat, avec une bonne lumière. Pour un drive, ouvrez la facture PDF.</p>
    <label class="bouton principal large" style="margin:12px 0">Prendre le ticket en photo
      <input type="file" accept="image/*" capture="environment" data-champ="fichierTicket" hidden></label>
    <label class="bouton large" style="margin:12px 0">Choisir une photo ou un PDF
      <input type="file" accept="image/*,application/pdf,.pdf" data-champ="fichierTicket" hidden></label>
    <button class="large" data-action="ticketExemple">Essayer avec le ticket d'exemple</button>
    <p class="doux">Pour tester la lecture : <a href="exemple-ticket.png" target="_blank">photo de ticket d'exemple</a> et <a href="exemple-facture-drive.pdf" target="_blank">facture de drive d'exemple</a>. Enregistrez-les, puis choisissez-les ci-dessus.</p>
    <details>
      <summary style="min-height:44px;font-weight:600;cursor:pointer">Ou coller le texte du ticket</summary>
      <textarea id="ticket-texte" rows="8" placeholder="Collez ici le texte du ticket"></textarea>
      <div class="rangee"><button data-action="ticketTexte">Analyser ce texte</button></div>
    </details>`;
};

function ecranVerifTicket(t) {
  const options = (choix) => `
    <option value="" ${choix === '' ? 'selected' : ''}>— Ignorer cette ligne —</option>
    <option value="nouveau" ${choix === 'nouveau' ? 'selected' : ''}>+ Nouvel article</option>
    ${[...Etat.articles].sort((x, y) => x.nom.localeCompare(y.nom, 'fr'))
      .map((a) => `<option value="${h(a.id)}" ${choix === a.id ? 'selected' : ''}>${h(a.nom)}</option>`).join('')}`;
  const nbValides = t.lignes.filter((l) => l.valide && l.choix).length;

  return `
    <h1>Vérifier le ticket</h1>
    <div class="comparaison">
      <div><label for="t-ens">Enseigne</label><input id="t-ens" value="${h(t.enseigne)}" data-champ="ticketEnseigne"></div>
      <div><label for="t-date">Date</label><input id="t-date" type="date" value="${h(t.date)}" data-champ="ticketDate"></div>
    </div>
    <p class="doux">${t.lignes.length} ligne${t.lignes.length > 1 ? 's' : ''} trouvée${t.lignes.length > 1 ? 's' : ''}. Vérifiez chaque ligne, corrigez si besoin, puis enregistrez en bas.</p>
    ${t.lignes.map((l, i) => {
      const a = l.choix && l.choix !== 'nouveau' ? trouverArticle(l.choix) : null;
      const detail = [
        l.poids ? `${Outils.nb(l.poids)} kg × ${Outils.euros(l.prixUnitaire)}/kg` : '',
        l.quantite > 1 ? `${l.quantite} × ${Outils.euros(l.prixUnitaire)}` : '',
        `payé ${Outils.euros(l.total)}`,
      ].filter(Boolean).join(' · ');
      const badge = { memorise: '<span class="badge ok">Reconnu</span>', suggere: '<span class="badge ancien">À vérifier</span>', inconnu: '<span class="badge manquant">Inconnu</span>' }[l.certitude];
      return `
      <div class="ticket-ligne ${l.choix && l.valide ? 'valide' : ''} ${l.choix ? '' : 'ignore'}">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:start">
          <span class="libelle">${h(l.libelle)}</span>${badge}
        </div>
        <div class="doux">${h(detail)}</div>
        ${l.remise ? `<div class="doux">Remise de ${Outils.euros(l.remise)} : non comptée dans le prix habituel.</div>` : ''}
        <label for="t-art-${i}">Article du catalogue</label>
        <select id="t-art-${i}" data-champ="ticketChoix" data-i="${i}">${options(l.choix)}</select>
        ${l.certitude === 'inconnu' && l.choix !== 'nouveau'
          ? `<div class="rangee"><button data-action="ticketCreer" data-i="${i}">Créer l'article « ${h(joliNom(l.libelle))} »</button></div>` : ''}
        ${l.choix ? `
        <div class="comparaison" style="margin-top:8px">
          <div><div class="doux">Ancien prix</div><strong>${a ? prixTexte(a) : '—'}</strong>
            ${a && a.majPrix ? `<div class="doux">${Outils.dateFr(a.majPrix)}</div>` : ''}</div>
          <div><label for="t-prix-${i}" style="margin:0" class="doux">Nouveau prix${uniteLigne(l, a) === 'pièce' ? '' : ' / ' + uniteLigne(l, a)}</label>
            <input id="t-prix-${i}" inputmode="decimal" value="${l.nouveauPrix == null ? '' : l.nouveauPrix.toFixed(2).replace('.', ',')}" data-champ="ticketPrix" data-i="${i}"></div>
        </div>
        <label style="display:flex;align-items:center;gap:12px">
          <input type="checkbox" data-champ="ticketValide" data-i="${i}" ${l.valide ? 'checked' : ''}> Valider cette ligne
        </label>` : ''}
      </div>`;
    }).join('')}
    <div class="rangee">
      <button data-action="ticketAnnuler">Annuler</button>
      <button class="principal" data-action="ticketEnregistrer">Enregistrer ${nbValides} prix</button>
    </div>`;
}

// Unité du prix proposé pour une ligne de ticket
const uniteLigne = (l, a) => (a ? a.unite : l.poids ? 'kg' : 'pièce');
// "SCE TOMATE BASILIC" -> "Sce tomate basilic"
const joliNom = (t) => t.charAt(0) + t.slice(1).toLowerCase();

/* =========================================================
   4. LES ACTIONS
   ========================================================= */
const Actions = {};
const Champs = {}; // réactions aux saisies (input / change)

/* ---------- Dialogues ---------- */
Actions.dlgRepondre = (el) => fermerDialogue(el.dataset.valeur === 'oui');
Actions.dlgFermer = () => fermerDialogue(null);
Actions.dlgChoisir = (el) => fermerDialogue(el.dataset.id);
Actions.dlgNouvelArticle = () => fermerDialogue('nouveau');
Champs.rechercheChoix = (el) => ($('#choix-liste').innerHTML = listeChoix(el.value));

/* ---------- Liste ---------- */
Actions.cocher = (el) => {
  if (el.checked) Etat.coches[el.dataset.id] = true;
  else delete Etat.coches[el.dataset.id];
  enregistrer();
  el.closest('.ligne').classList.toggle('coche', el.checked);
};

Actions.ajouterExtra = async () => {
  const id = await choisirArticle({ titre: 'Ajouter à la liste' });
  if (id === 'nouveau') return nouvelArticle((nid) => ajouterExtra(nid), 'liste');
  if (id) { ajouterExtra(id); rafraichir(); afficherToast('Ajouté à la liste'); }
};
function ajouterExtra(id) {
  const ex = Etat.extras.find((e) => e.articleId === id);
  if (ex) ex.quantite += 1; else Etat.extras.push({ articleId: id, quantite: 1 });
  enregistrer();
}
Actions.extraPlus = (el) => changerExtra(el.dataset.id, +1);
Actions.extraMoins = (el) => changerExtra(el.dataset.id, -1);
function changerExtra(id, sens) {
  const ex = Etat.extras.find((e) => e.articleId === id);
  if (!ex) return;
  const a = trouverArticle(id);
  const pas = a && a.unite !== 'pièce' && ex.quantite < 1 ? 0.25 : 1;
  ex.quantite = Math.round((ex.quantite + sens * pas) * 100) / 100;
  if (ex.quantite <= 0) Etat.extras = Etat.extras.filter((e) => e !== ex);
  enregistrer(); rafraichir();
}

Actions.imprimer = () => window.print();

Actions.nouvelleSemaine = async () => {
  if (!await confirmer('Courses terminées ? Les plats seront décochés, les articles ajoutés à la main retirés et les cases vidées.', { oui: 'Oui, tout remettre à zéro' })) return;
  Etat.planning = []; Etat.extras = []; Etat.coches = {};
  enregistrer(); rafraichir(); afficherToast('Liste remise à zéro');
};

/* ---------- Repas et plats ---------- */
Actions.basculerPlat = (el) => {
  const id = el.dataset.id;
  Etat.planning = Etat.planning.includes(id) ? Etat.planning.filter((x) => x !== id) : [...Etat.planning, id];
  enregistrer(); rafraichir();
};
Actions.nouveauPlat = () => {
  brouillonPlat = { id: Outils.id('p'), nom: '', ingredients: [], _nouveau: true };
  aller('plat');
};
Actions.modifierPlat = (el) => {
  brouillonPlat = structuredClone(trouverPlat(el.dataset.id));
  aller('plat');
};
Champs.nomPlat = (el) => {
  brouillonPlat.nom = el.value;
  $('#suggestions-recettes').innerHTML = suggestionsRecettes(el.value);
};
Actions.utiliserRecette = (el) => {
  const rec = Recettes.liste.find((r) => r.nom === el.dataset.nom);
  const { ajoutes, crees } = appliquerRecette(brouillonPlat, rec);
  rafraichir();
  afficherToast(`${ajoutes} ingrédient${ajoutes > 1 ? 's' : ''} ajouté${ajoutes > 1 ? 's' : ''}${texteCrees(crees)}`);
};
Champs.rechercheIdees = (el) => ($('#liste-idees').innerHTML = listeIdees(el.value));
Actions.ajouterIdee = (el) => {
  const rec = Recettes.liste.find((r) => r.nom === el.dataset.nom);
  const plat = { id: Outils.id('p'), nom: rec.nom, ingredients: [] };
  const { crees } = appliquerRecette(plat, rec);
  Etat.plats.push(plat);
  enregistrer();
  $('#liste-idees').innerHTML = listeIdees($('#recherche-idees').value);
  afficherToast(`« ${rec.nom} » ajouté à vos plats${texteCrees(crees)}`);
};
Champs.qteIng = (el) => {
  const n = Outils.nombre(el.value);
  if (n != null && n >= 0) brouillonPlat.ingredients[el.dataset.i].quantite = n;
};
Actions.ajouterIngredient = async () => {
  const deja = brouillonPlat.ingredients.map((i) => i.articleId);
  const id = await choisirArticle({ titre: 'Ajouter un ingrédient', filtre: (a) => !deja.includes(a.id) });
  if (id === 'nouveau') {
    return nouvelArticle((nid) => brouillonPlat.ingredients.push({ articleId: nid, quantite: 1 }), 'plat');
  }
  if (id) { brouillonPlat.ingredients.push({ articleId: id, quantite: 1 }); rafraichir(); }
};
Actions.retirerIngredient = (el) => {
  brouillonPlat.ingredients.splice(Number(el.dataset.i), 1);
  rafraichir();
};
Actions.annulerPlat = () => { brouillonPlat = null; aller('repas'); };
Actions.enregistrerPlat = () => {
  const p = brouillonPlat;
  p.nom = p.nom.trim();
  if (!p.nom) return afficherToast('Donnez un nom au plat');
  const estNouveau = p._nouveau;
  delete p._nouveau;
  const i = Etat.plats.findIndex((x) => x.id === p.id);
  if (i >= 0) Etat.plats[i] = p; else Etat.plats.push(p);
  enregistrer();
  brouillonPlat = null;
  afficherToast(estNouveau ? 'Plat créé' : 'Plat enregistré');
  aller('repas');
};
Actions.supprimerPlat = async () => {
  if (!await confirmer(`Supprimer le plat « ${brouillonPlat.nom} » ?`, { oui: 'Supprimer', danger: true })) return;
  Etat.plats = Etat.plats.filter((p) => p.id !== brouillonPlat.id);
  Etat.planning = Etat.planning.filter((id) => id !== brouillonPlat.id);
  enregistrer(); brouillonPlat = null; aller('repas');
};

/* ---------- Placard ---------- */
Actions.basculerStock = (el) => {
  const a = trouverArticle(el.dataset.id);
  a.enStock = !a.enStock;
  enregistrer(); rafraichir();
  afficherToast(a.enStock ? `${a.nom} : en stock` : `${a.nom} : ajouté à la liste`);
};
Actions.ajouterBasique = async () => {
  const id = await choisirArticle({ titre: 'Ajouter un produit de base', filtre: (a) => !a.basique });
  if (id === 'nouveau') return nouvelArticle((nid) => Object.assign(trouverArticle(nid), { basique: true, enStock: true }), 'placard');
  if (id) {
    Object.assign(trouverArticle(id), { basique: true, enStock: true });
    enregistrer(); rafraichir();
  }
};

/* ---------- Articles ---------- */
Champs.rechercheArticles = (el) => ($('#liste-articles').innerHTML = listeArticles(el.value));

let retourApresArticle = 'articles';
function nouvelArticle(apres = null, retour = 'articles', modele = {}) {
  brouillonArticle = Object.assign({
    id: Outils.id('a'), nom: '', categorie: 'Épicerie', enseigne: '', prix: null, unite: 'pièce',
    majPrix: null, ean: '', basique: false, enStock: false, phrase: '', historique: [], _nouveau: true,
  }, modele);
  apresCreationArticle = apres;
  retourApresArticle = retour;
  aller('article');
}
Actions.nouvelArticle = () => nouvelArticle();
Actions.modifierArticle = (el) => {
  brouillonArticle = structuredClone(trouverArticle(el.dataset.id));
  apresCreationArticle = null; retourApresArticle = 'articles';
  aller('article');
};
Actions.annulerArticle = () => { brouillonArticle = null; aller(retourApresArticle); };
Actions.enregistrerArticle = () => {
  const a = brouillonArticle;
  const nom = $('#f-nom').value.trim();
  if (!nom) return afficherToast('Donnez un nom à l’article');
  const prixTape = Outils.nombre($('#f-prix').value);
  if ($('#f-prix').value.trim() && prixTape == null) return afficherToast('Prix non compris : tapez par ex. 1,05');

  Object.assign(a, {
    nom,
    categorie: $('#f-cat').value,
    unite: document.querySelector('input[name="f-unite"]:checked')?.value || 'pièce',
    enseigne: $('#f-ens').value.trim(),
    ean: $('#f-ean').value.replace(/\D/g, ''),
    phrase: $('#f-phrase').value.trim(),
  });
  const devientBasique = $('#f-base').checked && !a.basique;
  a.basique = $('#f-base').checked;
  if (devientBasique) a.enStock = true;
  if (prixTape !== a.prix) {
    if (prixTape == null) a.prix = null;
    else changerPrix(a, prixTape, { source: 'manuel' });
  }

  const estNouveau = a._nouveau;
  delete a._nouveau;
  const i = Etat.articles.findIndex((x) => x.id === a.id);
  if (i >= 0) Etat.articles[i] = a; else Etat.articles.push(a);
  enregistrer();
  brouillonArticle = null;
  if (estNouveau && apresCreationArticle) { apresCreationArticle(a.id); enregistrer(); }
  apresCreationArticle = null;
  afficherToast(estNouveau ? 'Article créé' : 'Article enregistré');
  aller(retourApresArticle);
};
Actions.supprimerArticle = async () => {
  const a = brouillonArticle;
  const plats = Etat.plats.filter((p) => p.ingredients.some((i) => i.articleId === a.id));
  const msg = plats.length
    ? `Supprimer « ${a.nom} » ? Il sera aussi retiré de : ${plats.map((p) => p.nom).join(', ')}.`
    : `Supprimer « ${a.nom} » ?`;
  if (!await confirmer(msg, { oui: 'Supprimer', danger: true })) return;
  Etat.articles = Etat.articles.filter((x) => x.id !== a.id);
  Etat.plats.forEach((p) => (p.ingredients = p.ingredients.filter((i) => i.articleId !== a.id)));
  Etat.extras = Etat.extras.filter((e) => e.articleId !== a.id);
  for (const k in Etat.correspondances) if (Etat.correspondances[k] === a.id) delete Etat.correspondances[k];
  enregistrer(); brouillonArticle = null; aller('articles');
};

/* ---------- Module Open Prices (désactivé par défaut) ---------- */
Champs.openPrices = (el) => {
  Etat.reglages.openPrices = el.checked; enregistrer();
  afficherToast(el.checked ? 'Open Prices activé' : 'Open Prices désactivé');
};
Actions.chercherPrixOuverts = async () => {
  const zone = $('#prix-ouverts');
  const ean = $('#f-ean').value.replace(/\D/g, '');
  if (!ean) { zone.innerHTML = '<p class="doux">Ajoutez d’abord le code-barres.</p>'; return; }
  zone.innerHTML = '<p class="doux">Recherche…</p>';
  try {
    const prix = await PrixOuverts.chercher(ean);
    zone.innerHTML = prix.length ? prix.map((p) => `
      <div class="ligne"><span class="nom">${Outils.euros(p.prix)}${p.parKg ? ' / kg' : ''}${p.promo ? ' (promo)' : ''}
        <small>${Outils.dateFr(p.date)}${p.magasin ? ' · ' + h(p.magasin) : ''}</small></span>
        <button class="petit" data-action="utiliserPrixOuvert" data-prix="${p.prix}">Utiliser</button></div>`).join('')
      : '<p class="doux">Aucun prix partagé pour ce code-barres.</p>';
  } catch (e) {
    zone.innerHTML = `<p class="doux">${h(e.message || 'Recherche impossible')}</p>`;
  }
};
Actions.utiliserPrixOuvert = (el) => {
  $('#f-prix').value = String(el.dataset.prix).replace('.', ',');
  afficherToast('Prix recopié : touchez Enregistrer pour le garder');
};

/* ---------- Prix à vérifier ---------- */
Actions.validerPrix = (el) => {
  const a = trouverArticle(el.dataset.id);
  const n = Outils.nombre($('#vp-' + CSS.escape(a.id)).value);
  if (n == null) return afficherToast('Tapez un prix, par ex. 1,05');
  changerPrix(a, n, { source: 'manuel' });
  enregistrer(); rafraichir(); afficherToast(`${a.nom} : ${Outils.euros(n)}`);
};
Actions.prixInchange = (el) => {
  const a = trouverArticle(el.dataset.id);
  changerPrix(a, a.prix, { source: 'manuel' });
  enregistrer(); rafraichir(); afficherToast('Prix confirmé');
};

/* ---------- Ticket de caisse ---------- */
Champs.fichierTicket = async (el) => {
  const fichier = el.files[0];
  if (!fichier) return;
  ticketEnCours = { etape: 'lecture', message: 'Préparation…', progres: null };
  rafraichir();
  try {
    const texte = await Ticket.lireFichier(fichier, (p, msg) => {
      const prog = $('#lecture-prog'), m = $('#lecture-msg');
      if (m && msg) m.textContent = msg;
      if (prog) { if (p == null) prog.removeAttribute('value'); else prog.value = p; }
    });
    preparerVerification(texte);
  } catch (e) {
    console.error(e);
    ticketEnCours = null; rafraichir();
    afficherToast(e.message || 'Lecture du ticket impossible');
  }
};
Actions.ticketExemple = () => preparerVerification(TICKET_EXEMPLE.replace('{DATE}', Outils.dateFr(Outils.dateLocale())));
Actions.ticketTexte = () => preparerVerification($('#ticket-texte').value);

function preparerVerification(texte) {
  const analyse = Ticket.analyser(texte);
  if (!analyse.articles.length) {
    ticketEnCours = null; rafraichir();
    return afficherToast('Aucun article reconnu. Essayez une photo plus nette.');
  }
  const lignes = Ticket.rapprocher(analyse.articles, Etat.articles, Etat.correspondances).map((l) => {
    const a = trouverArticle(l.articleId);
    return { ...l, choix: l.articleId, nouveauPrix: Ticket.prixPropose(l, a), valide: !!l.articleId };
  });
  ticketEnCours = {
    etape: 'verif',
    enseigne: analyse.enseigne,
    date: analyse.date || Outils.dateLocale(),
    lignes,
  };
  aller('ticket');
}

Champs.ticketEnseigne = (el) => (ticketEnCours.enseigne = el.value);
Champs.ticketDate = (el) => (ticketEnCours.date = el.value);
Champs.ticketPrix = (el) => (ticketEnCours.lignes[el.dataset.i].nouveauPrix = Outils.nombre(el.value));
Champs.ticketValide = (el) => {
  ticketEnCours.lignes[el.dataset.i].valide = el.checked;
  rafraichir();
};
Champs.ticketChoix = (el) => {
  const l = ticketEnCours.lignes[el.dataset.i];
  l.choix = el.value;
  l.valide = !!el.value;
  l.nouveauPrix = Ticket.prixPropose(l, trouverArticle(el.value));
  rafraichir();
};
Actions.ticketCreer = (el) => {
  const l = ticketEnCours.lignes[el.dataset.i];
  l.choix = 'nouveau'; l.valide = true; l.nouveauPrix = Ticket.prixPropose(l, null);
  rafraichir();
};
Actions.ticketAnnuler = () => { ticketEnCours = null; rafraichir(); };
Actions.ticketEnregistrer = () => {
  const t = ticketEnCours;
  const date = t.date || Outils.dateLocale();
  let n = 0, crees = 0;
  for (const l of t.lignes) {
    if (!l.valide || !l.choix || l.nouveauPrix == null) continue;
    let a;
    if (l.choix === 'nouveau') {
      a = {
        id: Outils.id('a'), nom: joliNom(l.libelle), categorie: 'Autre', enseigne: t.enseigne,
        prix: null, unite: l.poids ? 'kg' : 'pièce', majPrix: null, ean: '',
        basique: false, enStock: false, phrase: '', historique: [],
      };
      Etat.articles.push(a); crees++;
    } else {
      a = trouverArticle(l.choix);
    }
    if (!a) continue;
    changerPrix(a, l.nouveauPrix, { date, enseigne: t.enseigne, source: 'ticket' });
    Etat.correspondances[Ticket.cle(l.libelle)] = a.id; // mémorisé pour la prochaine fois
    n++;
  }
  enregistrer();
  ticketEnCours = null;
  afficherToast(`${n} prix mis à jour${crees ? `, ${crees} ${crees > 1 ? 'nouveaux articles' : 'nouvel article'} (rayon « Autre »)` : ''}`);
  aller('articles');
};

/* ---------- Sauvegarde / partage ---------- */
function fichierSauvegarde() {
  const contenu = JSON.stringify({ appli: 'appli-courses', exporteLe: new Date().toISOString(), donnees: Etat }, null, 1);
  const nom = `courses-${Outils.dateLocale()}.json`;
  return new File([contenu], nom, { type: 'application/json' });
}
Actions.exporter = () => {
  const f = fichierSauvegarde();
  const url = URL.createObjectURL(f);
  const lien = Object.assign(document.createElement('a'), { href: url, download: f.name });
  document.body.appendChild(lien); lien.click(); lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  afficherToast('Copie enregistrée dans vos téléchargements');
};
Actions.partager = async () => {
  const f = fichierSauvegarde();
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: 'Mes courses' });
    else Actions.exporter();
  } catch (e) { /* partage annulé */ }
};
Champs.importer = async (el) => {
  const f = el.files[0];
  el.value = '';
  if (!f) return;
  let recu;
  try {
    const json = JSON.parse(await f.text());
    recu = completerEtat(structuredClone(json.donnees || json));
    if (!Array.isArray(recu.articles)) throw new Error();
  } catch (e) {
    return afficherToast('Ce fichier n’est pas une copie de l’appli');
  }
  ouvrirDialogue(`
    <p style="font-size:17px;font-weight:600">Ce fichier contient ${recu.articles.length} articles et ${recu.plats.length} plats.</p>
    <p>Que voulez-vous faire ?</p>
    <button class="large principal" data-action="dlgRepondre" data-valeur="oui" style="margin:6px 0" id="imp-ajouter">Ajouter ce qui me manque</button>
    <p class="doux">Garde vos données et ajoute les articles et plats que vous n'avez pas.</p>
    <button class="large danger" data-action="importRemplacer" style="margin:6px 0">Tout remplacer par ce fichier</button>
    <button class="large" data-action="dlgFermer" style="margin:6px 0">Annuler</button>`);
  const rep = await new Promise((ok) => (reponseDialogue = ok));
  if (rep === true) {
    const ids = new Set(Etat.articles.map((a) => a.id));
    const nouveauxA = recu.articles.filter((a) => !ids.has(a.id));
    const idsP = new Set(Etat.plats.map((p) => p.id));
    const nouveauxP = recu.plats.filter((p) => !idsP.has(p.id));
    Etat.articles.push(...nouveauxA);
    Etat.plats.push(...nouveauxP);
    Etat.correspondances = Object.assign({}, recu.correspondances, Etat.correspondances);
    enregistrer(); rafraichir();
    afficherToast(`${nouveauxA.length} articles et ${nouveauxP.length} plats ajoutés`);
  } else if (rep === 'remplacer') {
    Etat = recu; enregistrer(); rafraichir();
    afficherToast('Données remplacées');
  }
};
Actions.importRemplacer = () => fermerDialogue('remplacer');

Actions.remettreExemple = async () => {
  if (!await confirmer('Remplacer toutes vos données par l’exemple ?', { oui: 'Remplacer', danger: true })) return;
  Etat = creerExemple(); enregistrer(); aller('liste');
};
Actions.toutEffacer = async () => {
  if (!await confirmer('Tout effacer : articles, plats, liste et prix ? Pensez à enregistrer une copie avant.', { oui: 'Tout effacer', danger: true })) return;
  Etat = completerEtat({}); enregistrer(); aller('liste');
};

/* =========================================================
   5. DÉMARRAGE
   ========================================================= */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || !Actions[el.dataset.action]) return;
  Actions[el.dataset.action](el, e);
});
// Saisies : texte (input) et listes / cases / fichiers (change)
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.champ && el.type !== 'checkbox' && el.type !== 'file' && el.tagName !== 'SELECT') Champs[el.dataset.champ]?.(el);
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.champ && (el.type === 'checkbox' || el.type === 'file' || el.tagName === 'SELECT')) Champs[el.dataset.champ]?.(el);
});
// Toucher le fond sombre ou la touche Échap ferme la fenêtre
$('#dialogue').addEventListener('click', (e) => { if (e.target.id === 'dialogue') fermerDialogue(null); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#dialogue').classList.contains('ouvert')) fermerDialogue(null); });
window.addEventListener('hashchange', () => afficher());
// Si une autre fenêtre de l'appli modifie les données, on se met à jour
window.addEventListener('storage', (e) => { if (e.key === CLE_STOCKAGE) { chargerEtat(); rafraichir(); } });

chargerEtat();
afficher(true);

// Fonctionnement hors connexion (installation sur l'écran d'accueil)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker', e));
}
