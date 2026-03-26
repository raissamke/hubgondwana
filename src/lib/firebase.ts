import { getApp, getApps, initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDxxi48YZNtnURw4Zp6QFNpH6JLgef1a4A",
  authDomain: "gondwana-12e71.firebaseapp.com",
  projectId: "gondwana-12e71",
  storageBucket: "gondwana-12e71.firebasestorage.app",
  messagingSenderId: "261504927990",
  appId: "1:261504927990:web:fe9c710b3e79df216a44d7",
  measurementId: "G-9NWMWRKV0M",
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firebaseDb = getFirestore(firebaseApp);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: "select_account",
  login_hint: "marketing@gondwanabrasil.com.br",
});

googleProvider.addScope("https://www.googleapis.com/auth/calendar.readonly");

if (typeof window !== "undefined") {
  void isSupported()
    .then((supported) => {
      if (supported) {
        getAnalytics(firebaseApp);
      }
    })
    .catch(() => undefined);
}
