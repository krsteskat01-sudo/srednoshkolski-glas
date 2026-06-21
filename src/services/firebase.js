// Овој фајл го поврзува проектот со Firebase (базата и автентикацијата)

import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

// Конфигурација - овие вредности ги добиваш од Firebase конзолата
const firebaseConfig = {
  apiKey: 'AIzaSyDG9XEORcRQ4z6iXy9yMzftdsmImX5yx_Q',
  authDomain: 'srednoshkolski-glas.firebaseapp.com',
  projectId: 'srednoshkolski-glas',
  storageBucket: 'srednoshkolski-glas.firebasestorage.app',
  messagingSenderId: '860667131009',
  appId: '1:860667131009:web:a32789e61751d4303b0980',
}

// Го стартуваме Firebase
const app = initializeApp(firebaseConfig)

// Ги правиме достапни сервисите
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

// Провајдер за најава преку Google
const googleProvider = new GoogleAuthProvider()

// Секој пат да прашуваме кој акаунт сака да го користи
googleProvider.setCustomParameters({ prompt: 'select_account' })

export { auth, db, storage, googleProvider }
