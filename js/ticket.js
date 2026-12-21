/* =========================================================
   Tickets de caisse : lecture (photo ou PDF), analyse des
   lignes et rapprochement avec le catalogue.

   - Photo : reconnaissance de texte avec Tesseract.js (dans le
     navigateur, rien n'est envoyé à un serveur).
   - PDF de drive : lecture du texte avec PDF.js ; si le PDF
     n'est qu'une image, on passe par la reconnaissance de texte.
   Les deux bibliothèques ne sont chargées qu'au premier usage.
   ========================================================= */

const Ticket = (() => {
  const URL_TESSERACT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  const URL_PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const URL_PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  // Enseignes reconnues sur l'en-tête du ticket (à compléter librement)
  const ENSEIGNES = [
    ['Carrefour', /CARREFOUR/], ['Leclerc', /LECLERC/], ['Intermarché', /INTERMARCH/],
    ['Auchan', /AUCHAN/], ['Lidl', /LIDL/], ['Aldi', /ALDI/], ['Super U', /SUPER\s*U\b|HYPER\s*U\b|SYSTEME\s*U|\bU\s*EXPRESS/],
    ['Monoprix', /MONOPRIX/], ['Casino', /CASINO/], ['Franprix', /FRANPRIX/], ['Cora', /\bCORA\b/],
    ['Netto', /NETTO/], ['Grand Frais', /GRAND\s*FRAIS/], ['Picard', /PICARD/], ['Biocoop', /BIOCOOP/],
  ];

  // Lignes à ne pas prendre pour des articles
  const IGNORER = /\b(SOUS[- ]?TOTAL|TOTAL|A PAYER|CB|CARTE BANCAIRE|CARTE FIDELITE|ESPECES|RENDU|MONNAIE|TVA|HT|TTC|MONTANT|NB\s*ART\w*|TICKET|MERCI|SIRET|TEL|CAISSE|CAISSIER\w*|FIDELITE|CAGNOTT\w*|SOLDE|AUTORIS\w*|PAIEMENT|VISA|MASTERCARD|SANS CONTACT|DEBIT)\b/;
  const REMISE = /(REMISE|PROMO|REDUC|BON\s+D?ACHAT|COUPON|AVANTAGE|BRADERIE|-\s*\d+\s*%|\bREM\b)/;

  const RE_PRIX_FIN = /(-?\s?\d{1,4}[.,]\d{2})\s*(?:€|EUR|[A-Z]{1,2}|\*)?\s*$/i;
  const RE_POIDS = /(\d+[.,]\d{1,3})\s*KG\s*[X*×]\s*(\d+[.,]\d{2})\s*(?:€|EUR)?\s*\/?\s*KG/i;
  const RE_QTE = /\b(\d{1,2})\s*[X*×]\s*(\d+[.,]\d{2})/i;
  // Factures de drive en colonnes : "LAIT 1L   2   1,09 €   2,18 €"
  const RE_COLONNES = /\s(\d{1,2})\s+(\d+[.,]\d{2})\s*(?:€|EUR)?\s+(\d+[.,]\d{2})\s*(?:€|EUR)?\s*$/i;

  const vers = (t) => Number(String(t).replace(/\s/g, '').replace(',', '.'));

  /* ---------- Chargement d'une bibliothèque externe ---------- */
  const charges = {};
  function chargerScript(url) {
    charges[url] ||= new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = url; s.onload = ok; s.onerror = () => ko(new Error('Connexion nécessaire pour lire le ticket'));
      document.head.appendChild(s);
    });
    return charges[url];
  }

  /* ---------- Lecture : fichier -> texte ---------- */
  async function lireFichier(fichier, progression = () => {}) {
    if (fichier.type === 'application/pdf' || /\.pdf$/i.test(fichier.name)) {
      return lirePdf(fichier, progression);
    }
    return lireImage(fichier, progression);
  }

  async function lireImage(image, progression) {
    progression(0, 'Préparation de la lecture…');
    await chargerScript(URL_TESSERACT);
    const resultat = await Tesseract.recognize(image, 'fra', {
      logger: (m) => {
        if (m.status === 'recognizing text') progression(m.progress, 'Lecture du ticket…');
        else if (m.status) progression(null, 'Préparation de la lecture…');
      },
    });
    return resultat.data.text;
  }

  async function lirePdf(fichier, progression) {
    progression(0, 'Ouverture du PDF…');
    await chargerScript(URL_PDFJS);
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL_PDFJS_WORKER;
    const doc = await pdfjsLib.getDocument({ data: await fichier.arrayBuffer() }).promise;
    let texte = '';
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const contenu = await page.getTextContent();
      texte += regrouperEnLignes(contenu.items) + '\n';
      progression(p / doc.numPages, 'Lecture du PDF…');
    }
    if (texte.replace(/\s/g, '').length > 30) return texte;

    // PDF "image" (scanné) : on dessine chaque page et on la lit
    let tout = '';
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const vue = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = vue.width; canvas.height = vue.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vue }).promise;
      tout += (await lireImage(canvas, progression)) + '\n';
    }
    return tout;
  }

  // Dans un PDF, le texte arrive en morceaux : on les remet en lignes
  function regrouperEnLignes(items) {
    const lignes = [];
    for (const it of items) {
      if (!it.str.trim()) continue;
      const y = Math.round(it.transform[5]);
      const x = it.transform[4];
      let l = lignes.find((li) => Math.abs(li.y - y) <= 3);
      if (!l) { l = { y, morceaux: [] }; lignes.push(l); }
      l.morceaux.push({ x, s: it.str });
    }
    return lignes
      .sort((a, b) => b.y - a.y)
      .map((l) => l.morceaux.sort((a, b) => a.x - b.x).map((m) => m.s).join('  '))
      .join('\n');
  }

  /* ---------- Analyse : texte -> enseigne, date, articles ---------- */
  function analyser(texte) {
    const brut = texte.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const MAJ = brut.map((l) => sansAccents(l).toUpperCase());

    // Enseigne : cherchée dans tout le ticket (souvent en en-tête)
    let enseigne = '';
    const tout = MAJ.join('\n');
    for (const [nom, re] of ENSEIGNES) if (re.test(tout)) { enseigne = nom; break; }

    // Date : premier JJ/MM/AAAA ou JJ/MM/AA ou JJ.MM.AAAA trouvé
    let date = '';
    const md = tout.match(/\b(\d{2})[/.-](\d{2})[/.-](\d{2,4})\b/);
    if (md) {
      let a = Number(md[3]); if (a < 100) a += 2000;
      const m = Number(md[2]), j = Number(md[1]);
      if (m >= 1 && m <= 12 && j >= 1 && j <= 31) {
        date = `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
      }
    }

    const articles = [];
    let enAttente = null; // nom d'article sans prix, en attente de sa ligne poids/quantité
    const dernier = () => articles[articles.length - 1];

    for (let i = 0; i < MAJ.length; i++) {
      const L = MAJ[i];
      if (IGNORER.test(L)) { enAttente = null; continue; }

      const prixFin = L.match(RE_PRIX_FIN);
      const poids = L.match(RE_POIDS);
      const qte = L.match(RE_QTE);
      const lettres = (L.match(/[A-Z]/g) || []).length;

      // 1) Ligne de poids : "0,412 kg x 13,20 EUR/kg   5,44"
      if (poids) {
        const kg = vers(poids[1]), prixKg = vers(poids[2]);
        const apres = prixFin && prixFin.index >= poids.index + poids[0].length;
        const total = apres ? vers(prixFin[1]) : Math.round(kg * prixKg * 100) / 100;
        const cible = enAttente
          ? (articles.push(nouvelArticle(enAttente, total)), dernier())
          : dernier();
        if (cible) { cible.poids = kg; cible.prixUnitaire = prixKg; cible.unite = 'kg'; cible.total = total; }
        enAttente = null;
        continue;
      }

      // 2) Remise / promotion : se rattache à l'article précédent
      if (prixFin && (vers(prixFin[1]) < 0 || REMISE.test(L)) && dernier()) {
        dernier().remise = Math.round(((dernier().remise || 0) + Math.abs(vers(prixFin[1]))) * 100) / 100;
        enAttente = null;
        continue;
      }

      // 3) Ligne de quantité seule : "2 x 1,09   2,18"
      if (qte && lettres <= 2) {
        const n = Number(qte[1]), pu = vers(qte[2]);
        const total = prixFin && prixFin.index > qte.index + qte[0].length - 1 ? vers(prixFin[1]) : n * pu;
        const cible = enAttente
          ? (articles.push(nouvelArticle(enAttente, total)), dernier())
          : dernier();
        if (cible) { cible.quantite = n; cible.prixUnitaire = pu; cible.total = total; }
        enAttente = null;
        continue;
      }

      // 4) Ligne d'article avec son prix : "SPAGHETTI N5 500G   0,99"
      if (prixFin && lettres >= 2) {
        let libelle = L.slice(0, prixFin.index).trim();
        const a = nouvelArticle(libelle, vers(prixFin[1]));
        const col = L.match(RE_COLONNES);
        if (col && !qte) {
          a.libelle = L.slice(0, col.index).trim();
          a.quantite = Number(col[1]); a.prixUnitaire = vers(col[2]);
        } else if (qte) { // "LAIT 2 x 1,09 2,18" sur une seule ligne
          a.libelle = libelle.replace(qte[0], '').trim();
          a.quantite = Number(qte[1]); a.prixUnitaire = vers(qte[2]);
        }
        articles.push(a);
        enAttente = null;
        continue;
      }

      // 5) Ligne de texte seule : peut-être un nom d'article dont le prix suit
      enAttente = lettres >= 3 && !/\d{2}[/.]\d{2}[/.]\d{2}/.test(L) ? L : null;
    }

    articles.forEach((a, i) => { a.index = i; a.libelle = nettoyerLibelle(a.libelle); });
    return { enseigne, date, articles: articles.filter((a) => a.libelle && a.total > 0) };
  }

  function nouvelArticle(libelle, total) {
    return { libelle, total, quantite: 1, prixUnitaire: total, unite: 'pièce', poids: null, remise: 0 };
  }

  function nettoyerLibelle(t) {
    return t.replace(/[*#]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  }

  function sansAccents(t) {
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/æ/g, 'ae').replace(/Æ/g, 'AE');
  }

  /* ---------- Rapprochement avec le catalogue ---------- */

  // Clé de mémorisation : libellé sans quantités ni chiffres
  function cle(libelle) {
    return sansAccents(libelle).toUpperCase()
      .replace(/\b\d+([.,]\d+)?\s*(G|KG|L|CL|ML|X)?\b/g, ' ')
      .replace(/[^A-Z]+/g, ' ').trim();
  }

  function mots(t) {
    return cle(t).split(' ').filter((m) => m.length >= 2);
  }

  // Score de ressemblance entre un libellé abrégé et un nom d'article.
  // "SCE TOMATE BASILIC" ressemble à "Sauce tomate 500 g" grâce à "TOMATE".
  // Les abréviations comptent aussi : "ECR" -> "ÉCRÉMÉ".
  function ressemblance(libelle, nomArticle) {
    const a = mots(libelle), b = mots(nomArticle);
    if (!a.length || !b.length) return 0;
    let score = 0;
    for (const m of a) {
      let meilleur = 0;
      for (const n of b) {
        if (m === n) meilleur = Math.max(meilleur, 1);
        else if (m.length >= 3 && n.startsWith(m)) meilleur = Math.max(meilleur, 0.8);
        else if (n.length >= 3 && m.startsWith(n)) meilleur = Math.max(meilleur, 0.7);
        else if (m[0] === n[0] && sousSuite(m, n)) meilleur = Math.max(meilleur, 0.6); // SCE -> SAUCE
        else if (m.length >= 3 && n.length >= 3 && m.slice(0, 3) === n.slice(0, 3)) meilleur = Math.max(meilleur, 0.4);
      }
      score += meilleur;
    }
    return score / Math.max(a.length, b.length * 0.75);
  }

  // Vrai si toutes les lettres de "court" apparaissent dans "long", dans l'ordre
  function sousSuite(court, long) {
    let i = 0;
    for (const c of long) if (c === court[i]) i++;
    return i === court.length;
  }

  // Pour chaque ligne : article mémorisé, sinon meilleure suggestion
  function rapprocher(lignes, catalogue, memoire) {
    return lignes.map((l) => {
      const k = cle(l.libelle);
      if (memoire[k] && catalogue.some((a) => a.id === memoire[k])) {
        return { ...l, articleId: memoire[k], certitude: 'memorise' };
      }
      let meilleur = null, scoreMax = 0;
      for (const a of catalogue) {
        const s = ressemblance(l.libelle, a.nom);
        if (s > scoreMax) { scoreMax = s; meilleur = a; }
      }
      if (meilleur && scoreMax >= 0.3) return { ...l, articleId: meilleur.id, certitude: 'suggere' };
      return { ...l, articleId: '', certitude: 'inconnu' };
    });
  }

  // Prix proposé pour l'article du catalogue, selon son unité :
  // au kg -> prix au kg ; à la pièce -> prix d'une pièce (hors remise)
  function prixPropose(ligne, article) {
    if (article && article.unite === 'kg' && ligne.poids) return ligne.prixUnitaire;
    if (article && article.unite !== 'kg' && ligne.poids) return ligne.total;
    return ligne.prixUnitaire;
  }

  return { lireFichier, analyser, rapprocher, prixPropose, cle, ressemblance };
})();
