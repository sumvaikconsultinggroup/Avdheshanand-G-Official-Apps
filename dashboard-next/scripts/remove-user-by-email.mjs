/**
 * Remove a user (and related docs keyed by that email/userId) from MongoDB.
 * Usage: node scripts/remove-user-by-email.mjs chirag@sumvaik.com [--dry]
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient, ObjectId } from 'mongodb';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const emailArg = (process.argv[2] || '').trim().toLowerCase();
const dryRun = process.argv.includes('--dry');

if (!emailArg || !emailArg.includes('@')) {
  console.error('Usage: node scripts/remove-user-by-email.mjs <email> [--dry]');
  process.exit(1);
}

function loadUri() {
  const envPath = path.join(root, '.env.local');
  const env = fs.readFileSync(envPath, 'utf8');
  const line = env.split(/\r?\n/).find((l) => l.startsWith('MONGODB_URI=') && !l.trim().startsWith('#'));
  if (!line) throw new Error('MONGODB_URI not found in .env.local');
  return line.slice('MONGODB_URI='.length).trim();
}

const emailFilter = {
  $or: [
    { email: { $regex: `^${emailArg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
    { Email: { $regex: `^${emailArg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
    { userEmail: { $regex: `^${emailArg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
    { customerEmail: { $regex: `^${emailArg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
  ],
};

async function main() {
  const client = new MongoClient(loadUri());
  await client.connect();

  const dbs = (await client.db().admin().listDatabases()).databases
    .map((d) => d.name)
    .filter((n) => !['admin', 'local', 'config'].includes(n));

  const report = [];
  const userIds = [];

  for (const dbName of dbs) {
    const db = client.db(dbName);
    const cols = await db.listCollections().toArray();
    for (const { name: colName } of cols) {
      const col = db.collection(colName);
      const docs = await col.find(emailFilter).project({ _id: 1, email: 1, Email: 1 }).toArray();
      if (!docs.length) continue;
      report.push({ db: dbName, collection: colName, count: docs.length, ids: docs.map((d) => String(d._id)) });
      if (/^users$/i.test(colName) || colName === 'User' || colName === 'users') {
        userIds.push(...docs.map((d) => d._id));
      }
    }
  }

  console.log(JSON.stringify({ email: emailArg, dryRun, matches: report, userIds: userIds.map(String) }, null, 2));

  if (dryRun) {
    await client.close();
    return;
  }

  let deleted = 0;
  for (const hit of report) {
    const res = await client.db(hit.db).collection(hit.collection).deleteMany({
      _id: { $in: hit.ids.map((id) => (ObjectId.isValid(id) ? new ObjectId(id) : id)) },
    });
    deleted += res.deletedCount;
    console.log(`deleted ${res.deletedCount} from ${hit.db}.${hit.collection}`);
  }

  // Also wipe related rows by userId if we found User docs
  if (userIds.length) {
    const relatedFields = ['userId', 'user_id', 'devoteeId', 'createdBy'];
    for (const dbName of dbs) {
      const db = client.db(dbName);
      const cols = await db.listCollections().toArray();
      for (const { name: colName } of cols) {
        const col = db.collection(colName);
        for (const field of relatedFields) {
          const filter = {
            $or: [
              { [field]: { $in: userIds } },
              { [field]: { $in: userIds.map(String) } },
            ],
          };
          const count = await col.countDocuments(filter);
          if (!count) continue;
          const res = await col.deleteMany(filter);
          deleted += res.deletedCount;
          console.log(`deleted ${res.deletedCount} related (${field}) from ${dbName}.${colName}`);
        }
      }
    }
  }

  console.log(`done. totalDeleted=${deleted}`);
  await client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
