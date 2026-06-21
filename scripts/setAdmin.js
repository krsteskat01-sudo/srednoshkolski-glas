/**
 * setAdmin.js — sets the "admin" custom claim on a Firebase Auth user.
 * Run ONCE from terminal: node scripts/setAdmin.js
 * NEVER commit serviceAccountKey.json to git.
 */

import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const require = createRequire(import.meta.url)
const __dirname = dirname(fileURLToPath(import.meta.url))

const USER_UID = 'QIaK3dQJg1c1LXITj8goaANlN2M2'

const admin = require('firebase-admin')
const serviceAccount = require(join(__dirname, 'serviceAccountKey.json'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
})

async function setAdminClaim() {
  if (USER_UID === 'QIaK3dQJg1c1LXITj8goaANlN2M2' || !USER_UID) {
    console.error('ERROR: Paste your UID into USER_UID first.')
    process.exit(1)
  }
  await admin.auth().setCustomUserClaims(USER_UID, { role: 'admin' })
  console.log(`Done. User ${USER_UID} is now an admin.`)
  console.log('Sign out and sign back in to your app for the claim to take effect.')
}

setAdminClaim().catch(err => {
  console.error('Failed:', err.message)
  process.exit(1)
})
