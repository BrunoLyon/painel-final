import { LoginService } from './services/loginService.js';
import { initSidebarTree } from './services/sidebarTreeService.js';
import { DataService } from './api.js';
import { NotificationService } from './services/notificationService.js';
import { initAssistantWidget } from './services/assistantService.js';
import { renderUserProfileModal } from './components/userProfileModal.js';
import { NotificationBellComponent } from './components/notificationBellComponent.js';

const views = {
    unidades: { title: "Gestão de Unidades", icon: "fa-building", render: (c) => import('./services/unidadesService.js').then(m => m.renderUnidadesView(c)) },
    setores: { title: "Gerenciamento de Setores", icon: "fa-sitemap", render: (c) => import('./services/setoresService.js').then(m => m.renderSetoresView(c)) },
    ranges: { title: "Ranges de Alarmes", icon: "fa-gears", render: (c) => import('./services/rangesService.js').then(m => m.renderRangesView(c)) },
    equipamentos: { title: "Gestão de Equipamentos", icon: "fa-microchip", render: (c) => import('./services/equipamentosService.js').then(m => m.renderEquipamentosView(c)) },
    calibracoes: { title: "Gestão de Calibrações", icon: "fa-scale-balanced", render: (c) => import('./services/calibracoesService.js').then(m => m.renderCalibracoesView(c)) },
    usuarios: { title: "Controle de Acessos", icon: "fa-users", render: (c) => import('./services/usuarios.js').then(m => m.renderUsuariosView(c)) },
    relatorios: { title: "Central de Relatórios", icon: "fa-file-lines", render: (c) => import('./services/relatoriosService.js').then(m => m.renderRelatoriosView(c, window.location.hash.split('/')[2])) },
    alarmes: { title: "Painel de Alarmes e Regras", icon: "fa-bell", render: (c) => import('./services/alarmesService.js').then(m => m.renderAlarmesView(c)) },
    'equipamento-detalhe': { title: "Detalhes do Equipamento", icon: "fa-chart-line", render: (c) => import('./services/tagDetailService.js').then(m => m.renderTagDetailView(c, window.location.hash.split('/')[2])) },
    suporte: { title: "Central de Suporte", icon: "fa-headset", render: (c) => import('./services/suporteService.js').then(m => m.renderSuporteView(c)) },
    rota: { title: "Rastreamento de Rotas", icon: "fa-route", render: (c) => import('./services/rotaService.js').then(m => m.renderRotaView(c)) },
    gateways: { title: "Monitoramento de Infraestrutura", icon: "fa-server", render: (c) => import('./services/gatewaysService.js').then(m => m.renderGatewaysView(c)) },
    dashboard: { render: () => carregarPaginaDashboard() }
};

let currentHash = '';

