// js/services/gatewaysService.js - Gestão de Infraestrutura KKM
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';
import { supabase } from '../supabase-config.js';

export async function renderGatewaysView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

    container.innerHTML = `
        <div class="space-y-6">
            <div class="flex justify-between items-center">
                <p class="text-slate-500 text-sm">Monitore a saúde dos receptores físicos instalados nos clientes.</p>
                <button id="btnRefreshGateways" class="bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all flex items-center gap-2">
                    <i class="fa-solid fa-sync"></i> Atualizar Status
                </button>
            </div>

            <div class="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
                <table class="w-full text-left text-sm">
                    <thead class="bg-slate-50 border-b border-slate-100">
                        <tr>
                            <th class="px-6 py-4 font-black text-slate-400 uppercase text-[10px]">Status</th>
                            <th class="px-6 py-4 font-black text-slate-400 uppercase text-[10px]">Gateway (Nome / MAC)</th>
                            <th class="px-6 py-4 font-black text-slate-400 uppercase text-[10px]">Unidade</th>
                            <th class="px-6 py-4 font-black text-slate-400 uppercase text-[10px]">Rede Local</th>
                            <th class="px-6 py-4 font-black text-slate-400 uppercase text-[10px]">Última Comunicação</th>
                            <th class="px-6 py-4 font-black text-slate-400 uppercase text-[10px] text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody id="tableGatewaysBody" class="divide-y divide-slate-50">
                        <!-- Linhas geradas via JS -->
                    </tbody>
                </table>
            </div>
        </div>
    `;

    carregarGateways();
    document.getElementById('btnRefreshGateways').onclick = () => carregarGateways();
}

async function carregarGateways() {
    const list = await DataService.buscarTodosGateways();
    const tbody = document.getElementById('tableGatewaysBody');
    if (!tbody) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-10 text-center text-slate-400 italic">Nenhum gateway detectado até o momento.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(g => {
        const isOnline = g.online;
        const lastSeen = g.last_alive ? new Date(g.last_alive).toLocaleString('pt-BR') : '--';

        return `
            <tr class="hover:bg-slate-50/50 transition-colors">
                <td class="px-6 py-4">
                    <div class="flex items-center gap-2">
                        <span class="w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}"></span>
                        <span class="font-bold text-[11px] uppercase ${isOnline ? 'text-emerald-700' : 'text-red-700'}">${isOnline ? 'Online' : 'Offline'}</span>
                    </div>
                </td>
                <td class="px-6 py-4">
                    <div class="flex flex-col">
                        <span class="font-black text-slate-800">${g.nome || 'Sem Nome'}</span>
                        <span class="text-[10px] text-slate-400 font-mono font-bold">${g.gmac}</span>
                    </div>
                </td>
                <td class="px-6 py-4 text-slate-600 font-bold">${g.unidades?.nome_unidade || '<span class="text-slate-300">Não Vinculado</span>'}</td>
                <td class="px-6 py-4">
                    <div class="flex flex-col text-[11px]">
                        <span class="text-slate-700 font-bold">IP: ${g.ip_local || '--'}</span>
                        <span class="text-slate-400 uppercase font-black">Porta: ${g.porta || '8091'}</span>
                    </div>
                </td>
                <td class="px-6 py-4">
                    <div class="flex flex-col text-[11px]">
                        <span class="text-slate-500 font-medium">FW: ${g.firmware || '--'}</span>
                        <span class="text-slate-400 font-bold">${lastSeen}</span>
                    </div>
                </td>
                <td class="px-6 py-4 text-right">
                    ${isMaster ? `
                    <div class="flex items-center justify-end gap-2">
                        <button class="btn-toggle-alarm-gw p-2.5 rounded-xl transition-all cursor-pointer border ${g.alarm_enabled !== false ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100' : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'}" data-gmac="${g.gmac}" data-active="${g.alarm_enabled !== false}" title="${g.alarm_enabled !== false ? 'Silenciar Alertas deste Gateway' : 'Ativar Alertas deste Gateway'}">
                            <i class="fa-solid ${g.alarm_enabled !== false ? 'fa-bell text-emerald-600' : 'fa-bell-slash text-slate-400'} text-xs"></i>
                        </button>
                        <button class="btn-edit-gw bg-slate-100 text-slate-600 p-2.5 rounded-xl hover:bg-emerald-600 hover:text-white transition-all cursor-pointer border border-slate-200/50" data-gmac="${g.gmac}" title="Editar Nome / Unidade">
                            <i class="fa-solid fa-pen-to-square text-xs"></i>
                        </button>
                    </div>
                    ` : '<i class="fa-solid fa-lock text-slate-200"></i>'}
                </td>
            </tr>
        `;
    }).join('');

    atrelarEventosGW(list);

    // LÓGICA REALTIME: Ouve mudanças na frota de Gateways
    const canalGateways = DataService.ouvirTudo((payload) => {
        if (window.location.hash !== '#/gateways') return;

        // Se houver qualquer mudança na tabela de gateways (alive, online, nome)
        if (payload.type === 'GATEWAY_CHANGE') {
            console.log("📡 Atualização de infraestrutura recebida!");
            carregarGateways(); // Recarrega a lista sem F5
        }
    });

    // LIMPEZA: Fecha o canal se sair da página para evitar vazamento de memória
    window.addEventListener('hashchange', () => {
        if (window.location.hash !== '#/gateways' && canalGateways) {
            supabase.removeChannel(canalGateways);
            console.log("🧹 Canal de Gateways encerrado.");
        }
    }, { once: true });
}

function atrelarEventosGW(gateways) {
    // BOTÃO SINO (LIGAR / DESLIGAR ALERTAS DO GATEWAY - EXCLUSIVO MASTER)
    document.querySelectorAll('.btn-toggle-alarm-gw').forEach(btn => {
        btn.onclick = async (e) => {
            e.stopPropagation();
            const gmac = btn.dataset.gmac;
            const newStatus = btn.dataset.active !== 'true';
            await DataService.setGatewayAlarmStatus(gmac, newStatus);
            carregarGateways();
            ToastComponent.show(
                newStatus ? "Alertas do Gateway ativados!" : "Alertas do Gateway silenciados!",
                newStatus ? "success" : "warning"
            );
        };
    });

    document.querySelectorAll('.btn-edit-gw').forEach(btn => {
        btn.onclick = async () => {
            const gmac = btn.dataset.gmac;
            const gw = gateways.find(g => g.gmac === gmac);
            const modal = document.getElementById('modalConfigGateway');
            const unidades = await DataService.buscarUnidades();

            document.getElementById('modalGmacDisplay').innerText = gmac;
            document.getElementById('gwNome').value = gw.nome || '';

            const select = document.getElementById('gwUnidade');
            select.innerHTML = '<option value="">Não Vincular</option>' +
                unidades.map(u => `<option value="${u.id}" ${u.id === gw.unidade_id ? 'selected' : ''}>${u.nome_unidade}</option>`).join('');

            modal.classList.remove('hidden');

            document.getElementById('btnFecharModalGateway').onclick = () => modal.classList.add('hidden');
            document.getElementById('btnCancelarGateway').onclick = () => modal.classList.add('hidden');

            document.getElementById('btnSalvarGateway').onclick = async () => {
                const dados = {
                    nome: document.getElementById('gwNome').value,
                    unidade_id: document.getElementById('gwUnidade').value || null
                };

                const { error } = await DataService.salvarGateway(gmac, dados);
                if (!error) {
                    modal.classList.add('hidden');
                    carregarGateways();
                    ToastComponent.show("Gateway atualizado!", "success");
                }
            };
        };
    });
}
