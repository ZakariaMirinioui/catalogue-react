const bcrypt = require('bcrypt');

const PASSWORD = 'MotDePasseDeMesure!';

async function main() {
  for (const rounds of [10, 12, 14]) {
    const label = `bcrypt ${rounds} tours`;
    console.time(label);
    const hash = await bcrypt.hash(PASSWORD, rounds);
    console.timeEnd(label);
    console.log(`  préfixe du hash : ${hash.slice(0, 7)}`);
    const valid = await bcrypt.compare(PASSWORD, hash);
    console.log(`  vérification : ${valid}`);
  }
}

main().catch((error) => {
  console.error('Erreur :', error.message);
  process.exit(1);
});
