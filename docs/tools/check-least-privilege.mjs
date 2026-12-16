import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const envFile = fs.readFileSync('api/.env', 'utf8');
const match = envFile.match(/^MONGO_URI=(.+)$/m);
if (!match) {
  throw new Error('MONGO_URI introuvable dans api/.env');
}
const uri = match[1].trim();

const js = `
const app = db.getSiblingDB('catalogue');
print('base courante : ' + db.getName());
print('catalogue.users = ' + app.users.countDocuments());
print('catalogue.products = ' + app.products.countDocuments());
try {
  const other = db.getSiblingDB('catalogue_test');
  print('catalogue_test.users = ' + other.users.countDocuments());
} catch (error) {
  print('lecture catalogue_test refusee : ' + error.codeName + ' - ' + error.errmsg);
}
try {
  const other = db.getSiblingDB('catalogue_bench');
  print('catalogue_bench.products = ' + other.products.countDocuments());
} catch (error) {
  print('lecture catalogue_bench refusee : ' + error.codeName + ' - ' + error.errmsg);
}
print('roles de catalogue_app : ' + JSON.stringify(app.getUser('catalogue_app').roles));
`;

const result = spawnSync(
  'docker',
  ['exec', 'catalogue-mongo', 'mongosh', '--quiet', uri, '--eval', js],
  { encoding: 'utf8' }
);
const output = `${result.stdout}${result.stderr}`;
fs.writeFileSync('docs/mesures/least-privilege.txt', output, 'utf8');
console.log(output);
process.exit(result.status ?? 1);
