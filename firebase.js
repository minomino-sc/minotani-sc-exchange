
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBd6_NawGsYyI5yBjUoo10fLiRZ_Q0yYTU",
  authDomain: "minotani-sc-exchange.firebaseapp.com",
  projectId: "minotani-sc-exchange",
  storageBucket: "minotani-sc-exchange.firebasestorage.app",
  messagingSenderId: "739406079787",
  appId: "1:739406079787:web:8a3b5ea2221061e162476e"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const db = getFirestore(app);

export {
  app,
  auth,
  googleProvider,
  db,
  signInWithPopup,
  onAuthStateChanged,
  signOut
};
