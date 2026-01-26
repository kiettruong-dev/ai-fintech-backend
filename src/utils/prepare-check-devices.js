const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

let pid = 0; // product id
let sid = 0; // section id

const htmlPathArg = process.argv[2];
const htmlPath = htmlPathArg
  ? path.resolve(process.cwd(), htmlPathArg)
  : path.resolve(__dirname, 'check_devices.html');

const html = fs.readFileSync(htmlPath, 'utf8');
const $ = cheerio.load(html);

const structured = $('div.react-autosuggest__section-container')
  .map((_, el) => {
    const $container = $(el);
    const title = $container.find('.react-autosuggest__section-title').first().text().trim() || '';
    sid += 1;

    const product = $container
      .find('h4.product-title-search')
      .map((__, h4) => ({
        id: ++pid,
        name: $(h4).text().trim(),
        search_suggest: `Congrats! You can install eSIMs on ${$(h4).text().trim()}`,
        note: '',
        css: 'green',
      }))
      .get();

    return { id: sid, title, product };
  })
  .get();

const outPath = path.resolve(__dirname, '../../prisma/data-init/structured_devices-test.json');
fs.writeFileSync(outPath, JSON.stringify(structured, null, 2), 'utf8');

console.log(`Wrote ${structured.length} sections and ${pid} products to: ${outPath}`);
console.log('Done.');
