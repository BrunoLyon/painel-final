import { db } from '../../firebase-config.js';
import { dbLeituras } from '../../firebase-leituras-config.js';
import { collection, getDocs, getDoc, doc, setDoc, query, orderBy, limit, collectionGroup, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Importação profissional do serviço de relatórios alinhada ao caminho do index.html
import * as relatoriosService from '../relatoriosService.js';

const unidadesRef = collection(db, "unidades");
const usuariosRef = collection(db, "usuarios");

const LIMITE_OFFLINE = 6 * 60 * 1000; 

let unsubscribeLeituras = null;
let timerRelogio = null;
let macSelecionadoConfig = null;
let logsCacheGlobal = [];
let termoBuscaGlobal = '';

function obterUsuarioLogado() {
    const data = localStorage.getItem('usuarioLogado');
    return data ? JSON.parse(data) : null;
}

function usuarioEstaAtivo(user) {
    if (!user) return false;
    const ativoVal = String(user.ativo || user.status || 'Sim').trim().toLowerCase();
    return !(ativoVal === 'não' || ativoVal === 'nao' || ativoVal === 'inativo' || ativoVal === 'false');
}

function verificarSessao() {
    const user = obterUsuarioLogado();
    const telaLogin = document.getElementById('telaLogin');
    const appContainer = document.getElementById('appContainer');

    if (user && usuarioEstaAtivo(user)) {
        if (telaLogin) telaLogin.classList.add('hidden');
        if (appContainer) appContainer.classList.remove('hidden');
        
        const userNameDisplay = document.getElementById('userNameDisplay');
        if (userNameDisplay) userNameDisplay.innerText = user.nome || 'Usuário';
        
        const userAvatar = document.getElementById('userAvatar');
        if (userAvatar) userAvatar.innerText = (user.nome || 'U').charAt(0).toUpperCase();

        carregarUnidadesSidebar();
        renderizarDashboard();
    } else {
        if (user) localStorage.removeItem('usuarioLogado');
        if (appContainer) appContainer.classList.add('hidden');
        if (telaLogin) telaLogin.classList.remove('hidden');
        if (unsubscribeLeituras) unsubscribeLeituras();
        if (timerRelogio) clearInterval(timerRelogio);
    }
}

verificarSessao();

const btnEntrar = document.getElementById('btnEntrar');
if (btnEntrar) {
    btnEntrar.addEventListener('click', async () => {
        const loginEmailEl = document.getElementById('loginEmail');
        const loginSenhaEl = document.getElementById('loginSenha');
        const errDiv = document.getElementById('erroLogin');
        
        if (!loginEmailEl || !loginSenhaEl || !errDiv) return;

        const userInput = loginEmailEl.value.trim();
        const senhaInput = loginSenhaEl.value.trim();
        errDiv.classList.add('hidden');

        if (!userInput || !senhaInput) {
            errDiv.innerText = "Preencha o e-mail e a senha!";
            errDiv.classList.remove('hidden');
            return;
        }

        try {
            const snapshot = await getDocs(usuariosRef);
            let usuarioEncontrado = null;

            snapshot.forEach(docSnap => {
                const data = docSnap.data();
                if ((data.email || '').trim().toLowerCase() === userInput.toLowerCase() || 
                    (data.nome || '').trim().toLowerCase() === userInput.toLowerCase() ||
                    (data.usuario || '').trim().toLowerCase() === userInput.toLowerCase()) {
                    usuarioEncontrado = data;
                    usuarioEncontrado.id = docSnap.id;
                }
            });

            if (!usuarioEncontrado || String(usuarioEncontrado.senha).trim() !== senhaInput) {
                errDiv.innerText = "Usuário ou senha incorretos!";
                errDiv.classList.remove('hidden');
                return;
            }

            if (!usuarioEstaAtivo(usuarioEncontrado)) {
                errDiv.innerText = "Conta inativa. Contate o administrador.";
                errDiv.classList.remove('hidden');
                return;
            }

            localStorage.setItem('usuarioLogado', JSON.stringify(usuarioEncontrado));
            verificarSessao();
        } catch (error) {
            console.error("Erro no login:", error);
            errDiv.innerText = "Erro ao conectar com o banco de dados principal.";
            errDiv.classList.remove('hidden');
        }
    });
}

const btnSair = document.getElementById('btnSair');
if (btnSair) {
    btnSair.addEventListener('click', () => {
        localStorage.removeItem('usuarioLogado');
        verificarSessao();
    });
}

const toggleSidebar = document.getElementById('toggleSidebar');
if (toggleSidebar) {
    toggleSidebar.addEventListener('click', () => {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) sidebar.classList.toggle('hidden');
    });
}