async function router() {
    const hash = window.location.hash || '#/dashboard';
    if (hash === currentHash) return;
    currentHash = hash;

    const pathSegments = hash.replace(/^#\//, '').split('/').filter(Boolean);
    const viewName = pathSegments[0] || 'dashboard';
    const param = pathSegments[ pathSegments.length - 1 ];

    if (viewName === 'dashboard') await carregarPaginaDashboard();
    else await carregarView(viewName, param);
}

function configurarPaginaPrincipal(usuario) {
    const nivel = (usuario.nivel || '').toLowerCase();

    // Esconde menus baseados no nível
    if (nivel !== 'master') {
        // Coordenador e Consulta NÃO vêm Usuários, Unidades e Ranges
        document.querySelector('[data-view="usuarios"]')?.classList.add('hidden');
        document.querySelector('[data-view="unidades"]')?.classList.add('hidden');
        document.querySelector('[data-view="ranges"]')?.classList.add('hidden');
    }

    if (nivel === 'consulta') {
        // Consulta NÃO vê Setores (Mas agora VÊ Alarmes)
        document.querySelector('[data-view="setores"]')?.classList.add('hidden');
    }

    // Esconde login e mostra app
    document.getElementById('loginContainer')?.classList.add('hidden');
    document.getElementById('appContainer')?.classList.remove('hidden');

    // Mostra itens Master Only se for Master
    if (nivel === 'master') {
        document.querySelectorAll('.master-only').forEach(el => el.classList.remove('hidden'));
    }

    // Inicializa o Sino de Notificações de Desvios (Com filtro restrito às unidades do usuário)
    NotificationBellComponent.init();

    // Exibe Nome e Avatar (Proteção contra campos vazios)
    const userNameDisplay = document.getElementById('userNameDisplay');
    const userAvatar = document.getElementById('userAvatar');
    const emailUser = usuario.email || 'usuario@4mall.com.br';
    const nomeUser = usuario.nome || emailUser.split('@')[0];

    if (userNameDisplay) userNameDisplay.innerText = nomeUser;
    if (userAvatar) userAvatar.innerText = nomeUser.charAt(0).toUpperCase();

    // Eventos Básicos
    document.getElementById('btnVoltarDashboard')?.addEventListener('click', () => window.location.hash = '#/dashboard');
    document.getElementById('menuOpcoesBtn')?.addEventListener('click', (e) => { e.stopPropagation(); document.getElementById('menuOpcoesDropdown')?.classList.toggle('hidden'); });
    document.getElementById('btnMeuPerfil')?.addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('menuOpcoesDropdown')?.classList.add('hidden');
        renderUserProfileModal();
    });
    document.getElementById('btnSair')?.addEventListener('click', () => LoginService.deslogar());
    document.getElementById('toggleSidebar')?.addEventListener('click', () => {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        if (window.innerWidth < 768) {
            // Mobile drawer logic
            if (sidebar && overlay) {
                sidebar.classList.toggle('-translate-x-full');
                overlay.classList.toggle('hidden');
            }
        } else {
            // Desktop hide logic (if needed, or just let it be hidden completely)
            if (sidebar) sidebar.classList.toggle('hidden');
        }
    });

    document.getElementById('sidebarOverlay')?.addEventListener('click', () => {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        if (sidebar && overlay) {
            sidebar.classList.add('-translate-x-full');
            overlay.classList.add('hidden');
        }
    });

    document.getElementById('btnMenuOpcoesTopo')?.addEventListener('click', (e) => { e.stopPropagation(); document.getElementById('dropdownOpcoesTopo')?.classList.toggle('hidden'); });

    document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else if (document.exitFullscreen) document.exitFullscreen();
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#menuOpcoesBtn')) document.getElementById('menuOpcoesDropdown')?.classList.add('hidden');
        if (!e.target.closest('#btnMenuOpcoesTopo')) document.getElementById('dropdownOpcoesTopo')?.classList.add('hidden');
    });

    document.querySelectorAll('.menu-opcao-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const view = item.getAttribute('data-view');
            if (view) {
                e.preventDefault();
                window.location.hash = `#/${view}`;
                // Fecha a sidebar no mobile ao clicar em um link
                const sidebar = document.getElementById('sidebar');
                const overlay = document.getElementById('sidebarOverlay');
                if (window.innerWidth < 768 && sidebar && overlay) {
                    sidebar.classList.add('-translate-x-full');
                    overlay.classList.add('hidden');
                }
            }
        });
    });

    window.addEventListener('hashchange', router);
}

async function carregarPaginaDashboard() {
    const conteudoPrincipal = document.getElementById('conteudoPrincipal');
    if (!conteudoPrincipal) return;
    try {
        const moduloDashboard = await import('./services/dashboard.js');
        await moduloDashboard.renderDashboardView('conteudoPrincipal');
    } catch (e) { console.error(e); }
}

