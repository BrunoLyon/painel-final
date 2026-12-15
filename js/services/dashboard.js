// js/services/dashboard.js - Dashboard Realtime Master v2026.FINAL
import { DataService } from '../api.js';
import { CardComponent } from '../components/cardComponent.js';
import { supabase } from '../supabase-config.js';
import { ToastComponent } from '../components/toastComponent.js';

let canalDashboard = null;
let tagsLocal = [];
let unidadesLocal = [];
let unidadeFiltro = 'todos';
let heartbeat = null;

export async function renderDashboardView(containerId) {
    // LIMPEZA MASTER: Fecha todos os canais antigos para não acumular 'bolinhas verdes' no console
    if (canalDashboard) {
        try {
            await supabase.removeChannel(canalDashboard);
            console.log("🧹 Rádio anterior desconectada para evitar conflitos.");
        } catch (e) {}
        canalDashboard = null;
    }
    if (heartbeat) clearInterval(heartbeat);

    const container = document.getElementById(containerId) || document.getElementById('conteudoPrincipal');
    if (!container) return;

    container.innerHTML = `<div class="p-20 text-center animate-pulse text-slate-400 font-bold uppercase text-xs tracking-widest">Iniciando Monitoramento...</div>`;

    try {
        const [eqs, unidades] = await Promise.all([
            DataService.buscarPainelCompleto(),
            DataService.buscarUnidades()
        ]);
        tagsLocal = eqs;
        unidadesLocal = unidades;

        canalDashboard = DataService.ouvirTudo((payload) => {
            if (window.location.hash !== '#/dashboard' && window.location.hash !== '') return;

            console.log("📡 Sinal Realtime Recebido no Dashboard:", payload.type);

            if (payload.type === 'DATA' && payload.data) {
                const macRecebido = String(payload.data.mac).toUpperCase();
                const idx = tagsLocal.findIndex(t => String(t.mac).toUpperCase() === macRecebido);

                if (idx !== -1) {
                    // Sincronia Instantânea de Memória
                    let tsNovo = Number(payload.data.ts || Date.now());
                    if (tsNovo > 0 && tsNovo < 10000000000) tsNovo *= 1000;

                    tagsLocal[idx] = {
                        ...tagsLocal[idx],
                        temp: payload.data.temp,
                        hum: payload.data.hum,
                        ts: tsNovo,
                        batt: payload.data.batt,
                        lat: payload.data.lat,
                        lng: payload.data.lng
                    };

                    console.log(`✅ Card ${macRecebido} atualizado em tempo real.`);
                    redesenhar();
                } else {
                    // TAG NOVA: Busca completa para garantir Unidade/Setor no cache
                    DataService._unidades = null; // Limpa cache para forçar recarga
                    DataService.buscarPainelCompleto().then(res => {
                        tagsLocal = res;
                        redesenhar();
                    });
                }
            } else if (payload.type === 'CONFIG' || payload.type === 'CONFIG_ALARMES' || payload.type === 'GATEWAY_CHANGE') {
                // Força recarregamento total em caso de mudança de cadastro
                DataService._unidades = null;
                DataService.buscarPainelCompleto().then(res => { tagsLocal = res; redesenhar(); });
            }
        });

        redesenhar();
        // Heartbeat a cada 15 segundos para atualizar os tempos "há X min"
        heartbeat = setInterval(redesenhar, 15000);
    } catch (e) { console.error("Erro Dashboard:", e); }
}

