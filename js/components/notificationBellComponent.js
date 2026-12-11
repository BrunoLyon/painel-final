// js/components/notificationBellComponent.js - Sino Inteligente de Todos os Desvios Individuais Pendentes de Hoje v2026.EXPERT
import { DataService } from '../api.js';

export const NotificationBellComponent = {
    init() {
        const headerRight = document.querySelector('header .flex.items-center.space-x-4:last-child');
        if (!headerRight) return;

        if (document.getElementById('btnSinoNotificacoes')) return;

        const bellWrapper = document.createElement('div');
        bellWrapper.className = 'relative';
        bellWrapper.innerHTML = `
            <button id="btnSinoNotificacoes" class="relative text-slate-300 hover:text-white transition p-2 cursor-pointer focus:outline-none" title="Desvios de Temperatura Pendentes">
                <i class="fa-solid fa-bell text-lg"></i>
                <span id="badgeSinoCount" class="hidden absolute -top-1 -right-1 bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-md animate-pulse">0</span>
            </button>
        `;

        headerRight.insertBefore(bellWrapper, headerRight.firstChild);

        const panel = document.createElement('div');
        panel.id = 'painelDesviosLateral';
        panel.className = 'hidden fixed inset-y-0 right-0 w-96 bg-white shadow-2xl z-50 border-l border-slate-200 flex flex-col animate-slideLeft';
        panel.innerHTML = `
            <div class="bg-slate-800 text-white px-6 py-5 flex justify-between items-center border-b border-slate-700">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 bg-red-600 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                    </div>
                    <div>
                        <h3 class="font-bold text-xs uppercase tracking-wider text-slate-100">Desvios Pendentes</h3>
                    </div>
                </div>
                <button id="closeSinoPanel" class="text-slate-400 hover:text-white transition cursor-pointer p-1">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>
            <div id="listaDesviosSino" class="p-6 overflow-y-auto flex-1 space-y-3 bg-slate-50">
                <p class="text-xs text-slate-400 text-center italic py-10">Carregando desvios pendentes...</p>
            </div>
            <div class="p-4 bg-white border-t border-slate-100 text-center">
                <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Clique em "Auditar" para tratar o desvio</p>
            </div>
        `;
        document.body.appendChild(panel);

        document.getElementById('btnSinoNotificacoes').onclick = () => {
            this.abrirPainel();
        };

        document.getElementById('closeSinoPanel').onclick = () => {
            panel.classList.add('hidden');
        };

        this.atualizarContagem();
        setInterval(() => this.atualizarContagem(), 30000);
    },

    async _buscarTodosDesviosPendentesDoDia() {
        const [eqs, config] = await Promise.all([
            DataService.buscarPainelCompleto(),
            DataService.buscarConfigAlarmes()
        ]);

        if (!eqs || eqs.length === 0) return [];

        const agora = new Date();
        const hojeInicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 0, 0, 0).getTime();
        const hojeFim = agora.getTime();

        let todosPendentes = [];

        // Busca o histórico do dia para cada equipamento em paralelo, respeitando o RLS do Supabase
        const promessas = eqs.map(async (eq) => {
            const historicoHoje = await DataService.buscarHistoricoPeriodo(eq.mac, hojeInicio, hojeFim);
            if (!historicoHoje || historicoHoje.length === 0) return [];

            const rawMin = eq.range_especifico ? Number(eq.range_especifico.temp_min) : (config ? config.temp_min : 2.0);
            const rawMax = eq.range_especifico ? Number(eq.range_especifico.temp_max) : (config ? config.temp_max : 8.0);
            const min = Math.min(rawMin, rawMax);
            const max = Math.max(rawMin, rawMax);

            // Filtra TODAS as leituras de hoje que são desvios E AINDA NÃO FORAM CONFERIDAS (!h.conferido)
            const pendentesEq = historicoHoje.filter(h => {
                const t = Number(h.temp);
                const isDesvio = t < min || t > max;
                const naoConferido = !h.conferido;
                return isDesvio && naoConferido;
            });

            return pendentesEq.map(ponto => ({
                ...eq,
                pontoDesvio: ponto,
                minRef: min,
                maxRef: max
            }));
        });

        const resultados = await Promise.all(promessas);
        todosPendentes = resultados.flat();

        // Ordena do mais recente para o mais antigo
        return todosPendentes.sort((a, b) => Number(b.pontoDesvio.ts) - Number(a.pontoDesvio.ts));
    },

    async atualizarContagem() {
        try {
            const desvios = await this._buscarTodosDesviosPendentesDoDia();
            const badge = document.getElementById('badgeSinoCount');
            if (badge) {
                if (desvios.length > 0) {
                    badge.innerText = desvios.length;
                    badge.classList.remove('hidden');
                } else {
                    badge.classList.add('hidden');
                }
            }
        } catch (e) {
            console.error("Erro contagem sino:", e);
        }
    },

    async abrirPainel() {
        const panel = document.getElementById('painelDesviosLateral');
        if (!panel) return;
        panel.classList.remove('hidden');

        const lista = document.getElementById('listaDesviosSino');
        lista.innerHTML = `<p class="text-xs text-slate-400 text-center italic py-10">Buscando todos os desvios pendentes de hoje...</p>`;

        try {
            const desvios = await this._buscarTodosDesviosPendentesDoDia();

            if (desvios.length === 0) {
                lista.innerHTML = `
                    <div class="text-center py-16 space-y-3">
                        <div class="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-xl shadow-sm">
                            <i class="fa-solid fa-check"></i>
                        </div>
                        <p class="text-xs font-bold text-slate-700">Nenhum desvio pendente hoje!</p>
                        <p class="text-[10px] text-slate-400">Todos os desvios do dia já foram conferidos e tratados.</p>
                    </div>
                `;
                return;
            }

            lista.innerHTML = desvios.map(item => {
                const temp = Number(item.pontoDesvio.temp).toFixed(1);
                const dataHoraStr = item.pontoDesvio.ts ? new Date(Number(item.pontoDesvio.ts)).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '--/--/---- --:--';

                return `
                    <div class="item-desvio-sino bg-white p-4 rounded-2xl border border-red-100 hover:border-red-300 shadow-sm hover:shadow transition cursor-pointer space-y-2 group" data-mac="${item.mac}">
                        <div class="flex justify-between items-start">
                            <span class="text-[9px] font-black bg-red-50 text-red-600 px-2.5 py-1 rounded-lg uppercase tracking-wider">${item.unidade_nome || 'Unidade'}</span>
                            <span class="text-[9px] font-bold text-slate-400"><i class="fa-regular fa-clock mr-1"></i>${dataHoraStr}</span>
                        </div>
                        <div>
                            <h4 class="font-black text-slate-800 text-xs uppercase tracking-tight group-hover:text-blue-600 transition">${item.nome || 'Ativo'}</h4>
                            <p class="text-[10px] text-slate-500 font-semibold truncate">${item.setor_nome || 'Geral'} • ${item.local_instalacao || 'Local não informado'}</p>
                        </div>
                        <div class="flex justify-between items-center pt-2 border-t border-slate-100">
                            <div class="flex items-center gap-2">
                                <span class="text-xs font-black text-red-600">${temp}°C</span>
                                <span class="text-[9px] font-bold text-slate-400">(Ref: ${item.minRef}° a ${item.maxRef}°)</span>
                            </div>
                            <span class="text-[10px] font-bold text-blue-600 group-hover:underline flex items-center gap-1">
                                Auditar <i class="fa-solid fa-arrow-right text-[8px]"></i>
                            </span>
                        </div>
                    </div>
                `;
            }).join('');

            // Clique no card do desvio para ir direto aos relatórios
            lista.onclick = (e) => {
                const card = e.target.closest('.item-desvio-sino');
                if (!card) return;
                const mac = card.dataset.mac;
                if (!mac) return;

                panel.classList.add('hidden');

                window.location.hash = `#/relatorios/${mac}`;
                setTimeout(() => {
                    const select = document.getElementById('selectRelatorioMac');
                    if (select) {
                        select.value = mac;
                        select.dispatchEvent(new Event('change'));
                    }
                }, 400);
            };

        } catch (err) {
            console.error("Erro ao carregar desvios no sino:", err);
            lista.innerHTML = `<p class="text-xs text-red-500 text-center py-10 font-bold">Erro ao carregar desvios.</p>`;
        }
    }
};
