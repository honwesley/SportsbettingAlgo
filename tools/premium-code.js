#!/usr/bin/env node
// Generate a premium passcode (hash only storage).
// Usage: node tools/premium-code.js "Name"
// Prints the 16-char code ONCE (give it to the user, it is not stored)
// plus a JSON entry with codeHash to paste into premium-users.json users[].
'use strict';
const crypto = require('crypto');
const name = process.argv.slice(2).join(' ').trim();
if (!name) {
  console.error('Usage: node tools/premium-code.js "Name"');
  process.exit(1);
}
// Unambiguous alphabet (no 0/O, 1/I/L) for codes people type by hand.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
let code = '';
while (code.length < 16) {
  const bytes = crypto.randomBytes(32);
  for (const b of bytes) {
    if (b >= 248) continue; // rejection sampling, avoid modulo bias
    code += ALPHABET[b % ALPHABET.length];
    if (code.length === 16) break;
  }
}
const codeHash = crypto.createHash('sha256').update(code, 'utf8').digest('hex');
console.log('Premium code for ' + name + ' (shown once, not stored anywhere):');
console.log(code);
console.log('');
console.log('Paste this entry into premium-users.json "users" array:');
console.log(JSON.stringify({ name, codeHash }));
