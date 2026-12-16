#!/bin/bash
set -euo pipefail

DATA_DIR=/data/db
KEYFILE=/data/keyfile
REPLICA_SET="${MONGO_REPLICA_SET:-rs0}"

mkdir -p "$DATA_DIR"

if [ ! -f "$KEYFILE" ]; then
  openssl rand -base64 756 > "$KEYFILE"
fi
chmod 400 "$KEYFILE"
chown -R mongodb:mongodb /data

# --- Phase 1 : amorçage sur la boucle locale, sans authentification ---
# On initialise le replica set et on crée les utilisateurs, puis on redémarre avec auth + keyFile.
gosu mongodb mongod --replSet "$REPLICA_SET" --bind_ip 127.0.0.1 --port 27017 --dbpath "$DATA_DIR" > /data/mongod-bootstrap.log 2>&1 &
BOOT_PID=$!

for i in $(seq 1 60); do
  if mongosh --quiet --eval "db.adminCommand('ping').ok" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! mongosh --quiet --eval "try { rs.status().ok } catch (e) { 0 }" 2>/dev/null | grep -q '^1$'; then
  mongosh --quiet --eval "rs.initiate({ _id: '${REPLICA_SET}', members: [{ _id: 0, host: 'localhost:27017' }] })"
fi

for i in $(seq 1 60); do
  if mongosh --quiet --eval "db.hello().isWritablePrimary" 2>/dev/null | grep -q 'true'; then
    break
  fi
  sleep 1
done

mongosh --quiet --eval "
  const admin = db.getSiblingDB('admin');
  if (!admin.getUser('${MONGO_INITDB_ROOT_USERNAME}')) {
    admin.createUser({
      user: '${MONGO_INITDB_ROOT_USERNAME}',
      pwd: '${MONGO_INITDB_ROOT_PASSWORD}',
      roles: [{ role: 'root', db: 'admin' }]
    });
  }

  const app = db.getSiblingDB('catalogue');
  if (!app.getUser('${MONGO_APP_USER}')) {
    app.createUser({
      user: '${MONGO_APP_USER}',
      pwd: '${MONGO_APP_PASSWORD}',
      roles: [{ role: 'readWrite', db: 'catalogue' }]
    });
  }

  const test = db.getSiblingDB('catalogue_test');
  if (!test.getUser('${MONGO_TEST_USER}')) {
    test.createUser({
      user: '${MONGO_TEST_USER}',
      pwd: '${MONGO_TEST_PASSWORD}',
      roles: [
        { role: 'readWrite', db: 'catalogue_test' },
        { role: 'readWrite', db: 'catalogue_bench' }
      ]
    });
  }
"

mongosh --quiet --eval "db.getSiblingDB('admin').shutdownServer()" >/dev/null 2>&1 || true
wait "$BOOT_PID" 2>/dev/null || true

# --- Phase 2 : démarrage définitif avec authentification et keyFile ---
gosu mongodb mongod --replSet "$REPLICA_SET" --bind_ip_all --keyFile "$KEYFILE" --auth > /data/mongod.log 2>&1 &
MONGO_PID=$!

for i in $(seq 1 60); do
  if mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand('ping').ok" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "MongoDB replica set ${REPLICA_SET} prêt (authentification activée)."
exec gosu mongodb tail -f /data/mongod.log
