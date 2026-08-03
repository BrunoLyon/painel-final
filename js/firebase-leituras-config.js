// js/firebase-leituras-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfigLeituras = {
    apiKey: "AIzaSyDvfKBU0Vqom8aIV-2mIzXCNuTMeLrXVVE",
    authDomain: "mall-monitoramento.firebaseapp.com",
    projectId: "mall-monitoramento",
    storageBucket: "mall-monitoramento.firebasestorage.app",
    messagingSenderId: "1048676235159",
    appId: "1:1048676235159:web:938400c009db55d9ba76d2",
    measurementId: "G-9XN921FD67"
};

// Inicializa o app com o nome "appLeituras" para trabalhar em paralelo com o banco principal
const appLeituras = initializeApp(firebaseConfigLeituras, "appLeituras");
export const dbLeituras = getFirestore(appLeituras);