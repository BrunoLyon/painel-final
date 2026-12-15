// js/services/unidadesService.js - Versão Master v2026.FINAL.ESTÁVEL
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

export async function renderUnidadesView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const nivelUser = (uLogado.nivel || uLogado.permissao || '').toLowerCase();
    const isMaster = nivelUser === 'master';

    if (!isMaster) {
        container.innerHTML = `<div class="p-20 text-center"><i class="fa-solid fa-lock text-red-400 text-4xl mb-4"></i><p class="text-red-500 font-bold uppercase tracking-widest">Acesso restrito ao Master.</p></div>`;
        return;
    }

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 gap-4">
                <div>
                    <h3 class="text-xl font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-building text-blue-600 mr-3 text-sm"></i> Unidades do Sistema
                    </h3>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Gestão de Infraestrutura e Notificações</p>
                </div>
                <button id="btnNovaUnidade" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-[10px] uppercase shadow-lg shadow-blue-500/20 cursor-pointer">
                    <i class="fa-solid fa-plus mr-2"></i> Adicionar Unidade
                </button>
            </div>

            <!-- TABELA -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                    <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-4">Unidades Registradas</span>
                    <div class="relative">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                        <input type="text" id="filtroUnidades" placeholder="Pesquisar..." class="w-full sm:w-64 pl-8 pr-4 py-2 text-xs bg-white border border-slate-200 rounded-xl outline-none font-semibold transition-all">
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-blue-600 text-white font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-5 pl-8 border-b border-blue-700">Unidade / Razão Social</th>
                                <th class="p-5 border-b border-blue-700">CNPJ</th>
                                <th class="p-5 border-b border-blue-700">Localidade / Endereço</th>
                                <th class="p-5 border-b border-blue-700">E-mails de Alerta</th>
                                <th class="p-5 pr-10 text-right border-b border-blue-700">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaUnidadesCorpo" class="divide-y divide-slate-100 text-slate-600 font-medium bg-white">
                            <tr><td colspan="5" class="p-10 text-center animate-pulse text-slate-300 italic">Sincronizando dados...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL COMPLETO -->
        <div id="modalUnidade" class="hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-y-auto max-h-[90vh] animate-fadeIn">
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700 sticky top-0 z-10">
                    <h3 id="modalUnidadeTitulo" class="font-bold text-sm uppercase tracking-widest text-blue-400">Configurar Unidade</h3>
                    <button id="modalUnidadeFechar" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                </div>
                <form id="formUnidade" class="p-8 space-y-5">
                    <input type="hidden" id="unidadeId">

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">Nome da Unidade (Apelido)</label>
                            <input type="text" id="inputNomeUnidade" required class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">Razão Social</label>
                            <input type="text" id="inputRazaoSocial" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">CNPJ</label>
                            <input type="text" id="inputCnpj" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">Cidade</label>
                            <input type="text" id="inputCidade" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                    </div>

                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 ml-1">Endereço Completo</label>
                        <input type="text" id="inputEndereco" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                    </div>

                    <div class="bg-blue-50/30 p-6 rounded-3xl border border-blue-100">
                        <label class="block text-[10px] font-bold text-blue-600 uppercase mb-2 ml-1">E-mails para Alertas desta Unidade</label>
                        <input type="text" id="inputEmailsNotif" placeholder="ex: gerente@email.com, supervisor@email.com" class="w-full px-4 py-3 bg-white border border-blue-100 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-blue-600/5">
                        <p class="text-[8px] text-slate-400 mt-2 ml-1">* Separe múltiplos e-mails por vírgula. Apenas estas pessoas receberão os alertas desta unidade.</p>
                    </div>

                    <div class="flex justify-end gap-3 pt-6 border-t border-slate-50">
                        <button type="button" id="modalUnidadeCancelar" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px]">Cancelar</button>
                        <button type="submit" id="btnSalvarUnidade" class="px-12 py-2.5 bg-blue-600 text-white font-bold rounded-xl uppercase text-[10px] shadow-lg hover:bg-blue-700 transition">Salvar Unidade</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    let unidadesCache = [];
    const carregar = async () => {
        unidadesCache = await DataService.buscarUnidades();
        renderTabela();
    };

    function renderTabela() {
        const tbody = document.getElementById('tabelaUnidadesCorpo');
        if (!tbody) return;
        const busca = document.getElementById('filtroUnidades')?.value.toLowerCase() || '';
        const visiveis = unidadesCache.filter(u =>
            u.nome_unidade.toLowerCase().includes(busca) ||
            (u.razao_social || '').toLowerCase().includes(busca) ||
            (u.cnpj || '').toLowerCase().includes(busca)
        );

        if (visiveis.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="p-10 text-center text-slate-400 italic">Nenhuma unidade localizada.</td></tr>`;
            return;
        }

        tbody.innerHTML = visiveis.map(u => `
            <tr class="hover:bg-slate-50 transition bg-white">
                <td class="p-5 pl-8">
                    <p class="font-bold text-slate-800 uppercase text-[11px]">${u.nome_unidade}</p>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase">${u.razao_social || '--'}</p>
                </td>
                <td class="p-5"><span class="font-mono text-slate-600 font-bold text-[10px]">${u.cnpj || '--'}</span></td>
                <td class="p-5">
                    <p class="text-slate-700 font-bold text-[10px]">${u.cidade || '--'}</p>
                    <p class="text-[9px] text-slate-400 font-semibold truncate max-w-[150px]">${u.endereco || '--'}</p>
                </td>
                <td class="p-5">
                    <div class="flex items-center gap-1.5">
                        <i class="fa-solid fa-envelope-circle-check text-blue-400"></i>
                        <p class="text-[10px] text-blue-600 font-bold truncate max-w-[150px]">${u.emails_notificacao || 'Padrão Master'}</p>
                    </div>
                </td>
                <td class="p-5 pr-10 text-right space-x-1">
                    <button class="btn-edit text-slate-300 hover:text-blue-600 p-2 cursor-pointer transition hover:bg-blue-50 rounded-lg" data-id="${u.id}"><i class="fa-solid fa-sliders text-base"></i></button>
                    <button class="btn-del text-slate-200 hover:text-red-500 p-2 cursor-pointer transition hover:bg-red-50 rounded-lg" data-id="${u.id}"><i class="fa-solid fa-trash-can text-base"></i></button>
                </td>
            </tr>
        `).join('');

        // Reatrelar cliques
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.onclick = () => {
                const u = unidadesCache.find(x => x.id === btn.dataset.id);
                document.getElementById('unidadeId').value = u.id;
                document.getElementById('inputNomeUnidade').value = u.nome_unidade;
                document.getElementById('inputRazaoSocial').value = u.razao_social || '';
                document.getElementById('inputCnpj').value = u.cnpj || '';
                document.getElementById('inputCidade').value = u.cidade || '';
                document.getElementById('inputEndereco').value = u.endereco || '';
                document.getElementById('inputEmailsNotif').value = u.emails_notificacao || '';
                document.getElementById('modalUnidadeTitulo').innerText = "Editar Unidade";
                document.getElementById('modalUnidade').classList.remove('hidden');
            };
        });

        document.querySelectorAll('.btn-del').forEach(btn => {
            btn.onclick = async () => {
                if (confirm("Deseja realmente remover esta unidade? Todos os e-mails configurados serão perdidos.")) {
                    const { error } = await DataService.deletarUnidade(btn.dataset.id);
                    if (!error) { ToastComponent.show("Unidade removida!", "success"); carregar(); }
                    else { ToastComponent.show("Erro ao excluir. Verifique se há setores vinculados.", "error"); }
                }
            };
        });
    }

    document.getElementById('btnNovaUnidade').onclick = () => {
        document.getElementById('formUnidade').reset();
        document.getElementById('unidadeId').value = '';
        document.getElementById('modalUnidadeTitulo').innerText = "Nova Unidade";
        document.getElementById('modalUnidade').classList.remove('hidden');
    };

    document.getElementById('modalUnidadeFechar').onclick = () => document.getElementById('modalUnidade').classList.add('hidden');
    document.getElementById('modalUnidadeCancelar').onclick = () => document.getElementById('modalUnidade').classList.add('hidden');
    document.getElementById('filtroUnidades').oninput = renderTabela;

    document.getElementById('formUnidade').onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnSalvarUnidade');
        btn.disabled = true; btn.innerHTML = "Gravando...";
        const id = document.getElementById('unidadeId').value;
        const payload = {
            nome_unidade: document.getElementById('inputNomeUnidade').value,
            razao_social: document.getElementById('inputRazaoSocial').value,
            cnpj: document.getElementById('inputCnpj').value,
            cidade: document.getElementById('inputCidade').value,
            endereco: document.getElementById('inputEndereco').value,
            emails_notificacao: document.getElementById('inputEmailsNotif').value
        };
        if (id) payload.id = id;
        const { error } = await DataService.salvarUnidade(payload);
        if (!error) {
            ToastComponent.show("Unidade sincronizada!", "success");
            document.getElementById('modalUnidade').classList.add('hidden'); carregar();
        }
        btn.disabled = false; btn.innerHTML = "Salvar Unidade";
    };

    carregar();
}
