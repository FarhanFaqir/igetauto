const puppeteer = require('puppeteer');
const fs = require('fs-extra');
const path = require('path');

const BASE_URL = 'https://www.goo-net-exchange.com';
const OUTPUT_FILE = path.join(__dirname, 'data', 'cars.json');
const IMAGES_DIR = path.join(__dirname, 'data', 'images');

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

const ALL_MAKES = [
  'TOYOTA', 'NISSAN', 'HONDA', 'MAZDA', 'MITSUBISHI',
  'SUBARU', 'DAIHATSU', 'SUZUKI', 'ISUZU', 'VOLKSWAGEN',
  'BMW', 'MERCEDES_BENZ', 'LEXUS', 'INFINITI', 'AUDI',
];

async function launchBrowser() {
  return puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled'],
    defaultViewport: { width: 1280, height: 900 },
  });
}

function agentPage(browser) {
  return async () => {
    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
    return page;
  };
}

async function getModelUrls(browser, make) {
  const newPage = agentPage(browser);
  const page = await newPage();
  try {
    await page.goto(`${BASE_URL}/usedcars/${make}/`, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(1500);
    const urls = await page.evaluate((base, make) => {
      return [...new Set(
        Array.from(document.querySelectorAll(`a[href*="/usedcars/${make}/"]`))
          .map((a) => a.href)
          .filter((href) => {
            const p = href.replace(base, '').replace(/^\/|\/$/g, '').split('/');
            return p.length === 3 && p[0] === 'usedcars' && !href.includes('#') && !href.includes('grade-');
          })
      )];
    }, BASE_URL, make);
    return urls;
  } catch (e) {
    console.error(`[Models] ${make}:`, e.message);
    return [];
  } finally {
    await page.close();
  }
}

async function getCarLinksFromModelPage(browser, modelUrl, maxPages = 10) {
  const newPage = agentPage(browser);
  const page = await newPage();
  const links = [];
  try {
    await page.goto(modelUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(1500);
    let pg = 1;
    while (pg <= maxPages) {
      const found = await page.evaluate(() =>
        Array.from(document.querySelectorAll('a.spread_link_new_tab'))
          .map((a) => a.href)
          .filter((h) => {
            const parts = h.replace(/\/$/, '').split('/');
            const last = parts[parts.length - 1];
            return last && last.length > 5 && !last.startsWith('grade-');
          })
      );
      if (!found.length) break;
      links.push(...found);
      const next = await page.$('a.nextpostslink.next');
      if (!next || pg >= maxPages) break;
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 20000 }).catch(() => {}),
        page.click('a.nextpostslink.next'),
      ]);
      await delay(1500);
      pg++;
    }
  } catch (e) {
    console.error(`[CarLinks] ${modelUrl}:`, e.message);
  } finally {
    await page.close();
  }
  return [...new Set(links)];
}

async function scrapeCarDetail(browser, url) {
  const newPage = agentPage(browser);
  const page = await newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await delay(1000);
    return await page.evaluate((pageUrl) => {
      const getText = (sel) => document.querySelector(sel)?.innerText?.trim() || null;
      const make = getText('p.ttl1');
      const title = document.querySelector('h1.sub')?.innerText?.trim() || null;
      const price = getText('h2.price');
      const year = getText('p.date');
      const location = document.querySelector('p.location')?.innerText?.replace(/\s+/g, ' ').trim() || null;
      const stockNumber = document.querySelector('p.number span')?.innerText?.trim() || null;
      const interiorRating = document.querySelectorAll('p.rate-sub')[0]?.innerText?.trim() || null;
      const exteriorRating = document.querySelectorAll('p.rate-sub')[1]?.innerText?.trim() || null;

      const specs = {};
      document.querySelectorAll('.list-info dl, .bgwhite01 dl').forEach((dl) => {
        const dt = dl.querySelector('dt')?.innerText?.trim();
        const dd = dl.querySelector('dd')?.innerText?.replace(/\s+/g, ' ').trim();
        if (dt && dd) specs[dt] = dd;
      });

      const features = Array.from(document.querySelectorAll('li.active'))
        .map((li) => li.innerText.trim())
        .filter((t) => t.length > 0 && t.length < 80);

      const images = [...new Set(
        Array.from(document.querySelectorAll('img'))
          .map((img) => img.src || img.dataset.src || '')
          .filter((src) => src.includes('picture1.goo-net.com') && src.includes('/J/'))
      )].slice(0, 10);

      return {
        url: pageUrl,
        make,
        title,
        price,
        year,
        monthYear: specs['Month/Year'] || null,
        color: specs['Color'] || null,
        mileage: specs['Mileage'] || null,
        transmission: specs['Transmission'] || null,
        fuel: specs['Fuel'] || null,
        driveSystem: specs['Drive System'] || null,
        engineCC: specs['Engine'] || null,
        steering: specs['Steering'] || null,
        doors: specs['Doors'] || null,
        location,
        stockNumber,
        interiorRating,
        exteriorRating,
        features,
        specs,
        images,
        scrapedAt: new Date().toISOString(),
      };
    }, url);
  } catch (e) {
    console.error(`[Detail] ${url}:`, e.message);
    return { url, error: e.message, scrapedAt: new Date().toISOString() };
  } finally {
    await page.close();
  }
}

