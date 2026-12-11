// js/services/alarmesService.js - Central de Alarmes Profissional v2026.FINAL
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

let monitorTimer = null;

export async function renderAlarmesView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (monitorTimer) clearInterval(monitorTimer);

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const nivelUser = (uLogado.nivel || '').toLowerCase();
    const isMaster = nivelUser === 'master';

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn text-slate-700">
            <!-- CONFIGURAÇÕES DE DISPARO (APENAS MASTER) -->
            <div id="configuracoesMaster" class="${isMaster ? '' : 'hidden'} bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 p-8">
                <div class="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-slate-100 gap-4">
                    <div>
                        <h3 class="text-xl font-bold text-slate-800 flex items-center">
                            <i class="fa-solid fa-tower-broadcast text-blue-600 mr-3 text-sm"></i> Central de Inteligência de Alertas
                        </h3>
                        <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Protocolos de Notificação e Cooldown</p>
                    </div>
                    
                    <div class="flex items-center space-x-4 bg-white px-6 py-3 rounded-2xl border border-slate-200 shadow-sm">
                        <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Monitoramento Global:</span>
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" id="toggleAlarmeGeral" class="sr-only peer">
                            <div class="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                        </label>
                        <span id="statusAlarmeTexto" class="text-[10px] font-bold uppercase">--</span>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-8">
                    <!-- COLUNA 1: CONTATOS -->
                    <div class="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                        <h4 class="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Lista de Distribuição</h4>
                        <div class="flex gap-2">
                            <input type="email" id="inputEmail" placeholder="E-mail de Alerta" class="flex-1 px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-blue-600/5">
                            <button id="btnaddContato" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl text-[10px] uppercase transition shadow-lg shadow-blue-500/10">Adicionar</button>
                        </div>
                        <div id="listaContatos" class="space-y-2 mt-4 max-h-[250px] overflow-y-auto pr-1"></div>
                    </div>

                    <!-- COLUNA 2: REGRAS DE REENVIO -->
                    <div class="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div>
                            <h4 class="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-6">Controle de Reenvio (Intervalo)</h4>
                            <div class="flex items-center gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                <div class="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm"><i class="fa-solid fa-clock-rotate-left text-lg"></i></div>
                                <div class="flex-1">
                                    <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Aguardar entre e-mails (Minutos)</label>
                                    <input type="number" id="limitCooldown" class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-4 focus:ring-blue-600/5 outline-none">
                                </div>
                            </div>
                            <p class="text-[9px] text-slate-400 mt-4 leading-relaxed">* Este intervalo evita o envio excessivo de notificações. O sistema só enviará um novo e-mail após este tempo de espera se o desvio persistir.</p>
                        </div>
                        <div class="flex justify-end mt-6">
                            <button id="btnSaveConfig" class="px-10 py-3.5 bg-slate-800 text-white font-bold rounded-xl text-[10px] uppercase tracking-widest hover:bg-black transition shadow-lg">Salvar Protocolo</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- STATUS POR EQUIPAMENTO -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                    <div>
                        <h3 class="text-lg font-bold text-slate-800">Sensores e Faixas Dinâmicas</h3>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-blue-600 text-white font-bold uppercase text-[8px] tracking-[0.2em] border-b border-blue-700">
                                <th class="p-6 pl-10">Equipamento / Unidade</th>
                                <th class="p-6">Perfil Atribuído</th>
                                <th class="p-6 text-center">Configuração de Range</th>
                                <th class="p-6 text-center">Estado do Sensor</th>
                                <th class="p-6 pr-10 text-right">Ação</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaAlarmesCorpo" class="text-slate-600 divide-y divide-slate-100 bg-white">
                            <tr><td colspan="5" class="p-20 text-center animate-pulse text-slate-300 italic">Sincronizando frotas...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    let config = { ativo: true, cooldown_minutos: 60, contatos: [] };
    let tags = [];

    async function loadAll() {
        try {
            const [dbConfig, dbTags] = await Promise.all([
                DataService.buscarConfigAlarmes(),
                DataService.buscarPainelCompleto()
            ]);

            if (dbConfig) config = { ...config, ...dbConfig };
            tags = dbTags;

            const toggle = document.getElementById('toggleAlarmeGeral');
            if (toggle) {
                toggle.checked = config.ativo;
                updateToggleText(config.ativo);
            }

            const coolEl = document.getElementById('limitCooldown');
            if (coolEl) coolEl.value = config.cooldown_minutos;

            renderContatos();
            renderTabela();
        } catch (error) { console.error(error); }
    }

    function updateToggleText(val) {
        const el = document.getElementById('statusAlarmeTexto');
        if (el) {
            el.innerText = val ? 'Monitoramento Ativo' : 'Sistema Pausado';
            el.className = `text-[10px] font-bold uppercase ${val ? 'text-emerald-500' : 'text-slate-400'}`;
        }
    }

    function renderContatos() {
        const list = document.getElementById('listaContatos');
        if (!list) return;

        if (!config.contatos || config.contatos.length === 0) {
            list.innerHTML = '<p class="text-[9px] text-slate-400 italic text-center p-4">Nenhum e-mail para notificação.</p>';
            return;
        }

        list.innerHTML = config.contatos.map((c, i) => `
            <div class="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span class="font-bold text-slate-700 text-[11px] truncate">${c.email}</span>
                <button class="btn-del-contato text-slate-300 hover:text-red-500 p-2 transition cursor-pointer" data-index="${i}"><i class="fa-solid fa-trash-can text-xs"></i></button>
            </div>
        `).join('');

        document.querySelectorAll('.btn-del-contato').forEach(btn => {
            btn.onclick = async () => {
                config.contatos.splice(btn.dataset.index, 1);
                await DataService.salvarConfigAlarmes(config);
                renderContatos();
            };
        });
    }

    function renderTabela() {
        const tbody = document.getElementById('tabelaAlarmesCorpo');
        if (!tbody) return;

        tbody.innerHTML = tags.map(t => {
            const isAlarmOn = t.alarm_enabled !== false;

            // RECUPERAÇÃO DE RANGE (DINÂMICO PELO VÍNCULO DO BANCO)
            const rangeMin = t.range_especifico ? Number(t.range_especifico.temp_min).toFixed(1) : '2.0';
            const rangeMax = t.range_especifico ? Number(t.range_especifico.temp_max).toFixed(1) : '8.0';

            return `
                <tr class="hover:bg-slate-50/50 transition">
                    <td class="p-5 pl-10">
                        <div class="flex flex-col">
                            <span class="font-bold text-slate-800 text-[13px] tracking-tight">${t.nome_exibicao}</span>
                            <span class="text-[9px] font-bold text-slate-400 uppercase">${t.unidade_nome}</span>
                        </div>
                    </td>
                    <td class="p-5">
                        <span class="text-slate-400 font-bold text-[9px] uppercase tracking-widest">${t.tipo || 'PADRÃO'}</span>
                    </td>
                    <td class="p-5 text-center">
                        <div class="inline-flex items-center gap-2 text-slate-700 font-bold text-[11px]">
                            <span>${rangeMin}°</span>
                            <span class="text-slate-300 font-normal text-[10px]">à</span>
                            <span>${rangeMax}°</span>
                        </div>
                    </td>
                    <td class="p-5 text-center">
                        ${isAlarmOn
                            ? `<span class="inline-flex items-center gap-1.5 text-blue-600/70 text-[10px] font-bold uppercase tracking-widest"><span class="w-1.5 h-1.5 bg-blue-600/60 rounded-full animate-pulse"></span> Vigiando</span>`
                            : `<span class="inline-flex items-center gap-1.5 text-slate-300 text-[10px] font-bold uppercase tracking-widest">Silenciado</span>`
                        }
                    </td>
                    <td class="p-5 pr-10">
                        <div class="flex justify-end">
                            <button class="btn-toggle-row w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-300 cursor-pointer hover:bg-slate-50"
                                    data-mac="${t.mac}" data-active="${isAlarmOn}" title="${isAlarmOn ? 'Silenciar Alarme' : 'Ativar Alarme'}">
                                <i class="fa-solid ${isAlarmOn ? 'fa-bell text-blue-600/80' : 'fa-bell-slash text-red-500/80'} text-lg"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        document.querySelectorAll('.btn-toggle-row').forEach(btn => {
            btn.onclick = async () => {
                const newStatus = btn.dataset.active === 'false';
                await DataService.setAlarmStatus(btn.dataset.mac, newStatus);
                loadAll();
            };
        });
    }

    const toggleGeral = document.getElementById('toggleAlarmeGeral');
    if (toggleGeral) {
        toggleGeral.onchange = async (e) => {
            config.ativo = e.target.checked;
            updateToggleText(config.ativo);
            await DataService.salvarConfigAlarmes(config);
        };
    }

    document.getElementById('btnaddContato').onclick = async () => {
        const input = document.getElementById('inputEmail');
        const email = input.value.trim();
        if (!email) return;
        if (!config.contatos) config.contatos = [];
        config.contatos.push({ email, whatsapp: '' });
        await DataService.salvarConfigAlarmes(config);
        input.value = '';
        renderContatos();
    };

    document.getElementById('btnSaveConfig').onclick = async () => {
        config.cooldown_minutos = parseInt(document.getElementById('limitCooldown').value) || 60;
        config.versao_sistema = '2.0.0'; // Força a atualização da versão para disparar o auto-refresh nos outros PCs
        await DataService.salvarConfigAlarmes(config);
        ToastComponent.show("Protocolo de reenvio e versão atualizados!", "success");
    };

    await loadAll();
}