const menuBtn = document.getElementById('menuOpcoesBtn');
const dropdown = document.getElementById('menuOpcoesDropdown');
if (menuBtn && dropdown) {
    menuBtn.addEventListener('click', (e) => { 
        e.stopPropagation(); 
        dropdown.classList.toggle('hidden'); 
    });
    window.addEventListener('click', () => { 
        if (!dropdown.classList.contains('hidden')) dropdown.classList.add('hidden'); 
    });
}

const fullscreenBtn = document.getElementById('fullscreenBtn');
if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else if (document.exitFullscreen) document.exitFullscreen();
    });
}

async function carregarUnidadesSidebar() {
    const container = document.getElementById('treeViewContainer');
    if (!container) return;
    container.innerHTML = '<div class="p-2 text-xs text-blue-400">Carregando...</div>';
    try {
        const snapshot = await getDocs(unidadesRef);
        container.innerHTML = '';
        if (snapshot.empty) {
            container.innerHTML = '<div class="p-2 text-xs text-slate-500">Nenhuma unidade.</div>';
            return;
        }
        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            container.innerHTML += `
                <div class="flex items-center justify-between p-2 hover:bg-blue-50 rounded cursor-pointer font-medium text-slate-700 text-sm">
                    <span><i class="fa-solid fa-house mr-2 text-blue-600"></i> ${data.nomeUnidade || data.nome || 'Unidade'}</span>
                </div>
            `;
        });
    } catch (error) {
        console.error("Erro ao carregar unidades:", error);
    }
}

function calcularPorcentagemBateria(valorBruto) {
    const min = 1000;
    const max = 3132;
    let pct = ((valorBruto - min) / (max - min)) * 100;
    return Math.max(0, Math.min(100, Math.round(pct)));
}

function getBatteryColor(pct) {
    if (pct >= 80) return '#00b894';
    if (pct >= 30) return '#fdcb6e';
    return '#d63031';
}

