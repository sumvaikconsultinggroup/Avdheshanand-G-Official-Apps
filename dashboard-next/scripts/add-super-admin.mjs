/**
 * Add a super admin to the admin app and dashboard, or set a new password for an existing account.
 * The password is typed here, never shown, and saved only as a bcrypt hash.
 * Usage: node scripts/add-super-admin.mjs <email> [name]
 *        node scripts/add-super-admin.mjs <email> --new-password
 */
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';
import { ROLE_TEMPLATES } from '../src/lib/permissions.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reset = process.argv.includes('--new-password');
const args = process.argv.slice(2).filter((arg) => arg !== '--new-password');
const email = (args[0] || '').trim().toLowerCase();
const name = (args[1] || email.split('@')[0]).trim();

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop('Usage: node scripts/add-super-admin.mjs <email> [name]');
if (!process.stdin.isTTY) stop('Run this in a terminal, so the password can be typed.');

function loadUri() {
  const env = fs.readFileSync(path.join(root, '.env.local'), 'utf8');
  // Same order as src/utils/mongodbConnect.ts.
  for (const key of ['MONGO_URI', 'MONGODB_URI']) {
    const value = env.match(new RegExp(`^${key}=(.+)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2');
    if (value) return value;
  }
  return stop('No database address found in .env.local.');
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    rl._writeToOutput = () => {};
  });
}

const client = new MongoClient(loadUri());
try {
  await client.connect();
  const admins = client.db('test').collection('AdminAccess');
  const found = await admins.find({ $or: [{ username: email }, { email }] }, { projection: { username: 1, role: 1 } }).toArray();
  if (!reset && found.length) throw new Error(`${email} already has an account. Nothing was changed.`);
  if (reset && found.length !== 1) throw new Error(`Expected one account for ${email}, found ${found.length}. Nothing was changed.`);

  console.log(reset ? `New password for ${found[0].username} (${found[0].role})` : `New super admin: ${email}`);
  const password = await askHidden('Choose a password (at least 6 characters, it stays hidden): ');
  if (password.length < 6) throw new Error('That password is too short. Nothing was changed.');
  if ((await askHidden('Type it once more: ')) !== password) throw new Error('The two did not match. Nothing was changed.');

  const now = new Date();
  const hash = await bcrypt.hash(password, 12);
  if (reset) {
    const { matchedCount } = await admins.updateOne({ _id: found[0]._id }, { $set: { password: hash, updatedAt: now } });
    if (matchedCount !== 1) throw new Error('The account was not found when saving. Nothing was changed.');
  } else {
    await admins.insertOne({
      name,
      username: email,
      email,
      password: hash,
      role: 'superadmin',
      permissions: ROLE_TEMPLATES.superadmin,
      allowedService: [],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }
  console.log(`Done. Sign in with username ${reset ? found[0].username : email} and the password you chose.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