async function carregarView(viewName, param = null) {
    const conteudoPrincipal = document.getElementById('conteudoPrincipal');
    if (!conteudoPrincipal) return;
    const view = views[viewName];
    if (!view) return;

    conteudoPrincipal.innerHTML = `
        <div class="bg-slate-50 p-8 rounded-[2.5rem] shadow-sm border border-slate-200/50 min-h-screen animate-fadeIn">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 border-b border-slate-200/60 pb-4">
                <h3 class="text-xl font-black text-slate-800 flex items-center">
                    <i class="fa-solid ${view.icon} text-blue-600 mr-3"></i> ${view.title}
                </h3>
                <a href="#/dashboard" class="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs uppercase tracking-wider border border-slate-200 shadow-sm transition flex items-center gap-2 cursor-pointer no-underline">
                    <i class="fa-solid fa-arrow-left text-blue-600"></i> Voltar ao Dashboard
                </a>
            </div>
            <div id="viewContainer"></div>
        </div>
    `;

    try {
        await view.render('viewContainer');
    } catch (error) { console.error(error); }
}

// INICIALIZAÇÃO
document.addEventListener('DOMContentLoaded', async () => {
    // Verifica se já existe uma sessão ativa no Supabase
    const usuario = await LoginService.verificarSessao();

    if (usuario) {
        entrarNoSistema(usuario);
    } else {
        configurarFormLogin();
    }
});

function configurarFormLogin() {
    const loginForm = document.getElementById('loginForm');
    const loginErro = document.getElementById('loginErro');

    if (loginForm) {
        // Toggle Senha
        const btnToggle = document.getElementById('btnToggleSenha');
        if (btnToggle) {
            btnToggle.onclick = () => {
                const input = document.getElementById('loginSenha');
                const icone = document.getElementById('iconeOlho');
                if (input.type === 'password') {
                    input.type = 'text';
                    icone.classList.replace('fa-eye', 'fa-eye-slash');
                } else {
                    input.type = 'password';
                    icone.classList.replace('fa-eye-slash', 'fa-eye');
                }
            };
        }

        loginForm.onsubmit = async (e) => {
            e.preventDefault();
            const btn = document.getElementById('btnLogin');
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Autenticando...';
            btn.disabled = true;
            loginErro.classList.add('hidden');

            const email = document.getElementById('loginEmail').value;
            const senha = document.getElementById('loginSenha').value;

            try {
                const user = await LoginService.logar(email, senha);
                entrarNoSistema(user);
            } catch (err) {
                console.error("Erro no Login:", err);

                // Trata especificamente o erro de relógio dessincronizado
                if (err.message?.includes('issued at future') || err.code === 'PGRST303') {
                    loginErro.innerText = "Erro de Sincronia: O relógio do seu computador está adiantado. Por favor, ajuste para o horário automático e tente novamente.";
                } else {
                    loginErro.innerText = "E-mail ou senha incorretos.";
                }

                loginErro.classList.remove('hidden');
                btn.innerHTML = '<span>Entrar no Sistema</span><i class="fa-solid fa-arrow-right"></i>';
                btn.disabled = false;
            }
        };
    }
}

function entrarNoSistema(usuario) {
    // Se o login foi originado do Mobile, redireciona para a versão mobile.html
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('redirect') === 'mobile.html') {
        window.location.href = 'mobile.html';
        return;
    }

    document.getElementById('loginContainer')?.classList.add('hidden');
    document.getElementById('appContainer')?.classList.remove('hidden');

    configurarPaginaPrincipal(usuario);
    router();
    initSidebarTree();
    initAssistantWidget(usuario);

    // Monitor Global de Alertas e Sincronia de Versão
    DataService.ouvirTudo((payload) => {
        if (payload.type === 'DATA') {
            NotificationService.processarLeitura(payload.data);
        }

        // Se houver uma atualização de configuração global, verificamos a versão
        if (payload.type === 'CONFIG_ALARMES') {
            const novaVersao = payload.data.versao_sistema;
            if (novaVersao && novaVersao !== NotificationService.VERSION) {
                console.log("🔄 Nova versão detectada. Atualizando painel...");
                setTimeout(() => location.reload(), 2000);
            }
        }
    });
}
