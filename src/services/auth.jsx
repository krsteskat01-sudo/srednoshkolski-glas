// Овој фајл управува со тоа кој е најавен на платформата.
// Ги чува информациите за корисникот и профилот низ целата апликација.

import { createContext, useContext, useEffect, useState } from 'react'
import {
  onAuthStateChanged, signInWithPopup, signOut as fbSignOut,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db, googleProvider } from './firebase'

// Преведува Firebase auth грешки во читливи македонски пораки
function authErrorMessage(code) {
  switch (code) {
    case 'auth/email-already-in-use': return 'Оваа е-пошта веќе се користи. Најави се наместо тоа.'
    case 'auth/invalid-email':        return 'Невалидна е-пошта.'
    case 'auth/weak-password':        return 'Лозинката мора да има барем 6 карактери.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':   return 'Погрешна е-пошта или лозинка.'
    case 'auth/too-many-requests':    return 'Премногу обиди. Обиди се подоцна.'
    default:                          return 'Грешка при автентикација. Обиди се повторно.'
  }
}

// Правиме "контекст" - место каде ги чуваме инфото за корисникот
// за да можат сите компоненти да го достапат
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)       // Firebase корисник (email, uid...)
  const [profile, setProfile] = useState(null) // Наши податоци (псевдоним, училиште...)
  const [loading, setLoading] = useState(true) // Дали сè уште вчитуваме?

  // Го слушаме Firebase - кога некој се најавува или одјавува
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        try {
          // Проверуваме дали е администратор преку токен
          const tokenResult = await firebaseUser.getIdTokenResult()
          const role = tokenResult.claims?.role || 'user'

          // Го читаме профилот од Firestore базата
          const userRef = doc(db, 'users', firebaseUser.uid)
          const snap = await getDoc(userRef)

          if (snap.exists()) {
            // Профилот постои - го вчитуваме.
            // Ефективната улога е „посилната" од токенот (auth claim) и
            // Firestore полето, за да можат админите да доделуваат улоги
            // од панелот без Cloud Function.
            const data = snap.data()
            const rank = { user: 0, moderator: 1, admin: 2 }
            const fsRole = data.role || 'user'
            const effectiveRole = (rank[fsRole] ?? 0) >= (rank[role] ?? 0) ? fsRole : role
            setProfile({ id: firebaseUser.uid, ...data, role: effectiveRole })
          } else {
            // Прв пат се логира - правиме нов профил
            const newProfile = {
              pseudonym: '',
              email: firebaseUser.email,
              avatar: firebaseUser.photoURL,
              school: '',
              year: '',
              role: 'user',
              sanctions: [],
              onboardingComplete: false,
              createdAt: serverTimestamp(),
            }
            await setDoc(userRef, newProfile)
            setProfile({ id: firebaseUser.uid, ...newProfile, role, createdAt: new Date() })
          }

          // Ако е admin, го зачувуваме и во admins колекцијата
          if (role === 'admin') {
            await setDoc(doc(db, 'admins', firebaseUser.uid), {
              uid: firebaseUser.uid,
              role,
              updatedAt: serverTimestamp(),
            }, { merge: true })
          }
        } catch (err) {
          console.error('Грешка при вчитување профил:', err)
          setProfile(null)
        }
      } else {
        // Одјавен - ги чистиме податоците
        setProfile(null)
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // Најава преку Google
  async function signInWithGoogle() {
    try {
      const result = await signInWithPopup(auth, googleProvider)
      return result.user
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user') return null
      throw err
    }
  }

  // Регистрација преку е-пошта и лозинка
  async function signUpWithEmail(email, password) {
    try {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password)
      return result.user
    } catch (err) {
      throw new Error(authErrorMessage(err.code))
    }
  }

  // Најава преку е-пошта и лозинка
  async function signInWithEmail(email, password) {
    try {
      const result = await signInWithEmailAndPassword(auth, email.trim(), password)
      return result.user
    } catch (err) {
      throw new Error(authErrorMessage(err.code))
    }
  }

  // Одјава
  async function signOut() {
    await fbSignOut(auth)
    setProfile(null)
  }

  // Ажурирање на профилот (псевдоним, училиште итн.)
  // Користиме setDoc со merge за да работи и кога документот сè уште не постои
  // (нови сметки) — updateDoc паѓаше во тој случај.
  async function updateProfile(data) {
    if (!user) return
    await setDoc(doc(db, 'users', user.uid), data, { merge: true })
    setProfile(prev => ({ ...prev, ...data }))
  }

  // Проверуваме дали корисникот има активна санкција (бан)
  function isBannedType(type) {
    if (!profile?.sanctions) return false
    return profile.sanctions.some(s =>
      s.type === type && (!s.expiresAt || new Date(s.expiresAt) > new Date())
    )
  }

  const isBanned = isBannedType('ban')

  // Може да постира ако завршил онбординг и не е банован
  const doneOnboarding = !!profile && (profile.onboardingComplete === true || !!profile.pseudonym)
  const canPost = doneOnboarding && !isBanned && !isBannedType('temp_ban')

  const isAdmin = profile?.role === 'admin'
  const isStaff = profile?.role === 'admin' || profile?.role === 'moderator'

  // Треба онбординг ако е логиран но нема псевдоним
  const needsOnboarding = !!user && !!profile && !loading
    && profile.onboardingComplete === false
    && !profile.pseudonym

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      isAdmin, isStaff, isBanned, canPost,
      needsOnboarding,
      signInWithGoogle, signUpWithEmail, signInWithEmail,
      signOut, updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

// Оваа функција ни овозможува да ги земеме инфото за корисникот
// во која и да е компонента со: const { user, profile } = useAuth()
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth мора да се користи внатре во AuthProvider')
  return ctx
}
