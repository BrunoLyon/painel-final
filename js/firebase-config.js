// js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCPU2yyIN672q6MtLijpJl5GkMoPQTBl2g",
  authDomain: "painelmonitoramentodasa.firebaseapp.com",
  projectId: "painelmonitoramentodasa",
  storageBucket: "painelmonitoramentodasa.firebasestorage.app",
  messagingSenderId: "370680803756",
  appId: "1:370680803756:web:01618900029adea8e3ca09",
  measurementId: "G-K2FGXCQDYM"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };