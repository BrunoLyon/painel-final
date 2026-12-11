// js/services/rangesService.js - Gestão de Perfis de Alarme v2026.FINAL.SECURE
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

export async function renderRangesView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

    if (!isMaster) {
        container.innerHTML = `<div class="p-20 text-center"><i class="fa-solid fa-lock text-red-500 text-3xl mb-4"></i><h3 class="text-xl font-bold">Acesso Restrito</h3></div>`;
        return;
    }

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 gap-4">
                <div>
                    <h3 class="text-xl font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-gears text-blue-600 mr-3 text-sm"></i> Ranges de Equipamentos
                    </h3>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Configuração Automática de Alarmes</p>
                </div>
                <button id="btnNovoRange" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-[10px] uppercase shadow-lg shadow-blue-500/20 cursor-pointer transition">
                    <i class="fa-solid fa-plus mr-2"></i> Novo Perfil
                </button>
            </div>

            <!-- TABELA -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-blue-600 text-white font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-5 pl-8 border-b border-blue-700">Nome do Perfil Técnico</th>
                                <th class="p-5 border-b border-blue-700 text-center">Temp. Mínima</th>
                                <th class="p-5 border-b border-blue-700 text-center">Temp. Máxima</th>
                                <th class="p-5 pr-10 text-right border-b border-blue-700">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyRanges" class="divide-y divide-slate-100 text-slate-600 font-medium">
                            <tr><td colspan="4" class="p-10 text-center animate-pulse text-slate-300 italic">Sincronizando frotas...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL -->
        <div id="modalRange" class="hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700">
                    <h3 id="modalRangeTitle" class="font-bold text-sm uppercase tracking-widest text-blue-400">Perfil Técnico</h3>
                    <button id="closeModalRange" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                </div>
                <form id="formRange" class="p-8 space-y-5">
                    <input type="hidden" id="editRangeId">
                    <input type="hidden" id="oldRangeName">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Nome do Perfil (Ex: Termômetro 5°)</label>
                        <input type="text" id="rangeNome" required class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-[10px] font-bold text-blue-600 uppercase mb-2 ml-1">Mínima (°C)</label>
                            <input type="number" step="0.1" id="rangeMin" required class="w-full px-4 py-3 bg-blue-50/30 border border-blue-100 rounded-2xl font-bold text-blue-800">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-red-600 uppercase mb-2 ml-1">Máxima (°C)</label>
                            <input type="number" step="0.1" id="rangeMax" required class="w-full px-4 py-3 bg-red-50/30 border border-red-100 rounded-2xl font-bold text-red-800">
                        </div>
                    </div>
                    <div class="flex justify-end gap-3 pt-6 border-t border-slate-100">
                        <button type="button" id="btnCancelRange" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px]">Sair</button>
                        <button type="submit" id="btnSalvarRange" class="px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl uppercase text-[10px] shadow-lg hover:bg-blue-700 transition">Gravar Perfil</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    let cache = [];
    const carregar = async () => {
        cache = await DataService.buscarRanges();
        const tbody = document.getElementById('tbodyRanges');
        if (!tbody) return;

        tbody.innerHTML = cache.map(r => `
            <tr class="hover:bg-slate-50 transition bg-white text-xs">
                <td class="p-5 pl-8 font-bold text-slate-800 uppercase tracking-tight">${r.nome_perfil}</td>
                <td class="p-5 text-center"><span class="px-3 py-1 bg-blue-50 text-blue-600 rounded-full font-bold">${Number(r.temp_min).toFixed(1)}°C</span></td>
                <td class="p-5 text-center"><span class="px-3 py-1 bg-red-50 text-red-600 rounded-full font-bold">${Number(r.temp_max).toFixed(1)}°C</span></td>
                <td class="p-5 pr-10 text-right space-x-2">
                    <button class="btn-edit-range text-slate-300 hover:text-blue-600 p-2 cursor-pointer transition" data-id="${r.id}"><i class="fa-solid fa-sliders"></i></button>
                    <button class="btn-del-range text-slate-200 hover:text-red-500 p-2 cursor-pointer transition" data-id="${r.id}"><i class="fa-solid fa-trash-can"></i></button>
                </td>
            </tr>
        `).join('');

        document.querySelectorAll('.btn-edit-range').forEach(btn => {
            btn.onclick = () => {
                const r = cache.find(x => x.id === btn.dataset.id);
                document.getElementById('editRangeId').value = r.id;
                document.getElementById('oldRangeName').value = r.nome_perfil;
                document.getElementById('rangeNome').value = r.nome_perfil;
                document.getElementById('rangeMin').value = r.temp_min;
                document.getElementById('rangeMax').value = r.temp_max;
                document.getElementById('modalRangeTitle').innerText = "Editar Perfil";
                document.getElementById('modalRange').classList.remove('hidden');
            };
        });

        document.querySelectorAll('.btn-del-range').forEach(btn => {
            btn.onclick = async () => {
                const r = cache.find(x => x.id === btn.dataset.id);
                if (confirm(`AVISO: Remover o perfil "${r.nome_perfil}" fará com que todos os equipamentos vinculados voltem ao padrão 2-8°C. Confirmar exclusão?`)) {
                    await DataService.deletarRange(btn.dataset.id);
                    ToastComponent.show("Perfil removido!", "success"); carregar();
                }
            };
        });
    };

    document.getElementById('btnNovoRange').onclick = () => {
        document.getElementById('formRange').reset();
        document.getElementById('editRangeId').value = '';
        document.getElementById('oldRangeName').value = '';
        document.getElementById('modalRangeTitle').innerText = "Novo Perfil Técnico";
        document.getElementById('modalRange').classList.remove('hidden');
    };

    document.getElementById('closeModalRange').onclick = () => document.getElementById('modalRange').classList.add('hidden');
    document.getElementById('btnCancelRange').onclick = () => document.getElementById('modalRange').classList.add('hidden');

    document.getElementById('formRange').onsubmit = async (e) => {
        e.preventDefault();
        const nome = document.getElementById('rangeNome').value;
        const min = parseFloat(document.getElementById('rangeMin').value);
        const max = parseFloat(document.getElementById('rangeMax').value);
        const oldName = document.getElementById('oldRangeName').value;
        const id = document.getElementById('editRangeId').value;

        // VALIDAÇÃO TÉCNICA (PROTEÇÃO CONTRA ERRO HUMANO)
        if (min >= max) { ToastComponent.show("A temperatura mínima deve ser menor que a máxima!", "error"); return; }

        const btn = document.getElementById('btnSalvarRange');
        btn.disabled = true; btn.innerHTML = "Sincronizando...";

        try {
            const { error } = await DataService.salvarRange({ id: id || undefined, nome_perfil: nome, temp_min: min, temp_max: max });

            if (!error) {
                // SE RENOMEOU: Atualiza todos os equipamentos que usavam o nome antigo
                if (id && oldName && oldName !== nome) {
                    await DataService.salvarMassaPorTipo(oldName, { tipo: nome });
                    ToastComponent.show("Perfil e equipamentos atualizados!", "success");
                } else {
                    ToastComponent.show("Configuração salva!", "success");
                }
                document.getElementById('modalRange').classList.add('hidden'); carregar();
            } else { ToastComponent.show("Erro ao gravar perfil.", "error"); }
        } catch (err) { console.error(err); }
        finally { btn.disabled = false; btn.innerHTML = "Gravar Perfil"; }
    };

    carregar();
}