function renderizarDashboard() {
    if (unsubscribeLeituras) unsubscribeLeituras();
    if (timerRelogio) clearInterval(timerRelogio);

    const conteudoPrincipal = document.getElementById('conteudoPrincipal');
    if (!conteudoPrincipal) return;

    conteudoPrincipal.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-blue-200 pb-4 mb-6">
            <div class="flex space-x-4 text-sm font-medium text-slate-600">
                <button class="text-blue-600 border-b-2 border-blue-600 pb-2 font-semibold">Monitoramento Ativo / Offline</button>
            </div>
            
            <div class="flex flex-wrap items-center gap-3">
                <div class="relative flex-1 md:w-72">
                    <span class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                        <i class="fa-solid fa-magnifying-glass"></i>
                    </span>
                    <input type="text" id="inputBuscaTags" value="${termoBuscaGlobal}" placeholder="Pesquisar MAC, nome, motorista, rota..." class="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-sm">
                </div>
                <div class="flex items-center gap-2 text-xs font-semibold">
                    <span id="badgeTotalGeral" class="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md border border-slate-200">Total: 0</span>
                    <span id="badgeTotalAtivos" class="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">Ativos: 0</span>
                    <span id="badgeTotalOffline" class="px-2.5 py-1 bg-orange-50 text-orange-700 rounded-md border border-orange-200">Offline: 0</span>
                </div>
            </div>
        </div>

        <div id="loadingTags" class="p-8 text-center text-blue-600 font-medium bg-white rounded-lg border border-blue-100 shadow-sm">
            <i class="fa-solid fa-spinner fa-spin mr-2"></i> Carregando última leitura e dados das tags...
        </div>
        <div id="secaoAtivosContainer" class="hidden mb-8">
            <h3 class="text-base font-bold text-[#2d3436] mb-4">Monitoramento Ativo</h3>
            <div id="gridAtivos" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px;"></div>
        </div>
        <div id="secaoOfflineContainer" class="hidden">
            <h3 class="text-base font-bold text-[#636e72] mb-4">Etiquetas Offline</h3>
            <div id="gridOffline" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px;"></div>
        </div>
    `;

    const inputBusca = document.getElementById('inputBuscaTags');
    if (inputBusca) {
        inputBusca.addEventListener('input', (e) => {
            termoBuscaGlobal = e.target.value;
            renderizarCardsNaTela(logsCacheGlobal, Date.now());
        });
    }

    const modalConfigTagEl = document.getElementById('modalConfigTag');
    if (modalConfigTagEl) {
        modalConfigTagEl.innerHTML = `
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden" style="font-family: 'Inter', sans-serif;">
                <div class="bg-slate-800 text-white px-6 py-4 flex justify-between items-center">
                    <h3 class="font-semibold text-sm">Configurações da Tag: <span id="modalConfigMac" class="text-blue-400 font-bold"></span></h3>
                    <button id="modalConfigFecharBtn" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="p-6 space-y-4 text-xs text-slate-700">
                    <p class="text-slate-500">Gerencie e atribua o motorista e a rota diretamente no documento desta tag no banco de dados.</p>
                    <div>
                        <label class="block font-semibold text-slate-700 uppercase mb-1 tracking-wide"><i class="fa-solid fa-user text-blue-600 mr-1"></i> Motorista</label>
                        <input type="text" id="cfgMotorista" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-normal">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 uppercase mb-1 tracking-wide"><i class="fa-solid fa-route text-purple-600 mr-1"></i> Rota</label>
                        <input type="text" id="cfgRota" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-normal">
                    </div>
                </div>
                <div class="bg-slate-50 px-6 py-3 flex justify-end space-x-2 border-t border-slate-100">
                    <button id="modalConfigCancelar" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg text-xs cursor-pointer">Cancelar</button>
                    <button id="modalConfigSalvar" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs cursor-pointer shadow-md">Salvar Alterações</button>
                </div>
            </div>
        `;
    }

    let nowTime = Date.now();

    timerRelogio = setInterval(() => {
        nowTime = Date.now();
        renderizarCardsNaTela(logsCacheGlobal, nowTime);
    }, 10 * 60 * 1000);

    const q = query(
        collectionGroup(dbLeituras, "historico"), 
        orderBy("ts", "desc"),
        limit(150)
    );
    
    unsubscribeLeituras = onSnapshot(q, async (snap) => {
        const unicos = new Map();
        snap.docs.forEach(docSnap => {
            const mac = docSnap.ref.parent.parent.id;
            if (!unicos.has(mac)) {
                unicos.set(mac, { id: docSnap.id, mac, ...docSnap.data() });
            }
        });
        
        let listaTemporaria = Array.from(unicos.values());

        listaTemporaria = await Promise.all(listaTemporaria.map(async (log) => {
            try {
                const docRef = doc(dbLeituras, "leituras", log.mac);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const dadosTag = docSnap.data();
                    return {
                        ...log,
                        motorista: dadosTag.motorista || log.motorista || 'Não',
                        rota: dadosTag.rota || log.rota || 'Não atribuído'
                    };
                }
            } catch (e) {
                console.error(`Erro ao buscar dados adicionais da tag ${log.mac}:`, e);
            }
            return {
                ...log,
                motorista: log.motorista || 'Não',
                rota: log.rota || 'Não atribuído'
            };
        }));

        logsCacheGlobal = listaTemporaria;
        const loadDiv = document.getElementById('loadingTags');
        if (loadDiv) loadDiv.classList.add('hidden');

        renderizarCardsNaTela(logsCacheGlobal, Date.now());
    }, (error) => {
        console.error("Erro no collectionGroup do banco paralelo:", error);
        const loadDiv = document.getElementById('loadingTags');
        if (loadDiv) {
            loadDiv.innerHTML = `<span class="text-red-600">Erro ao carregar tags do banco paralelo. Verifique os índices do Firestore.</span>`;
        }
    });
}

function renderizarCardsNaTela(logs, now) {
    const gridAtivos = document.getElementById('gridAtivos');
    const gridOffline = document.getElementById('gridOffline');
    const secaoAtivos = document.getElementById('secaoAtivosContainer');
    const secaoOffline = document.getElementById('secaoOfflineContainer');

    const badgeTotalGeral = document.getElementById('badgeTotalGeral');
    const badgeTotalAtivos = document.getElementById('badgeTotalAtivos');
    const badgeTotalOffline = document.getElementById('badgeTotalOffline');

    if (!gridAtivos || !gridOffline || !secaoAtivos || !secaoOffline) return;

    const totalGeralReal = logs.length;
    const totalAtivosReais = logs.filter(l => (now - (l.ts || 0)) < LIMITE_OFFLINE).length;
    const totalOfflineReais = totalGeralReal - totalAtivosReais;

    if (badgeTotalGeral) badgeTotalGeral.innerText = `Total: ${totalGeralReal}`;
    if (badgeTotalAtivos) badgeTotalAtivos.innerText = `Ativos: ${totalAtivosReais}`;
    if (badgeTotalOffline) badgeTotalOffline.innerText = `Offline: ${totalOfflineReais}`;

    let logsFiltrados = logs;
    const termo = (termoBuscaGlobal || '').trim().toLowerCase();
    if (termo) {
        logsFiltrados = logs.filter(l => {
            const mac = String(l.mac || '').toLowerCase();
            const nome = String(l.nome || l.nomeEquipamento || '').toLowerCase();
            const motorista = String(l.motorista || '').toLowerCase();
            const rota = String(l.rota || '').toLowerCase();
            return mac.includes(termo) || nome.includes(termo) || motorista.includes(termo) || rota.includes(termo);
        });
    }

    const ativos = logsFiltrados.filter(l => (now - (l.ts || 0)) < LIMITE_OFFLINE);
    const offline = logsFiltrados.filter(l => (now - (l.ts || 0)) >= LIMITE_OFFLINE);

    gridAtivos.innerHTML = '';
    if (ativos.length > 0) {
        secaoAtivos.classList.remove('hidden');
        ativos.forEach(log => {
            gridAtivos.appendChild(criarCardHtml(log, true));
        });
    } else {
        secaoAtivos.classList.add('hidden');
    }

    gridOffline.innerHTML = '';
    if (offline.length > 0) {
        secaoOffline.classList.remove('hidden');
        offline.forEach(log => {
            gridOffline.appendChild(criarCardHtml(log, false));
        });
    } else {
        secaoOffline.classList.add('hidden');
    }

    atrelarEventosBotoesCards();
    inicializarLogicaModais();
}

function criarCardHtml(log, isRecent) {
    const pct = calcularPorcentagemBateria(log.batt || 0);
    const color = getBatteryColor(pct);
    
    let dataHoraFormatada = '--/--/---- --:--:--';
    if (log.ts) {
        const dataObj = new Date(log.ts);
        const dia = String(dataObj.getDate()).padStart(2, '0');
        const mes = String(dataObj.getMonth() + 1).padStart(2, '0');
        const ano = dataObj.getFullYear();
        const horas = String(dataObj.getHours()).padStart(2, '0');
        const minutos = String(dataObj.getMinutes()).padStart(2, '0');
        const segundos = String(dataObj.getSeconds()).padStart(2, '0');
        dataHoraFormatada = `${dia}/${mes}/${ano} ${horas}:${minutos}:${segundos}`;
    }

    const nomeEquipamento = log.nome || log.nomeEquipamento || `Equipamento ${log.mac}`;
    const temperatura = log.temp !== undefined ? `${Number(log.temp).toFixed(1).replace('.', ',')} °` : '-- °';
    const umidade = log.hum !== undefined ? `${Number(log.hum).toFixed(1).replace('.', ',')}%` : '-- %';
    const rssi = log.rssi !== undefined ? `${log.rssi} dBm` : '-- dBm';

    let lat = undefined;
    let lng = undefined;

    if (log.location) {
        if (typeof log.location === 'object') {
            lat = log.location.lat !== undefined ? log.location.lat : log.location.latitude;
            lng = log.location.lng !== undefined ? log.location.lng : (log.location.lon !== undefined ? log.location.lon : log.location.longitude);
        }
    }
    
    if (lat === undefined) lat = log.lat !== undefined ? log.lat : log.latitude;
    if (lng === undefined) lng = log.lng !== undefined ? log.lng : (log.lon !== undefined ? log.lon : log.longitude);

    const temCoordenadas = lat !== undefined && lng !== undefined && lat !== null && lng !== null;
    const textoLocal = log.localizacao || log.unidade || log.local || (temCoordenadas ? 'Localização atual' : 'Local não definido');

    let localizacaoHtml = '';
    if (temCoordenadas) {
        const urlGoogleMaps = `https://www.google.com/maps?q=${lat},${lng}`;
        localizacaoHtml = `
            <a href="${urlGoogleMaps}" target="_blank" style="color: #3b82f6; text-decoration: none; display: inline-flex; align-items: center;" title="Abrir no Google Maps" onclick="event.stopPropagation();">
                <i class="fa-solid fa-location-dot mr-1"></i>${textoLocal}
            </a>
        `;
    } else {
        localizacaoHtml = `
            <span style="color: #64748b; display: inline-flex; align-items: center;">
                <i class="fa-solid fa-location-dot mr-1"></i>${textoLocal}
            </span>
        `;
    }

    const motorista = log.motorista || 'Não';
    const rota = log.rota || 'Não atribuído';

    const card = document.createElement('div');
    card.className = "card-equipamento-item";
    card.style.cssText = `background-color: #ffffff; padding: 20px; border-radius: 16px; border: 2px solid ${isRecent ? '#00b894' : '#f44f09'}; box-shadow: 0 8px 12px rgba(0,0,0,0.08); width: 100%; box-sizing: border-box; font-family: 'Inter', sans-serif;`;
    card.setAttribute('data-mac', log.mac);

    card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
            <div>
                <div style="font-size: 13px; font-weight: 700; color: #1e293b; letter-spacing: -0.2px;">MAC: ${log.mac}</div>
                <div style="font-size: 12px; font-weight: 500; color: #64748b; margin-top: 2px;">${nomeEquipamento}</div>
                <div style="font-size: 11px; font-weight: 400; margin-top: 3px;">${localizacaoHtml}</div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                <button class="btn-detalhes-card" data-mac="${log.mac}" style="border: none; background: none; cursor: pointer; color: #64748b;" title="Detalhes / Gráfico">
                    <i class="fa-solid fa-desktop" style="font-size: 14px;"></i>
                </button>
                <button class="btn-imprimir-card" data-mac="${log.mac}" style="border: none; background: none; cursor: pointer; color: #2563eb;" title="Gerar Relatório">
                    <i class="fa-solid fa-print" style="font-size: 14px;"></i>
                </button>
                <button class="btn-config-card" data-mac="${log.mac}" data-motorista="${motorista === 'Não' ? '' : motorista}" data-rota="${rota === 'Não atribuído' ? '' : rota}" style="border: none; background: none; cursor: pointer; color: #64748b;" title="Configurações da Tag">
                    <i class="fa-solid fa-gear" style="font-size: 14px;"></i>
                </button>
                <button class="btn-silenciar-card" data-mac="${log.mac}" style="border: none; background: none; cursor: pointer; color: #64748b;" title="Silenciar Alertas">
                    <i class="fa-solid fa-bell" style="font-size: 14px;"></i>
                </button>
                <div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${isRecent ? '#00b894' : '#f44f09'};"></div>
            </div>
        </div>

        <div style="margin-bottom: 12px; font-size: 13px; color: #1e293b;">
            <div style="display: flex; align-items: center; margin-bottom: 4px;">
                <i class="fa-solid fa-user mr-2 text-blue-600" style="font-size: 13px;"></i>
                <span><b style="font-weight: 600;">Motorista:</b> <span style="font-weight: 400;">${motorista}</span></span>
            </div>
            <div style="display: flex; align-items: center;">
                <i class="fa-solid fa-route mr-2 text-purple-600" style="font-size: 13px;"></i>
                <span><b style="font-weight: 600;">Rota:</b> <span style="font-weight: 400;">${rota}</span></span>
            </div>
        </div>

        <div style="display: flex; align-items: center; font-size: 12px; color: #475569; margin-bottom: 12px;">
            <i class="fa-solid fa-clock mr-2 text-slate-500" style="font-size: 13px;"></i><span>Última atualização: <b style="font-weight: 600;">${dataHoraFormatada}</b></span>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background-color: #f8fafc; padding: 12px; border-radius: 10px; margin-bottom: 12px; text-align: center;">
            <div>
                <div style="font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Temp</div>
                <div style="display: flex; align-items: center; justify-content: center; gap: 6px;">
                    <i class="fa-solid fa-temperature-three-quarters text-emerald-600" style="font-size: 16px;"></i>
                    <span style="font-size: 18px; font-weight: 700; color: #0f172a;">${temperatura}</span>
                </div>
            </div>
            <div>
                <div style="font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Umidade</div>
                <div style="display: flex; align-items: center; justify-content: center; gap: 6px;">
                    <i class="fa-solid fa-droplet text-blue-500" style="font-size: 16px;"></i>
                    <span style="font-size: 18px; font-weight: 700; color: #0f172a;">${umidade}</span>
                </div>
            </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #475569; border-top: 1px solid #f1f5f9; padding-top: 8px;">
            <div><i class="fa-solid fa-battery-half mr-1" style="color: ${color};"></i> Bateria: <b style="font-weight: 600;">${pct}%</b> (${log.batt || 0}mV)</div>
            <div>RSSI: <b style="font-weight: 600;">${rssi}</b></div>
        </div>
    `;
    return card;
}

function atrelarEventosBotoesCards() {
    document.querySelectorAll('.btn-config-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const mac = e.currentTarget.getAttribute('data-mac');
            const motoristaAtual = e.currentTarget.getAttribute('data-motorista') || '';
            const rotaAtual = e.currentTarget.getAttribute('data-rota') || '';
            
            macSelecionadoConfig = mac;
            const elMac = document.getElementById('modalConfigMac');
            if (elMac) elMac.innerText = mac;

            const inpMotorista = document.getElementById('cfgMotorista');
            const inpRota = document.getElementById('cfgRota');
            if (inpMotorista) inpMotorista.value = motoristaAtual;
            if (inpRota) inpRota.value = rotaAtual;

            const modalCfg = document.getElementById('modalConfigTag');
            if (modalCfg) modalCfg.classList.remove('hidden');
        });
    });

    document.querySelectorAll('.btn-silenciar-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const mac = e.currentTarget.getAttribute('data-mac');
            const elMac = document.getElementById('modalSilenciarMac');
            if (elMac) elMac.innerText = mac;
            
            const inpMotivo = document.getElementById('inpMotivoSilencio');
            if (inpMotivo) inpMotivo.value = '';
            const chkCiente = document.getElementById('chkCienteSilencio');
            if (chkCiente) chkCiente.checked = false;
            
            const btnSalvar = document.getElementById('modalSilenciarSilvar') || document.getElementById('modalSilenciarSalvar');
            if (btnSalvar) {
                btnSalvar.disabled = true;
                btnSalvar.classList.add('bg-blue-300', 'cursor-not-allowed');
                btnSalvar.classList.remove('bg-blue-600', 'hover:bg-blue-700', 'cursor-pointer');
            }

            const modalSil = document.getElementById('modalSilenciar');
            if (modalSil) modalSil.classList.remove('hidden');
        });
    });

    document.querySelectorAll('.btn-imprimir-card').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const mac = e.currentTarget.getAttribute('data-mac');
            
            if (!mac) {
                console.error("MAC não encontrado no botão de impressão.");
                return;
            }

            try {
                if (relatoriosService && typeof relatoriosService.renderRelatoriosView === 'function') {
                    await relatoriosService.renderRelatoriosView('conteudoPrincipal');
                    const selectEq = document.getElementById('relatorioEquipamento');
                    if (selectEq) {
                        selectEq.value = mac;
                        selectEq.dispatchEvent(new Event('change'));
                    }
                } else {
                    console.error("Função de relatório não encontrada no módulo relatoriosService.");
                    alert("Módulo de relatórios carregado, mas função alvo não localizada.");
                }
            } catch (err) {
                console.error("Erro ao invocar relatório para o MAC:", mac, err);
            }
        });
    });

    document.querySelectorAll('.btn-detalhes-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const mac = e.currentTarget.getAttribute('data-mac');
            console.log('Detalhes solicitados para o MAC:', mac);
        });
    });
}

function inicializarLogicaModais() {
    const chkCiente = document.getElementById('chkCienteSilencio');
    const btnSalvarSilencio = document.getElementById('modalSilenciarSilvar') || document.getElementById('modalSilenciarSalvar');

    if (chkCiente && btnSalvarSilencio && !chkCiente.dataset.listenerAtivo) {
        chkCiente.dataset.listenerAtivo = "true";
        chkCiente.onchange = (e) => {
            if (e.target.checked) {
                btnSalvarSilencio.disabled = false;
                btnSalvarSilencio.classList.remove('bg-blue-300', 'cursor-not-allowed');
                btnSalvarSilencio.classList.add('bg-blue-600', 'hover:bg-blue-700', 'cursor-pointer');
            } else {
                btnSalvarSilencio.disabled = true;
                btnSalvarSilencio.classList.add('bg-blue-300', 'cursor-not-allowed');
                btnSalvarSilencio.classList.remove('bg-blue-600', 'hover:bg-blue-700', 'cursor-pointer');
            }
        };
    }

    if (btnSalvarSilencio && !btnSalvarSilencio.dataset.listenerAtivo) {
        btnSalvarSilencio.dataset.listenerAtivo = "true";
        btnSalvarSilencio.onclick = () => {
            fecharModalSilenciar();
            alert('Alerta silenciado com sucesso!');
        };
    }

    const btnConfigSalvar = document.getElementById('modalConfigSalvar');
    if (btnConfigSalvar && !btnConfigSalvar.dataset.nestedListener) {
        btnConfigSalvar.dataset.nestedListener = "true";
        btnConfigSalvar.onclick = async () => {
            const mac = macSelecionadoConfig || document.getElementById('modalConfigMac')?.innerText;
            const motoristaInput = document.getElementById('cfgMotorista')?.value.trim() || 'Não';
            const rotaInput = document.getElementById('cfgRota')?.value.trim() || 'Não atribuído';

            if (!mac) {
                alert('Erro: MAC da tag não identificado.');
                return;
            }

            try {
                const tagDocRef = doc(dbLeituras, "leituras", mac);
                await setDoc(tagDocRef, {
                    motorista: motoristaInput,
                    rota: rotaInput
                }, { merge: true });

                fecharModalConfig();
                alert('Motorista e Rota atualizados com sucesso no banco de dados!');
                
                renderizarDashboard();
            } catch (error) {
                console.error("Erro ao salvar motorista/rota no Firestore:", error);
                alert('Erro ao salvar as configurações no banco de dados.');
            }
        };
    }
}

function fecharModalConfig() {
    const modal = document.getElementById('modalConfigTag');
    if (modal) modal.classList.add('hidden');
}

function fecharModalSilenciar() {
    const modal = document.getElementById('modalSilenciar');
    if (modal) modal.classList.add('hidden');
}

document.addEventListener('click', (e) => {
    if (e.target && (e.target.id === 'modalConfigFecharBtn' || e.target.closest('#modalConfigFecharBtn'))) {
        fecharModalConfig();
    }
    if (e.target && (e.target.id === 'modalConfigCancelar' || e.target.closest('#modalConfigCancelar'))) {
        fecharModalConfig();
    }
    if (e.target && (e.target.id === 'modalSilenciarFechar' || e.target.closest('#modalSilenciarFechar'))) {
        fecharModalSilenciar();
    }
    if (e.target && (e.target.id === 'modalSilenciarCancelar' || e.target.closest('#modalSilenciarCancelar'))) {
        fecharModalSilenciar();
    }
});