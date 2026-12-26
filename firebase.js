
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Firebase接続設定
const firebaseConfig = {
  apiKey: "AIzaSyBd6_NawGsYyI5yBjUoo10fLiRZ_Q0yYTU",
  authDomain: "minotani-sc-exchange.firebaseapp.com",
  projectId: "minotani-sc-exchange",
  storageBucket: "minotani-sc-exchange.firebasestorage.app",
  messagingSenderId: "739406079787",
  appId: "1:739406079787:web:8a3b5ea2221061e162476e"
};

// Firebase初期化
const app = initializeApp(firebaseConfig);

// Google認証
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Firestoreデータベース
const db = getFirestore(app);

// 他のファイルから利用する機能
export {
  app,
  auth,
  googleProvider,
  db,
  signInWithRedirect,
  getRedirectResult,
  onAuthStateChanged,
  signOut
};
