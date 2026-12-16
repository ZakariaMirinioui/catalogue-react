import fs from 'node:fs';

const source = 'C:/Users/ziko9/AppData/Local/Temp/opencode/catalogue-api-sql-out.log';
const lines = fs
  .readFileSync(source, 'utf8')
  .split(/\r?\n/)
  .filter((line) => line.startsWith('prisma:query'));

const excerpt = [];
let index = lines.findIndex((line) => line.includes('"Review"'));
// On prend la requête de contrôle du produit, la requête des avis et la requête IN des auteurs.
const start = Math.max(0, index - 1);
excerpt.push(...lines.slice(start, start + 3));

const output = [
  '=== Extrait du journal Prisma (log: ["query"]) ===',
  'Requêtes émises pour GET /products/1/reviews (contrôle produit, avis, auteurs chargés par un seul IN) :',
  ...excerpt,
  '',
].join('\n');

fs.writeFileSync('docs/mesures/api-sql-queries.txt', output, 'utf8');
console.log(output);
