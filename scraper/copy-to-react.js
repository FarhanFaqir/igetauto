/**
 * After scraping, run this to copy cars.json into the React app:
 *   node copy-to-react.js
 */
const fs = require('fs-extra');
const path = require('path');

const SRC = path.join(__dirname, 'data', 'cars.json');
const DST = path.join(__dirname, '..', 'src', 'data', 'cars.json');

(async () => {
  if (!await fs.pathExists(SRC)) {
    console.error('No data/cars.json found. Run the scraper first.');
    process.exit(1);
  }
  await fs.copy(SRC, DST);
  const cars = await fs.readJson(DST);
  console.log(`Copied ${cars.length} cars → src/data/cars.json`);
})();
