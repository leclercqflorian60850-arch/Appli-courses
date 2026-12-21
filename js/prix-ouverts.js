/* =========================================================
   Module séparé : prix ouverts « Open Prices » (Open Food Facts)
   https://prices.openfoodfacts.org

   - DÉSACTIVÉ par défaut (Plus > Réglages).
   - Ne fonctionne que pour les articles qui ont un code-barres.
   - Ne récupère que des prix partagés librement par la
     communauté. Aucun site d'enseigne n'est consulté.
   - Ne modifie rien tout seul : il PROPOSE des prix, c'est
     vous qui choisissez d'en garder un.
   ========================================================= */

const PrixOuverts = (() => {
  const API = 'https://prices.openfoodfacts.org/api/v1/prices';

  // Renvoie les derniers prix connus pour un code-barres (EAN)
  async function chercher(ean) {
    const url = `${API}?product_code=${encodeURIComponent(ean)}&currency=EUR&order_by=-date&size=10`;
    const rep = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!rep.ok) throw new Error(`Open Prices ne répond pas (${rep.status})`);
    const json = await rep.json();
    return (json.items || []).map((p) => ({
      prix: Number(p.price),
      date: p.date,
      parKg: p.price_per === 'KILOGRAM',
      promo: !!p.price_is_discounted,
      magasin: [p.location?.osm_name, p.location?.osm_address_city].filter(Boolean).join(', '),
    }));
  }

  return { chercher };
})();
