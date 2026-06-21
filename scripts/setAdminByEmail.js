/**
 * setAdminByEmail.js — sets the role custom claim + Firestore profile role
 * for a user identified by EMAIL. Run once:
 *   node scripts/setAdminByEmail.js krsteskat01@gmail.com admin
 * Role defaults to "admin" if omitted.
 */

import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const require = createRequire(import.meta.url)
const __dirname = dirname(fileURLToPath(import.meta.url))

const EMAIL = process.argv[2] || 'krsteskat01@gmail.com'
const ROLE  = process.argv[3] || 'admin'   // 'admin' | 'moderator'

const admin = require('firebase-admin')
const serviceAccount = require(join(__dirname, 'serviceAccountKey.json'))

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })

async function run() {
  if (!['admin', 'moderator'].includes(ROLE)) {
    console.error(`Invalid role "${ROLE}". Use admin or moderator.`)
    process.exit(1)
  }

  const user = await admin.auth().getUserByEmail(EMAIL)
  console.log(`Found user: ${user.uid} (${user.email})`)

  // 1) Custom auth claim (used by security rules + client token)
  await admin.auth().setCustomUserClaims(user.uid, { role: ROLE })

  // 2) Mirror role into the Firestore profile (client reads profile.role)
  const db = admin.firestore()
  await db.collection('users').doc(user.uid).set({ role: ROLE }, { merge: true })

  // 3) Record in admins collection (matches app convention)
  if (ROLE === 'admin') {
    await db.collection('admins').doc(user.uid).set({
      uid: user.uid, role: ROLE, updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true })
  }

  console.log(`Done. ${EMAIL} is now "${ROLE}".`)
  console.log('They must sign out and back in for the auth claim to refresh.')
}

run().catch(err => { console.error('Failed:', err.message); process.exit(1) })
