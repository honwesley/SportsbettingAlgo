const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
  get length() { return Object.keys(store).length; },
  key: i => Object.keys(store)[i] || null
};
const users = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'premium-users.json'), 'utf8'));
assert(users.users.every(u => !u.code && u.codeHash && u.tier), 'plain code / missing tier in premium-users.json');
assert.deepStrictEqual(users.users.map(u => u.tier), ['bronze','silver','gold','platinum','mod']);
// Codes = first16 hex uppercase of SHA-256(phrase); verify stored hashes match.
const phrases = { bronze:'Milk Mile', silver:'Waterboarding', gold:'Armpit Waxing', platinum:'Period Cramp Sim', mod:'Wesley Hon' };
const codeFor = t => crypto.createHash('sha256').update(phrases[t]).digest('hex').slice(0,16).toUpperCase();
for (const u of users.users) {
  assert.strictEqual(u.codeHash, crypto.createHash('sha256').update(codeFor(u.tier)).digest('hex'), u.tier + ' hash');
}
let served = users;
global.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(served) });
const P = require('../js/core/premium.js');
(async () => {
  // Everyone starts at bronze.
  assert.strictEqual(P.premiumTier(), 'bronze');
  assert.strictEqual(P.isPremium(), false);
  assert.strictEqual(P.isPremium('bronze'), true);
  let r = await P.unlockPremium('short');
  assert.strictEqual(r.ok, false);
  // Tier upgrades in order; lower code never downgrades.
  r = await P.unlockPremium(codeFor('silver'));
  assert.strictEqual(r.ok, true); assert.strictEqual(r.tier, 'silver'); assert.strictEqual(P.premiumTier(), 'silver');
  assert.strictEqual(P.isPremium(), true); assert.strictEqual(P.isPremium('gold'), false);
  r = await P.unlockPremium(codeFor('bronze'));
  assert.strictEqual(r.tier, 'silver'); assert.strictEqual(P.premiumTier(), 'silver');
  r = await P.unlockPremium(codeFor('platinum'));
  assert.strictEqual(r.tier, 'platinum'); assert.strictEqual(P.isPremium('gold'), true);
  // Reset returns to bronze default.
  P.lockPremium(); assert.strictEqual(P.premiumTier(), 'bronze'); assert.strictEqual(P.isPremium(), false);
  // Entering a hash itself must not work; plain entries rejected.
  r = await P.unlockPremium(users.users[4].codeHash.slice(0, 16));
  assert.strictEqual(r.ok, false);
  served = { users: [{ name: 'plain', tier: 'mod', code: 'AAAAAAAAAAAAAAAA' }] };
  r = await P.unlockPremium('AAAAAAAAAAAAAAAA');
  assert.strictEqual(r.ok, false); assert.strictEqual(P.premiumTier(), 'bronze');
  // Auto-unlock from bet file: Wesley's mod hash.
  served = users;
  const mod = users.users.find(u => u.tier === 'mod');
  r = await P.autoUnlockFromBets({ premiumCodeHash: mod.codeHash, premiumName: 'Wesley Hon' });
  assert.strictEqual(r.ok, true); assert.strictEqual(r.tier, 'mod');
  assert.strictEqual(P.premiumTier(), 'mod'); assert.strictEqual(P.premiumUser(), 'Wesley Hon');
  P.lockPremium(); assert.strictEqual(P.premiumTier(), 'bronze');
  // Cached profile hash auto-unlocks to mod.
  store['sa-profile'] = JSON.stringify({ name: 'Wesley Hon', premiumCodeHash: mod.codeHash, premiumName: 'Wesley Hon' });
  r = await P.autoUnlockFromCache();
  assert.strictEqual(r.ok, true); assert.strictEqual(P.premiumTier(), 'mod');
  // Mod-only tier preview: effective tier changes, real tier stays mod.
  assert.strictEqual(P.realTier(), 'mod');
  assert.strictEqual(P.setPreviewTier('bronze'), 'bronze');
  assert.strictEqual(P.premiumTier(), 'bronze'); assert.strictEqual(P.realTier(), 'mod');
  assert.strictEqual(P.isPremium('gold'), false); assert.strictEqual(P.previewTier(), 'bronze');
  assert.strictEqual(P.setPreviewTier('platinum'), 'platinum'); assert.strictEqual(P.isPremium('gold'), true);
  assert.strictEqual(P.exitPreview(), 'mod'); assert.strictEqual(P.previewTier(), null);
  P.lockPremium(); delete store['sa-profile'];
  // Non-mod cannot preview.
  assert.strictEqual(P.setPreviewTier('gold'), 'bronze'); assert.strictEqual(P.previewTier(), null);
  // Profile JSON loaded with no/unrecognized hash: at least Silver.
  r = await P.autoUnlockFromBets({ owner: { name: 'New User' }, bets: [] });
  assert.strictEqual(r.ok, true); assert.strictEqual(r.tier, 'silver'); assert.strictEqual(P.premiumTier(), 'silver');
  P.lockPremium(); assert.strictEqual(P.premiumTier(), 'bronze');
  r = await P.autoUnlockFromBets({ premiumCodeHash: 'f'.repeat(64), owner: { name: 'New User' } });
  assert.strictEqual(r.ok, true); assert.strictEqual(P.premiumTier(), 'silver');
  // Cached profile (previously uploaded) also grants Silver on load.
  P.lockPremium(); store['sa-profile'] = JSON.stringify({ name: 'Cached User', id: 'x1' });
  r = await P.autoUnlockFromCache();
  assert.strictEqual(r.ok, true); assert.strictEqual(P.premiumTier(), 'silver');
  delete store['sa-profile']; P.lockPremium();
  // Bronze -> Silver locked popup: passkey/account prompt, no tier code.
  const premiumSrc = fs.readFileSync(path.join(__dirname, '..', 'js/core/premium.js'), 'utf8');
  assert(premiumSrc.includes("minTier === 'silver' && cur === 'bronze'"), 'silver-from-bronze branch');
  assert(premiumSrc.includes('Upload passkey JSON') && premiumSrc.includes('Create account'), 'silver popup buttons');
  assert(premiumSrc.includes('Enter the code the mod gave you'), 'higher tiers keep code input');
  assert.strictEqual(typeof P.showLockedPopup, 'function'); assert.strictEqual(typeof P.showTierPanel, 'function'); assert.strictEqual(typeof P.togglePanel, 'function'); assert.strictEqual(typeof P.gate, 'function'); assert.strictEqual(typeof P.applyGates, 'function');
  assert.strictEqual(P.gate(null,'platinum'), false);
  // Parlays are Platinum, not Gold.
  assert(premiumSrc.includes('Parlays are Platinum everywhere'), 'parlays platinum');
  assert(!premiumSrc.includes('\\uD83D\\uDD12'), 'no lock icon anywhere');
  assert(premiumSrc.includes('.sa-lock-ic{display:none!important}'), 'legacy lock icon hidden');
  assert(!premiumSrc.includes("dataset.tier = 'gold'; el.dataset.tierLabel = 'Parlays'"), 'no gold parlay gate');
  const labSrc = fs.readFileSync(path.join(__dirname, '..', 'lab.html'), 'utf8');
  assert(labSrc.includes('id="plCard" data-tier="platinum"'), 'parlay card platinum');
  assert(!labSrc.includes('data-tier="gold" data-tier-label="Parlays"'), 'no gold parlay in lab');
  // F1 season archive Silver; gate colors per tier (silver gray, not gold).
  assert(premiumSrc.includes("tagF1") && premiumSrc.includes("'F1 season results & calendar'"), 'f1 silver gate');
  assert(premiumSrc.includes("silver: '#c0c0c0'") && premiumSrc.includes('.sa-gate-silver{--sa-gate-color:#c0c0c0!important'), 'silver gate gray');
  assert(premiumSrc.includes("bronze: '#cd7f32'") && premiumSrc.includes("gold: '#ffd60a'") && premiumSrc.includes("platinum: '#7fd4ff'") && premiumSrc.includes("mod: '#ff2e63'"), 'tier gate colors');
  console.log('premium: all passed');
})().catch(e => { console.error(e); process.exit(1); });