function redesenhar() {
    if (window.location.hash !== '#/dashboard' && window.location.hash !== '') return;
    const container = document.getElementById('conteudoPrincipal');
    if (!container) return;

    // FILTRAGEM POR UNIDADE SELECIONADA
    const tagsFiltradas = unidadeFiltro === 'todos'
        ? tagsLocal
        : tagsLocal.filter(t => t.unidade_id === unidadeFiltro);

    const agora = Date.now();
    // LIMITE 16 MINUTOS (Ajustado para permitir Tags da VM de 15 min ficarem Online)
    const ativos = tagsFiltradas.filter(t => t.ts > 0 && (agora - t.ts) <= 16 * 60 * 1000).sort((a,b) => b.ts - a.ts);
    const offline = tagsFiltradas.filter(t => !ativos.includes(t)).sort((a,b) => b.ts - a.ts);

    // Opções do Select
    const optionsUnidades = unidadesLocal.map(u =>
        `<option value="${u.id}" ${unidadeFiltro === u.id ? 'selected' : ''}>${u.nome_unidade}</option>`
    ).join('');

    container.innerHTML = `
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-12 border-b border-slate-200 pb-8 animate-fadeIn">
            <div class="flex items-center gap-4">
                <div class="relative flex h-4 w-4 shrink-0">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 shadow-lg shadow-emerald-200"></span>
                </div>
                <div>
                    <h3 class="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-3">Monitoramento</h3>
                    <p class="text-[11px] text-slate-500 font-bold uppercase tracking-widest">Painel 4mall Solutions</p>
                </div>
            </div>

            <div class="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4 w-full lg:w-auto">
                <!-- SELETOR DE UNIDADES -->
                <select id="selectFiltroDash" class="w-full sm:w-auto px-5 py-3 rounded-[1.5rem] border border-slate-200 bg-white text-slate-800 text-xs font-bold uppercase shadow-sm outline-none cursor-pointer hover:border-slate-300 transition-all sm:min-w-[240px]">
                    <option value="todos" ${unidadeFiltro === 'todos' ? 'selected' : ''}>Exibir Todas as Unidades</option>
                    ${optionsUnidades}
                </select>

                <div class="flex gap-4">
                    <div class="bg-white px-5 py-3 rounded-[1.5rem] border border-slate-100 shadow-sm flex items-center gap-4 flex-1 sm:flex-none justify-center">
                        <div class="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold text-lg">${ativos.length}</div>
                        <p class="text-[9px] font-bold text-slate-400 uppercase">Online</p>
                    </div>
                    <div class="bg-white px-5 py-3 rounded-[1.5rem] border border-slate-100 shadow-sm flex items-center gap-4 text-red-600 flex-1 sm:flex-none justify-center">
                        <div class="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center font-bold text-lg">${offline.length}</div>
                        <p class="text-[9px] font-bold text-slate-400 uppercase">Offline</p>
                    </div>
                </div>
            </div>
        </div>

        <div class="space-y-12">
            <div id="gridAtivos" class="grid gap-5 xl:gap-6 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))]"></div>
            ${offline.length > 0 ? `
            <div class="border-t border-dashed border-slate-300 pt-10">
                <h4 class="text-[10px] font-bold text-slate-400 uppercase mb-6 tracking-[0.3em] flex items-center gap-4">Equipamentos Fora de Operação <span class="h-px bg-slate-200 flex-1"></span></h4>
                <div id="gridOffline" class="grid gap-5 xl:gap-6 [grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr))] opacity-70 grayscale-[0.3]"></div>
            </div>` : ''}
        </div>
    `;

    const gOn = document.getElementById('gridAtivos');
    const gOff = document.getElementById('gridOffline');

    ativos.forEach(t => {
        const d = document.createElement('div');
        d.innerHTML = CardComponent.render(t, agora);
        if (gOn) gOn.appendChild(d.firstElementChild);
    });

    if (gOff) {
        offline.forEach(t => {
            const d = document.createElement('div');
            d.innerHTML = CardComponent.render(t, agora);
            gOff.appendChild(d.firstElementChild);
        });
    }

    atrelarEventos();
}

function atrelarEventos() {
    // EVENTO DE TROCA DO FILTRO DE UNIDADE
    const selectFiltro = document.getElementById('selectFiltroDash');
    if (selectFiltro) {
        selectFiltro.onchange = (e) => {
            unidadeFiltro = e.target.value;
            redesenhar();
        };
    }

    document.querySelectorAll('.btn-detalhes-card').forEach(b => b.onclick = () => window.location.hash = `#/equipamento-detalhe/${b.dataset.mac}`);
    document.querySelectorAll('.btn-imprimir-card').forEach(b => b.onclick = () => window.location.hash = `#/relatorios/${b.dataset.mac}`);
    document.querySelectorAll('.btn-rota-card').forEach(b => b.onclick = () => window.location.hash = `#/rota/${b.dataset.mac}`);

    document.querySelectorAll('.btn-toggle-alarm').forEach(b => {
        b.onclick = async (e) => {
            e.stopPropagation();
            const newStatus = b.dataset.active !== 'true';
            await DataService.setAlarmStatus(b.dataset.mac, newStatus);
            const idx = tagsLocal.findIndex(t => t.mac === b.dataset.mac);
            if (idx !== -1) tagsLocal[idx].alarm_enabled = newStatus;
            redesenhar();
        };
    });

    document.querySelectorAll('.btn-config-card').forEach(b => {
        b.onclick = (e) => {
            e.stopPropagation();
            const mac = b.dataset.mac;
            const tag = tagsLocal.find(t => t.mac === mac);
            const modal = document.getElementById('modalConfigTag');
            document.getElementById('modalConfigMac').innerText = mac;
            document.getElementById('cfgMotorista').value = tag?.motorista || '';
            document.getElementById('cfgRota').value = tag?.rota || '';
            modal.classList.remove('hidden');

            document.getElementById('modalConfigFecharBtn').onclick = () => modal.classList.add('hidden');
            document.getElementById('modalConfigCancelar').onclick = () => modal.classList.add('hidden');

            document.getElementById('modalConfigSalvar').onclick = async () => {
                const motorista = document.getElementById('cfgMotorista').value;
                const rota = document.getElementById('cfgRota').value;
                const { error } = await DataService.salvarConfig(mac, { motorista, rota });
                if (!error) {
                    const idx = tagsLocal.findIndex(t => t.mac === mac);
                    if (idx !== -1) { tagsLocal[idx].motorista = motorista; tagsLocal[idx].rota = rota; }
                    modal.classList.add('hidden');
                    redesenhar();
                    ToastComponent.show("Logística atualizada!", "success");
                }
            };
        };
    });
}
