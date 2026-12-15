// js/services/setoresService.js - Gestão de Setores Agrupados por Unidade v2026.MASTER.UI
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';
import { supabase } from '../supabase-config.js';

let canalSetores = null;
let setoresCache = [];
let unidadesCache = [];

const LISTA_SETORES_PREDEFINIDOS = [
    "Pré-Analítico",
    "Pós Analítico",
    "Urinálise",
    "Hematologia",
    "Bioquímica",
    "Imunologia",
    "Microbiologia",
    "Biologia Molecular",
    "Parasitologia",
    "Banco de Sangue / Hemoterapia",
    "Anatomia Patológica / Citologia",
    "Controle de Qualidade",
    "Recepção / Coleta",
    "Expurgo",
    "Farmácia / Almoxarifado",
    "Química Analítica - 4º Andar",
    "Geneone - 3º Andar",
    "Transporte",
    "Ambiente",
    "Outros / Geral"
];

export async function renderSetoresView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (canalSetores) { supabase.removeChannel(canalSetores); canalSetores = null; }

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 gap-4">
                <div>
                    <h3 class="text-xl font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-sitemap text-blue-600 mr-3 text-sm"></i> Gestão de Setores por Unidade
                    </h3>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Visualização agrupada e organizada</p>
                </div>
                <button id="btnNovoSetor" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-[10px] uppercase tracking-widest transition flex items-center shadow-lg shadow-blue-500/20 cursor-pointer">
                    <i class="fa-solid fa-plus mr-2"></i> Cadastrar Setores
                </button>
            </div>

            <!-- FILTRO E LISTAGEM AGRUPADA -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                    <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-4">Unidades e Setores Ativos</span>
                    <div class="relative">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                        <input type="text" id="filtroSetores" placeholder="Pesquisar setor ou unidade..." class="pl-8 pr-4 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-600/5 outline-none w-full sm:w-72 font-semibold text-slate-600 transition-all">
                    </div>
                </div>
                <div id="tabelaSetoresCorpo">
                    <div class="p-12 text-center text-slate-300 animate-pulse font-bold text-xs">Consultando setores...</div>
                </div>
            </div>
        </div>

        <!-- MODAL -->
        <div id="modalSetor" class="hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700">
                    <h3 id="modalSetorTitulo" class="font-bold text-sm uppercase tracking-widest text-blue-400">Cadastrar Setores</h3>
                    <button id="modalSetorFechar" class="text-slate-400 hover:text-white transition cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                </div>
                <form id="formSetor" class="p-8 space-y-4">
                    <input type="hidden" id="setorId">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">Vincular Unidade</label>
                        <select id="selectUnidadeSetor" required class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none cursor-pointer"></select>
                    </div>
                    <div>
                        <div class="flex justify-between items-center mb-1.5 ml-1 mr-1">
                            <label class="block text-[10px] font-bold text-slate-500 uppercase">Selecione os Setores (Marque um ou mais)</label>
                        </div>
                        <div class="mb-2">
                            <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-blue-600 hover:text-blue-700 transition p-2 bg-blue-50/50 rounded-xl border border-blue-100 shadow-xs">
                                <input type="checkbox" id="checkSelecionarTodos" class="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer">
                                <span><i class="fa-solid fa-check-double mr-1.5"></i>Selecionar Todos</span>
                            </label>
                        </div>
                        <div id="containerSetoresCheck" class="grid grid-cols-2 gap-2 bg-slate-50 p-4 rounded-2xl border border-slate-200 max-h-48 overflow-y-auto">
                            <!-- Gerado dinamicamente -->
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1 ml-1">Ou Cadastrar Setor Personalizado (Opcional)</label>
                        <input type="text" id="inputCustomSetor" placeholder="Ex: Sala de Esterilização B..." class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-blue-600/5 transition-all">
                    </div>
                    <div class="flex justify-end gap-3 pt-4 border-t border-slate-50">
                        <button type="button" id="modalSetorCancelar" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px]">Sair</button>
                        <button type="submit" class="px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl uppercase text-[10px] shadow-lg shadow-blue-200 hover:bg-blue-700 transition">Gravar Setores</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const carregar = async () => {
        try {
            const [setores, unidades] = await Promise.all([
                DataService.buscarSetores(),
                DataService.buscarUnidades()
            ]);
            setoresCache = setores || [];
            unidadesCache = unidades || [];
            renderTabela();
        } catch (e) { console.error("Erro carga setores:", e); }
    };

    function renderTabela() {
        const containerCorpo = document.getElementById('tabelaSetoresCorpo');
        if (!containerCorpo) return;

        const busca = document.getElementById('filtroSetores')?.value.toLowerCase() || '';

        // Agrupa por unidade
        const unidadesComSetores = unidadesCache.map(u => {
            const setoresDaUni = setoresCache.filter(s =>
                s.unidade_id === u.id &&
                (s.nome_setor.toLowerCase().includes(busca) || u.nome_unidade.toLowerCase().includes(busca))
            );
            return {
                ...u,
                setores: setoresDaUni
            };
        }).filter(u => u.setores.length > 0 || (!busca && setoresCache.filter(s => s.unidade_id === u.id).length > 0));

        if (unidadesComSetores.length === 0) {
            containerCorpo.innerHTML = `<div class="p-12 text-center text-slate-400 italic font-medium">Nenhum setor ou unidade localizado.</div>`;
            return;
        }

        containerCorpo.innerHTML = `
            <div class="p-8 space-y-6 bg-slate-50/50">
                ${unidadesComSetores.map(u => `
                    <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 hover:shadow-md transition-all">
                        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-3">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-black shadow-xs border border-blue-100">
                                    <i class="fa-solid fa-building text-sm"></i>
                                </div>
                                <div>
                                    <h4 class="font-black text-slate-800 text-sm uppercase tracking-tight">${u.nome_unidade}</h4>
                                    <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">${u.setores.length} ${u.setores.length === 1 ? 'setor cadastrado' : 'setores cadastrados'}</p>
                                </div>
                            </div>
                            <button class="btn-add-setor-uni bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 font-bold px-4 py-2 rounded-xl text-[9px] uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer" data-unidade-id="${u.id}">
                                <i class="fa-solid fa-plus text-[8px]"></i> Adicionar Setores
                            </button>
                        </div>

                        <div class="flex flex-wrap gap-2 pt-1">
                            ${u.setores.map(s => `
                                <div class="group inline-flex items-center gap-2 px-3.5 py-2 bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 hover:border-blue-200 rounded-2xl text-xs font-bold text-slate-700 transition-all shadow-2xs">
                                    <i class="fa-solid fa-layer-group text-[10px] text-blue-500"></i>
                                    <span class="uppercase tracking-tight">${s.nome_setor}</span>
                                    <button class="btn-del-setor text-slate-300 hover:text-red-600 transition p-0.5 ml-1 cursor-pointer" data-id="${s.id}" title="Remover Setor">
                                        <i class="fa-solid fa-xmark text-xs"></i>
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        atrelarCliquesAcao();
    }

    function atrelarCliquesAcao() {
        document.querySelectorAll('.btn-del-setor').forEach(btn => {
            btn.onclick = async () => {
                if (confirm("Deseja realmente remover este setor?")) {
                    const { error } = await DataService.deletarSetor(btn.dataset.id);
                    if (!error) {
                        ToastComponent.show("Setor removido!", "success");
                        carregar();
                    }
                }
            };
        });

        document.querySelectorAll('.btn-add-setor-uni').forEach(btn => {
            btn.onclick = () => {
                const unidadeId = btn.dataset.unidadeId;
                document.getElementById('formSetor').reset();
                document.getElementById('setorId').value = '';
                popularSelectUnidades(unidadeId);
                renderCheckboxesSetores([]);
                document.getElementById('modalSetorTitulo').innerText = "Cadastrar Setores";
                document.getElementById('modalSetor').classList.remove('hidden');
            };
        });
    }

    function popularSelectUnidades(selectedId = null) {
        const select = document.getElementById('selectUnidadeSetor');
        if (!select) return;
        select.innerHTML = '<option value="">Selecione uma Unidade</option>' +
            unidadesCache.map(u => `<option value="${u.id}" ${u.id === selectedId ? 'selected' : ''}>${u.nome_unidade}</option>`).join('');
    }

    function renderCheckboxesSetores(selecionados = []) {
        const box = document.getElementById('containerSetoresCheck');
        if (!box) return;

        box.innerHTML = LISTA_SETORES_PREDEFINIDOS.map(nome => {
            const checked = selecionados.includes(nome);
            return `
                <label class="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 hover:text-blue-600 transition p-1.5 bg-white rounded-xl border border-slate-200/60 shadow-xs">
                    <input type="checkbox" value="${nome}" class="setor-check-item w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" ${checked ? 'checked' : ''}>
                    <span>${nome}</span>
                </label>
            `;
        }).join('');

        const chkTodos = document.getElementById('checkSelecionarTodos');
        if (chkTodos) {
            chkTodos.checked = false;
            chkTodos.onchange = (e) => {
                const checked = e.target.checked;
                box.querySelectorAll('.setor-check-item').forEach(cb => cb.checked = checked);
            };
        }
    }

    document.getElementById('btnNovoSetor').onclick = () => {
        document.getElementById('formSetor').reset();
        document.getElementById('setorId').value = '';
        popularSelectUnidades();
        renderCheckboxesSetores([]);
        document.getElementById('modalSetorTitulo').innerText = "Cadastrar Setores";
        document.getElementById('modalSetor').classList.remove('hidden');
    };

    document.getElementById('modalSetorFechar').onclick = () => document.getElementById('modalSetor').classList.add('hidden');
    document.getElementById('modalSetorCancelar').onclick = () => document.getElementById('modalSetor').classList.add('hidden');

    const inputFiltro = document.getElementById('filtroSetores');
    if (inputFiltro) inputFiltro.oninput = renderTabela;

    document.getElementById('formSetor').onsubmit = async (e) => {
        e.preventDefault();
        const unidadeId = document.getElementById('selectUnidadeSetor').value;
        if (!unidadeId) {
            ToastComponent.show("Selecione uma Unidade", "warning");
            return;
        }

        const checkboxes = document.querySelectorAll('.setor-check-item:checked');
        const customSetor = document.getElementById('inputCustomSetor').value.trim();

        if (checkboxes.length === 0 && !customSetor) {
            ToastComponent.show("Selecione pelo menos um setor ou digite um personalizado", "warning");
            return;
        }

        try {
            const nomesParaSalvar = Array.from(checkboxes).map(cb => cb.value);
            if (customSetor) nomesParaSalvar.push(customSetor);

            for (const nomeSetor of nomesParaSalvar) {
                await DataService.salvarSetor({
                    nome_setor: nomeSetor,
                    unidade_id: unidadeId,
                    descricao: `Setor padrão: ${nomeSetor}`
                });
            }

            ToastComponent.show("Setores cadastrados com sucesso!", "success");
            document.getElementById('modalSetor').classList.add('hidden');
            carregar();
        } catch (err) {
            console.error("Erro ao salvar setores:", err);
            ToastComponent.show("Erro ao salvar setores", "error");
        }
    };

    carregar();
}
