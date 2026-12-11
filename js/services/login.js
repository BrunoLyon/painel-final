import { db } from '../firebase-config.js';
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { ToastComponent } from '../components/toastComponent.js';

const usuariosRef = collection(db, "usuarios");

function obterUsuarioLogado() {
    const data = localStorage.getItem('usuarioLogado');
    return data ? JSON.parse(data) : null;
}

function usuarioEstaAtivo(user) {
    if (!user) return false;
    const ativoVal = String(user.ativo || user.status || 'Sim').trim().toLowerCase();
    return !(ativoVal === 'não' || ativoVal === 'nao' || ativoVal === 'inativo' || ativoVal === 'false');
}

export function iniciarSistema(callbackSucesso) {
    const user = obterUsuarioLogado();
    const telaLogin = document.getElementById('telaLogin');
    const appContainer = document.getElementById('appContainer');

    if (user && usuarioEstaAtivo(user)) {
        if (telaLogin) telaLogin.classList.add('hidden');
        if (appContainer) appContainer.classList.remove('hidden');
        
        const nameDisplay = document.getElementById('userNameDisplay');
        const avatarDisplay = document.getElementById('userAvatar');
        if (nameDisplay) nameDisplay.innerText = user.nome || 'Usuário';
        if (avatarDisplay) avatarDisplay.innerText = (user.nome || 'U').charAt(0).toUpperCase();

        if (typeof callbackSucesso === 'function') callbackSucesso(user);
    } else {
        if (user) localStorage.removeItem('usuarioLogado');
        if (!window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
    }
}

export function configurarEventosLogin(aoLogarComSucesso) {
    const btnEntrar = document.getElementById('btnEntrar');
    const btnToggleSenha = document.getElementById('btnToggleSenha');
    const loginSenha = document.getElementById('loginSenha');
    const iconeOlho = document.getElementById('iconeOlho');

    if (btnToggleSenha && loginSenha && iconeOlho) {
        btnToggleSenha.addEventListener('click', () => {
            if (loginSenha.type === 'password') {
                loginSenha.type = 'text';
                iconeOlho.classList.remove('fa-eye');
                iconeOlho.classList.add('fa-eye-slash');
            } else {
                loginSenha.type = 'password';
                iconeOlho.classList.remove('fa-eye-slash');
                iconeOlho.classList.add('fa-eye');
            }
        });
    }

    if (!btnEntrar) return;

    btnEntrar.addEventListener('click', async () => {
        const userInput = document.getElementById('loginEmail').value.trim();
        const senhaInput = loginSenha.value.trim();
        const errDiv = document.getElementById('erroLogin');
        if (errDiv) errDiv.classList.add('hidden');

        if (!userInput || !senhaInput) {
            if (errDiv) {
                errDiv.innerText = "Preencha o e-mail/usuário e a senha!";
                errDiv.classList.remove('hidden');
            }
            return;
        }

        try {
            const snapshot = await getDocs(usuariosRef);
            let usuarioEncontrado = null;

            snapshot.forEach(docSnap => {
                const data = docSnap.data();
                const emailFirestore = (data.email || '').trim().toLowerCase();
                const nomeFirestore = (data.nome || '').trim().toLowerCase();

                if (emailFirestore === userInput.toLowerCase() || nomeFirestore === userInput.toLowerCase()) {
                    usuarioEncontrado = data;
                    usuarioEncontrado.id = docSnap.id;
                }
            });

            if (!usuarioEncontrado || String(usuarioEncontrado.senha || '').trim() !== senhaInput) {
                if (errDiv) {
                    errDiv.innerText = "Usuário ou senha incorretos!";
                    errDiv.classList.remove('hidden');
                }
                return;
            }

            if (!usuarioEstaAtivo(usuarioEncontrado)) {
                if (errDiv) {
                    errDiv.innerText = "Conta inativa. Contate o administrador.";
                    errDiv.classList.remove('hidden');
                }
                return;
            }

            localStorage.setItem('usuarioLogado', JSON.stringify(usuarioEncontrado));
            ToastComponent.show(`Bem-vindo, ${usuarioEncontrado.nome}!`, 'success');
            iniciarSistema(aoLogarComSucesso);
        } catch (error) {
            console.error("Erro no login:", error);
            if (errDiv) {
                errDiv.innerText = "Erro ao conectar com o banco de dados.";
                errDiv.classList.remove('hidden');
            }
        }
    });

    const btnSair = document.getElementById('btnSair');
    if (btnSair) {
        btnSair.addEventListener('click', () => {
            localStorage.removeItem('usuarioLogado');
            window.location.reload();
        });
    }
}