async function downloadImages(browser, carData) {
  if (!carData.images?.length) return carData;
  const safeId = (carData.stockNumber || Date.now()).toString().replace(/[^a-z0-9]/gi, '_');
  const dir = path.join(IMAGES_DIR, safeId);
  await fs.ensureDir(dir);
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  const localImages = [];
  for (let i = 0; i < carData.images.length; i++) {
    try {
      const resp = await page.goto(carData.images[i], { timeout: 15000 });
      const buf = await resp.buffer();
      const fp = path.join(dir, `${i + 1}.jpg`);
      await fs.writeFile(fp, buf);
      localImages.push(fp);
    } catch (e) { /* skip */ }
  }
  await page.close();
  return { ...carData, localImages };
}

async function scrape(options = {}) {
  const {
    makes = ALL_MAKES,
    maxModels = Infinity,
    maxPages = 5,
    maxCars = Infinity,
    carsPerMake = Infinity,
    downloadImgs = false,
    concurrency = 3,
  } = options;

  await fs.ensureDir(path.join(__dirname, 'data'));

  let results = [];
  if (await fs.pathExists(OUTPUT_FILE)) {
    results = await fs.readJson(OUTPUT_FILE);
    console.log(`[Scraper] Resuming — ${results.length} cars already saved.`);
  }
  const scrapedUrls = new Set(results.map((r) => r.url));

  const browser = await launchBrowser();
  console.log('[Scraper] Browser launched.');

  try {
    for (const make of makes) {
      if (results.length >= maxCars) break;
      console.log(`\n[Make] ${make}`);

      const modelUrls = await getModelUrls(browser, make);
      console.log(`[Make] ${make} — ${modelUrls.length} models`);

      let makeCount = results.filter((r) => r.make === make).length;

      for (const modelUrl of modelUrls.slice(0, maxModels)) {
        if (results.length >= maxCars || makeCount >= carsPerMake) break;

        const modelName = modelUrl.replace(/\/$/, '').split('/').pop();
        console.log(`  [Model] ${make}/${modelName}`);

        const carLinks = await getCarLinksFromModelPage(browser, modelUrl, maxPages);
        const newLinks = carLinks.filter((l) => !scrapedUrls.has(l));
        console.log(`  [Model] ${newLinks.length} new links`);

        for (let i = 0; i < newLinks.length; i += concurrency) {
          if (results.length >= maxCars || makeCount >= carsPerMake) break;
          const remaining = Math.min(concurrency, carsPerMake - makeCount);
          const batch = newLinks.slice(i, i + remaining);

          let batchResults = await Promise.all(batch.map((url) => scrapeCarDetail(browser, url)));
          if (downloadImgs) batchResults = await Promise.all(batchResults.map((c) => downloadImages(browser, c)));

          for (const car of batchResults) {
            results.push(car);
            scrapedUrls.add(car.url);
            makeCount++;
          }

          await fs.writeJson(OUTPUT_FILE, results, { spaces: 2 });
          console.log(`  [Progress] ${results.length} total (${make}: ${makeCount})`);
          await delay(1500);
        }
      }
    }

    console.log(`\n[Scraper] Done! ${results.length} cars saved to ${OUTPUT_FILE}`);
    return results;
  } finally {
    await browser.close();
  }
}

module.exports = { scrape, ALL_MAKES };

if (require.main === module) {
  const args = process.argv.slice(2);
  const makes = args.filter((a) => !a.startsWith('--') && ALL_MAKES.includes(a.toUpperCase())).map((a) => a.toUpperCase());
  const getArg = (f) => { const i = args.indexOf(f); return i !== -1 ? parseInt(args[i + 1]) : undefined; };

  const opts = {
    makes: makes.length ? makes : ALL_MAKES,
    maxModels: getArg('--maxModels') || Infinity,
    maxPages: getArg('--maxPages') || 5,
    maxCars: getArg('--maxCars') || Infinity,
    carsPerMake: getArg('--carsPerMake') || Infinity,
    downloadImgs: args.includes('--images'),
    concurrency: getArg('--concurrency') || 3,
  };

  console.log('[Scraper] Options:', {
    ...opts,
    makes: opts.makes.join(', '),
    maxModels: opts.maxModels === Infinity ? 'all' : opts.maxModels,
    maxCars: opts.maxCars === Infinity ? 'all' : opts.maxCars,
    carsPerMake: opts.carsPerMake === Infinity ? 'all' : opts.carsPerMake,
  });

  scrape(opts).catch(console.error);
}
