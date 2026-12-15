const assert = require('assert');
const fs = require('fs');
const path = require('path');
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
const users = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'premium-users.json'), 'utf8'));
// Hash only: no plain codes anywhere in the public file.
assert(users.users.every(u => !u.code && u.codeHash), 'plain code found in premium-users.json');
const crypto=require('crypto');
let served={users:[{name:'example',codeHash:crypto.createHash('sha256').update('0123456789ABCDEF').digest('hex')}]};
global.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(served) });
const P = require('../js/core/premium.js');
(async () => {
  assert.strictEqual(P.isPremium(), false);
  let r = await P.unlockPremium('short');
  assert.strictEqual(r.ok, false);
  // Example entry is hash of this code; hash-only unlock works.
  r = await P.unlockPremium('0123456789ABCDEF');
  assert.strictEqual(r.ok, true); assert.strictEqual(P.isPremium(), true);
  P.lockPremium(); assert.strictEqual(P.isPremium(), false);
  // Entering the hash itself (first 16 chars) must not work.
  r = await P.unlockPremium(served.users[0].codeHash.slice(0, 16));
  assert.strictEqual(r.ok, false);
  // Plain-code entries are rejected even if someone adds one.
  served = { users: [{ name: 'plain', code: 'AAAAAAAAAAAAAAAA' }] };
  r = await P.unlockPremium('AAAAAAAAAAAAAAAA');
  assert.strictEqual(r.ok, false); assert.strictEqual(P.isPremium(), false);
  r = await P.unlockPremium('FFFFFFFFFFFFFFFF');
  assert.strictEqual(r.ok, false);
  console.log('premium: all passed');
})().catch(e => { console.error(e); process.exit(1); });
