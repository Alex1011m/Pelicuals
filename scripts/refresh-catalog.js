// scripts/refresh-catalog.js
// Actualiza lib/movies-cache.json ejecutando el scraper multipágina.

const scrapers = require('../lib/scrapers');

console.log('[refresh-catalog] Iniciando actualización del catálogo...');
scrapers.refreshCatalog((err, data) => {
  if (err) {
    console.error('[refresh-catalog] Error:', err.message || err);
    process.exit(1);
  }
  const rows = (data && Array.isArray(data.rows)) ? data.rows : [];
  let totalItems = 0;
  for (let i = 0; i < rows.length; i++) {
    totalItems += (rows[i].items ? rows[i].items.length : 0);
  }
  console.log(`[refresh-catalog] Catálogo actualizado: ${rows.length} secciones, ${totalItems} entradas.`);
  process.exit(0);
});
