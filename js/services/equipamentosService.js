// js/services/equipamentosService.js - Versão Master v2026.FINAL.SECURE.RESTRUCTURED.V3
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

export async function renderEquipamentosView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let selecionados = new Set();
    let equipamentosCache = [];
    let setoresGlobais = [];
    let unidadesGlobais = [];
    let rangesGlobais = [];
    let filtroAtivo = 'todos';
    let unidadeFiltro = '';

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const nivelUser = (uLogado.nivel || uLogado.permissao || '').toLowerCase();
    const isMaster = nivelUser === 'master';

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 gap-6">
                <div>
                    <h3 class="text-xl font-bold text-slate-950 flex items-center">
                        <i class="fa-solid fa-microchip text-[#00a4a6] mr-3 text-sm"></i> Gestão de Ativos
                    </h3>
                    <p class="text-[9px] text-slate-500 font-semibold uppercase mt-1 tracking-widest">Conformidade Técnica</p>
                </div>
                <div id="containerFiltroUnidade" class="flex items-center gap-3">
                    <button id="btnExportarCSV" class="px-6 py-2.5 bg-white text-emerald-600 font-bold rounded-xl text-[10px] uppercase border border-emerald-100 cursor-pointer shadow-sm hover:bg-emerald-50 transition-all">
                        <i class="fa-solid fa-file-csv mr-1.5"></i> Exportar
                    </button>
                    ${isMaster ? `
                    <button id="btnNovoAtivo" class="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-[10px] uppercase shadow-lg shadow-emerald-500/20 transition-all mr-2">
                        <i class="fa-solid fa-plus mr-1.5"></i> Novo Ativo
                    </button>
                    ` : ''}
                    <select id="selectFiltroUnidade" class="${isMaster ? '' : 'hidden'} w-full sm:w-auto sm:min-w-[240px] px-6 py-2.5 rounded-xl text-[10px] font-bold uppercase border border-slate-200 bg-white text-slate-950 outline-none focus:ring-4 focus:ring-[#00a4a6]/5 cursor-pointer shadow-sm transition-all">
                        <option value="">Carregando Filtros...</option>
                    </select>
                </div>
            </div>

            <!-- BARRA DE AÇÃO EM MASSA -->
            <div id="bulkBar" class="hidden sticky top-4 z-30 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-slideUp">
                <div class="flex items-center gap-4 ml-4">
                    <span class="text-[10px] font-bold uppercase tracking-widest text-[#00a4a6]"><span id="bulkCount">0</span> Selecionados</span>
                </div>
                <div class="flex gap-2">
                    <button id="btnOpenBulkModal" class="px-6 py-2 bg-[#00a4a6] hover:bg-[#008a8c] text-white font-bold rounded-xl text-[10px] uppercase cursor-pointer">Editar Selecionados</button>
                    <button id="btnCancelBulk" class="px-4 py-2 bg-slate-800 text-slate-400 font-bold rounded-xl text-[10px] uppercase cursor-pointer">Limpar</button>
                </div>
            </div>

            <!-- TABELA -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                    <div class="flex items-center gap-3 ${isMaster ? '' : 'invisible'}">
                        <input type="checkbox" id="checkMaster" class="w-4 h-4 rounded border-slate-300 text-[#00a4a6] cursor-pointer">
                        <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Selecionar visíveis</span>
                    </div>
                    <input type="text" id="inputBusca" placeholder="Pesquisar ativos..." class="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-950 outline-none w-full sm:w-72 focus:ring-1 focus:ring-[#00a4a6]/20">
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse" id="tableEquipamentos">
                        <thead>
                            <tr class="bg-[#00a4a6] text-white font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-5 pl-8 w-10 text-center border-b border-[#008a8c]">${isMaster ? '#' : ''}</th>
                                <th class="p-5 border-b border-[#008a8c]">Tipo</th>
                                <th class="p-5 border-b border-[#008a8c]">Etiqueta (Nome)</th>
                                <th class="p-5 text-center border-b border-[#008a8c]">Status</th>
                                <th class="p-5 border-b border-[#008a8c]">Unidade</th>
                                <th class="p-5 border-b border-[#008a8c]">Setor</th>
                                <th class="p-5 border-b border-[#008a8c]">Modelo</th>
                                <th class="p-5 border-b border-[#008a8c]">Nº Série</th>
                                <th class="p-5 text-center border-b border-[#008a8c]">Calibração</th>
                                <th class="p-5 text-center border-b border-[#008a8c]">Padrão 01</th>
                                <th class="p-5 text-center border-b border-[#008a8c]">Padrão 02</th>
                                <th class="p-5 text-center border-b border-[#008a8c]">Padrão 03</th>
                                <th class="p-5 text-center border-b border-[#008a8c]">Vencimento</th>
                                <th class="p-5 text-right pr-10 border-b border-[#008a8c]">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyEq" class="divide-y divide-slate-100 text-slate-950 font-medium bg-white"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL CONFIG -->
        <div id="modalConfig" class="hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn">
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700 shrink-0">
                    <h3 id="modalTitle" class="font-bold text-sm uppercase tracking-widest text-[#00a4a6]">Configuração do Ativo</h3>
                    <button type="button" id="closeModal" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                </div>
                <form id="formConfig" class="p-8 space-y-6 overflow-y-auto flex-1">
                    <input type="hidden" id="fieldMacs">

                    <div id="boxUniqueFields" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Tipo / Range de Alarme</label>
                            <select id="fieldTipo" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                                <option value="">Carregando perfis...</option>
                            </select>
                        </div>
                        <div id="divNome">
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Apelido (Etiqueta)</label>
                            <input type="text" id="fieldNome" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                        </div>
                    </div>

                    <div id="divLocalInstalacao">
                        <label class="block text-[10px] font-bold text-[#00a4a6] uppercase mb-2 ml-1">Local de Instalação / Aplicação</label>
                        <input type="text" id="fieldLocalInstalacao" placeholder="ex: Câmara de Vacinas #02, Caixa Térmica #04, Ultra Freezer" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Unidade</label>
                            <select id="fieldUnidade" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none"></select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Setor</label>
                            <select id="fieldSetor" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none"></select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Responsável</label>
                            <input type="text" id="fieldMotorista" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Rota Oficial</label>
                            <input type="text" id="fieldRota" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Modelo</label>
                            <select id="fieldModelo" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                                <option value="">Selecione o Modelo...</option>
                                <option value="Tag Digital">Tag Digital (Móvel Temp + Hum)</option>
                                <option value="Tag Fixa">Tag Fixa (Fixa Temp + Hum)</option>
                                <option value="T SONDA">T SONDA (Fixa Apenas Temp)</option>
                                <option value="TH SONDA">TH SONDA (Fixa Temp + Hum)</option>
                                <option value="Padrão Sonda">Padrão Sonda (Legado Temp)</option>
                            </select>
                        </div>
                        <div id="divSerie">
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Nº Série</label>
                            <input type="text" id="fieldSerie" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Nº Certificado</label>
                            <input type="text" id="fieldCertificado" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-950 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-[#00a4a6] uppercase mb-2 ml-1">Vencimento da Calibração</label>
                            <input type="date" id="fieldVencimento" class="w-full px-4 py-3 bg-blue-50/30 border border-blue-100 rounded-2xl font-bold text-slate-950 outline-none">
                        </div>
                    </div>

                    <div class="border-t border-slate-100 pt-6">
                        <p class="text-[10px] font-bold text-slate-500 uppercase mb-4 tracking-widest">Documentação e Padrões de Rastreabilidade</p>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="bg-blue-50/50 p-6 rounded-3xl border border-blue-100 space-y-3">
                                <label class="block text-[10px] font-bold text-blue-600 uppercase">Certificado Equipamento</label>
                                <div id="viewPdf" class="hidden p-3 bg-white rounded-xl flex items-center justify-between border border-blue-200 shadow-2xs">
                                    <a href="#" target="_blank" class="text-xs font-bold text-blue-600 truncate max-w-[180px]"><i class="fa-solid fa-file-pdf mr-1.5"></i> Ver Certificado Atual</a>
                                    <button type="button" class="btn-clear-file text-red-500 hover:text-red-700 cursor-pointer p-1" data-key="pdf_calibracao_url"><i class="fa-solid fa-circle-xmark text-base"></i></button>
                                </div>
                                <input type="file" id="fieldPdf" accept=".pdf" class="text-xs w-full text-slate-500">
                            </div>
                            <div class="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100 space-y-4">
                                <label class="block text-[10px] font-bold text-emerald-600 uppercase">Padrões de Referência</label>
                                <div id="wrapP1" class="space-y-1">
                                    <input type="text" id="fieldP1Tipo" placeholder="Nome Instrumento 1" class="w-full px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                    <div class="flex gap-2">
                                        <input type="text" id="fieldP1Cert" placeholder="Cert. Nº" class="w-1/2 px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                        <input type="date" id="fieldP1Venc" class="w-1/2 px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                    </div>
                                    <input type="file" id="fieldPdfP1" accept=".pdf" class="text-[10px] w-full text-slate-500 pt-1">
                                </div>
                                <div id="wrapP2" class="space-y-1 pt-2 border-t border-emerald-100/60">
                                    <input type="text" id="fieldP2Tipo" placeholder="Nome Instrumento 2" class="w-full px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                    <div class="flex gap-2">
                                        <input type="text" id="fieldP2Cert" placeholder="Cert. Nº" class="w-1/2 px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                        <input type="date" id="fieldP2Venc" class="w-1/2 px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                    </div>
                                    <input type="file" id="fieldPdfP2" accept=".pdf" class="text-[10px] w-full text-slate-500 pt-1">
                                </div>
                                <div id="wrapP3" class="space-y-1 pt-2 border-t border-emerald-100/60">
                                    <input type="text" id="fieldP3Tipo" placeholder="Nome Instrumento 3" class="w-full px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                    <div class="flex gap-2">
                                        <input type="text" id="fieldP3Cert" placeholder="Cert. Nº" class="w-1/2 px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                        <input type="date" id="fieldP3Venc" class="w-1/2 px-3 py-2 bg-white border border-emerald-100 rounded-xl text-xs font-bold outline-none text-slate-950">
                                    </div>
                                    <input type="file" id="fieldPdfP3" accept=".pdf" class="text-[10px] w-full text-slate-500 pt-1">
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="flex justify-end gap-3 pt-6 border-t border-slate-100 shrink-0">
                        <button type="button" id="btnCancelModal" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px] cursor-pointer">Cancelar</button>
                        <button type="submit" id="btnSalvarEq" class="px-10 py-2.5 bg-[#00a4a6] text-white font-bold rounded-xl uppercase text-[10px] shadow-lg hover:bg-[#008a8c] transition cursor-pointer">Salvar Configurações</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.getElementById('closeModal').onclick = () => document.getElementById('modalConfig').classList.add('hidden');
    document.getElementById('btnCancelModal').onclick = () => document.getElementById('modalConfig').classList.add('hidden');

    const carregar = async () => {
        try {
            const [eqs, setores, unidades, ranges] = await Promise.all([
                DataService.buscarPainelCompleto(),
                DataService.buscarSetores(),
                DataService.buscarUnidades(),
                DataService.buscarRanges()
            ]);
            equipamentosCache = eqs;
            setoresGlobais = setores;
            unidadesGlobais = unidades;
            rangesGlobais = ranges;

            const selFiltro = document.getElementById('selectFiltroUnidade');
            if (selFiltro) {
                // Exibe o filtro se for Master OU se o usuário tiver acesso a mais de 1 unidade
                if (isMaster || unidades.length > 1) {
                    selFiltro.classList.remove('hidden');
                } else {
                    selFiltro.classList.add('hidden');
                }

                let options = `<option value="todos">Exibir Todos os Ativos</option>`;

                // Opção 'Sem Unidade' apenas para o Master
                if (isMaster) {
                    options += `<option value="sem_unidade">Ativos Sem Unidade</option>`;
                }

                options += `
                    <optgroup label="Filtrar por Unidade">
                        ${unidades.map(u => `<option value="${u.id}">${u.nome_unidade}</option>`).join('')}
                    </optgroup>
                `;
                selFiltro.innerHTML = options;
                if (filtroAtivo === 'sem_unidade') selFiltro.value = 'sem_unidade';
                else if (unidadeFiltro) selFiltro.value = unidadeFiltro;
                else selFiltro.value = 'todos';
            }
            renderTabela();
        } catch (e) { console.error(e); }
    };

    function renderTabela() {
        const tbody = document.getElementById('tbodyEq');
        if (!tbody) return;

        const busca = document.getElementById('inputBusca')?.value.toLowerCase() || '';
        const visiveis = equipamentosCache.filter(eq => {
            const matchBusca = (eq.mac.toLowerCase().includes(busca) || (eq.nome || '').toLowerCase().includes(busca) || (eq.numero_serie || '').toLowerCase().includes(busca));
            let matchFiltro = true;
            if (filtroAtivo === 'sem_unidade') matchFiltro = !eq.unidade_id;
            else if (unidadeFiltro) matchFiltro = eq.unidade_id === unidadeFiltro;
            return matchBusca && matchFiltro;
        });

        const agora = Date.now();
        tbody.innerHTML = visiveis.map(eq => {
            const isOnline = eq.ts > 0 && (agora - eq.ts <= 900000);
            let vencCor = 'text-slate-950';
            if (eq.data_venc_cal) {
                const dv = new Date(eq.data_venc_cal);
                if (dv < new Date()) vencCor = 'text-red-600 font-bold';
                else if ((dv - new Date()) < (30 * 24 * 60 * 60 * 1000)) vencCor = 'text-orange-500 font-bold';
            }

            return `
            <tr class="hover:bg-slate-50 transition text-xs bg-white">
                <td class="p-5 pl-8 text-center border-r border-slate-50">
                    ${isMaster ? `<input type="checkbox" class="tag-check w-4 h-4" data-mac="${eq.mac}" ${selecionados.has(eq.mac) ? 'checked' : ''}>` : ''}
                </td>
                <td class="p-5 font-bold text-slate-950 uppercase text-[9px] tracking-wider">${eq.tipo || 'OUTROS'}</td>
                <td class="p-5 font-bold text-slate-950">${eq.nome || '--'}</td>
                <td class="p-5 text-center"><div class="w-2.5 h-2.5 rounded-full mx-auto ${isOnline ? 'bg-emerald-500 shadow-sm' : 'bg-red-400'}"></div></td>
                <td class="p-5 font-bold text-slate-950 uppercase">${eq.unidade_nome || '--'}</td>
                <td class="p-5 font-bold text-slate-950 uppercase text-[10px]">${eq.setor_nome || '--'}</td>
                <td class="p-5 font-bold text-slate-950 uppercase text-[10px]">${eq.modelo || '--'}</td>
                <td class="p-5 font-mono text-slate-950 font-bold">SN: ${eq.numero_serie || '--'}</td>

                <!-- COLUNAS SEPARADAS DE DOCUMENTAÇÃO -->
                <td class="p-5 text-center">
                    ${eq.pdf_calibracao_url ? `<a href="${eq.pdf_calibracao_url}" target="_blank" class="text-blue-600 hover:scale-110 transition inline-block"><i class="fa-solid fa-file-pdf text-base"></i></a>` : '<i class="fa-solid fa-file-circle-minus text-slate-200 text-base"></i>'}
                </td>
                <td class="p-5 text-center">
                    ${eq.pdf_padrao_1_url ? `<a href="${eq.pdf_padrao_1_url}" target="_blank" class="text-emerald-600 hover:scale-110 transition inline-block"><i class="fa-solid fa-file-shield text-base"></i></a>` : '<i class="fa-solid fa-file-circle-minus text-slate-200 text-base"></i>'}
                </td>
                <td class="p-5 text-center">
                    ${eq.pdf_padrao_2_url ? `<a href="${eq.pdf_padrao_2_url}" target="_blank" class="text-emerald-600 hover:scale-110 transition inline-block"><i class="fa-solid fa-file-shield text-base"></i></a>` : '<i class="fa-solid fa-file-circle-minus text-slate-200 text-base"></i>'}
                </td>
                <td class="p-5 text-center">
                    ${eq.pdf_padrao_3_url ? `<a href="${eq.pdf_padrao_3_url}" target="_blank" class="text-emerald-600 hover:scale-110 transition inline-block"><i class="fa-solid fa-file-shield text-base"></i></a>` : '<i class="fa-solid fa-file-circle-minus text-slate-200 text-base"></i>'}
                </td>

                <td class="p-5 text-center ${vencCor}">
                    ${eq.data_venc_cal ? new Date(eq.data_venc_cal).toLocaleDateString('pt-BR') : '--'}
                </td>
                <td class="p-5 text-right pr-10">
                    ${isMaster ? `<button class="btn-edit-eq text-slate-400 hover:text-[#00a4a6] p-2 cursor-pointer transition" data-mac="${eq.mac}"><i class="fa-solid fa-sliders text-sm"></i></button>` : '<i class="fa-solid fa-lock text-slate-200"></i>'}
                </td>
            </tr>
        `}).join('');

        updateBulkBar();
    }

    function updateBulkBar() {
        const bar = document.getElementById('bulkBar');
        if (!bar) return;
        if (isMaster && selecionados.size > 0) {
            bar.classList.remove('hidden');
            document.getElementById('bulkCount').innerText = selecionados.size;
        } else { bar.classList.add('hidden'); }
    }

    async function openModal(macs) {
        if (!isMaster) return;
        const unidades = await DataService.buscarUnidades();
        const selectUni = document.getElementById('fieldUnidade');
        if (!selectUni) return;
        selectUni.innerHTML = '<option value="">Manter Atual</option>' + unidades.map(u => `<option value="${u.id}">${u.nome_unidade}</option>`).join('');

        const selectTipo = document.getElementById('fieldTipo');
        if (selectTipo) {
            selectTipo.innerHTML = '<option value="">Selecione o Range Oficial...</option>' +
                rangesGlobais.map(r => `<option value="${r.nome_perfil}">${r.nome_perfil} (${r.temp_min}° a ${r.temp_max}°)</option>`).join('') +
                '<option value="OUTROS">OUTROS (Personalizado)</option>';
        }

        const form = document.getElementById('formConfig');
        if (form) form.reset();
        document.getElementById('fieldMacs').value = Array.from(macs).join(',');

        ['viewPdf'].forEach(id => document.getElementById(id).classList.add('hidden'));

        if (macs.size === 1) {
            const mac = Array.from(macs)[0];
            const eq = equipamentosCache.find(e => e.mac === mac);
            if (eq) {
                document.getElementById('modalTitle').innerText = "Configuração do Ativo: " + mac;
                document.getElementById('divNome').classList.remove('hidden');
                document.getElementById('divSerie').classList.remove('hidden');
                if (document.getElementById('divLocalInstalacao')) document.getElementById('divLocalInstalacao').classList.remove('hidden');
                document.getElementById('fieldTipo').value = eq.tipo || '';
                document.getElementById('fieldNome').value = eq.nome || '';
                if (document.getElementById('fieldLocalInstalacao')) document.getElementById('fieldLocalInstalacao').value = eq.local_instalacao || '';
                document.getElementById('fieldModelo').value = eq.modelo || '';
                document.getElementById('fieldSerie').value = eq.numero_serie || '';
                document.getElementById('fieldCertificado').value = eq.numero_certificado || '';
                document.getElementById('fieldVencimento').value = eq.data_venc_cal || '';
                document.getElementById('fieldP1Cert').value = eq.padrao_1_cert || '';
                document.getElementById('fieldP1Venc').value = eq.padrao_1_venc || '';
                document.getElementById('fieldP1Tipo').value = eq.padrao_1_tipo || '';
                document.getElementById('fieldP2Cert').value = eq.padrao_2_cert || '';
                document.getElementById('fieldP2Venc').value = eq.padrao_2_venc || '';
                document.getElementById('fieldP2Tipo').value = eq.padrao_2_tipo || '';
                document.getElementById('fieldP3Cert').value = eq.padrao_3_cert || '';
                document.getElementById('fieldP3Venc').value = eq.padrao_3_venc || '';
                document.getElementById('fieldP3Tipo').value = eq.padrao_3_tipo || '';
                document.getElementById('fieldMotorista').value = eq.motorista || '';
                document.getElementById('fieldRota').value = eq.rota || '';
                selectUni.value = eq.unidade_id || '';
                const selectSetor = document.getElementById('fieldSetor');
                const filtrados = setoresGlobais.filter(s => s.unidade_id === eq.unidade_id);
                selectSetor.innerHTML = '<option value="">Nenhum / Geral</option>' + filtrados.map(s => `<option value="${s.id}" ${s.id === eq.setor_id ? 'selected' : ''}>${s.nome_setor}</option>`).join('');

                if (eq.pdf_calibracao_url) {
                    const v = document.getElementById('viewPdf');
                    v.classList.remove('hidden');
                    v.querySelector('a').href = eq.pdf_calibracao_url;
                }
            }
        } else {
            document.getElementById('modalTitle').innerText = "Configuração em Massa (" + macs.size + " ativos)";
            document.getElementById('divNome').classList.add('hidden');
            document.getElementById('divSerie').classList.add('hidden');
            if (document.getElementById('divLocalInstalacao')) document.getElementById('divLocalInstalacao').classList.add('hidden');
            const selectSetor = document.getElementById('fieldSetor');
            if (selectSetor) { selectSetor.innerHTML = '<option value="">Selecione Unidade Primeiro</option>'; selectSetor.disabled = true; }
        }
        document.getElementById('modalConfig').classList.remove('hidden');
    }

    container.onclick = async (e) => {
        const btnEdit = e.target.closest('.btn-edit-eq');
        if (btnEdit) { e.preventDefault(); e.stopPropagation(); openModal(new Set([btnEdit.dataset.mac])); return; }

        const btnClear = e.target.closest('.btn-clear-file');
        if (btnClear) {
            if (!isMaster) return;
            if (confirm("Deseja realmente remover este arquivo?")) {
                const key = btnClear.dataset.key;
                const macs = document.getElementById('fieldMacs').value.split(',');
                const payload = { [key]: null };
                const { error } = (macs.length > 1) ? await DataService.salvarMassa(macs, payload) : await DataService.salvarConfig(macs[0], payload);
                if (!error) { ToastComponent.show("Arquivo removido!", "success"); btnClear.closest('div').classList.add('hidden'); carregar(); }
            }
            return;
        }

        const ck = e.target.closest('.tag-check');
        if (ck) {
            if (!isMaster) { ck.checked = false; return; }
            if (ck.checked) selecionados.add(ck.dataset.mac); else selecionados.delete(ck.dataset.mac);
            updateBulkBar();
            return;
        }

        if (e.target.id === 'btnNovoAtivo') {
            const macManual = prompt("Endereço MAC (BC:57:29:26:7E:AA):");
            if (macManual && macManual.length >= 12) {
                const macUpper = macManual.toUpperCase();
                await DataService.criarEquipamentoManual({ mac: macUpper, nome: "Novo Ativo", alarm_enabled: true });
                ToastComponent.show("Ativo registrado!", "success");
                carregar();
                setTimeout(() => openModal(new Set([macUpper])), 500);
            }
            return;
        }

        if (e.target.id === 'closeModal' || e.target.id === 'btnCancelModal' || e.target.closest('#closeModal') || e.target.closest('#btnCancelModal')) {
            document.getElementById('modalConfig').classList.add('hidden');
            return;
        }
        if (e.target.id === 'btnOpenBulkModal') { if (isMaster && selecionados.size > 0) openModal(selecionados); }
        if (e.target.id === 'btnCancelBulk') { selecionados.clear(); const masterCheck = document.getElementById('checkMaster'); if (masterCheck) masterCheck.checked = false; renderTabela(); }

        if (e.target.id === 'btnExportarCSV' || e.target.closest('#btnExportarCSV')) {
            exportarCSV();
        }
    };

    function exportarCSV() {
        const busca = document.getElementById('inputBusca')?.value.toLowerCase() || '';
        const visiveis = equipamentosCache.filter(eq => {
            const matchBusca = (eq.mac.toLowerCase().includes(busca) || (eq.nome || '').toLowerCase().includes(busca) || (eq.numero_serie || '').toLowerCase().includes(busca));
            let matchFiltro = true;
            if (filtroAtivo === 'sem_unidade') matchFiltro = !eq.unidade_id;
            else if (unidadeFiltro) matchFiltro = eq.unidade_id === unidadeFiltro;
            return matchBusca && matchFiltro;
        });

        if (visiveis.length === 0) {
            ToastComponent.show("Não há dados para exportar", "warning");
            return;
        }

        let csv = "MAC;Tipo;Etiqueta;Local_Instalacao;Status;Unidade;Setor;Modelo;Serie;Responsavel;Rota;Cert_Equipamento;Venc_Equipamento;P1_Nome;P1_Cert;P1_Venc;P2_Nome;P2_Cert;P2_Venc;P3_Nome;P3_Cert;P3_Venc\n";

        const agora = Date.now();
        visiveis.forEach(eq => {
            const isOnline = eq.ts > 0 && (agora - eq.ts <= 900000) ? 'ONLINE' : 'OFFLINE';
            const venc = eq.data_venc_cal ? new Date(eq.data_venc_cal).toLocaleDateString('pt-BR') : '--';
            const v1 = eq.padrao_1_venc ? new Date(eq.padrao_1_venc).toLocaleDateString('pt-BR') : '--';
            const v2 = eq.padrao_2_venc ? new Date(eq.padrao_2_venc).toLocaleDateString('pt-BR') : '--';
            const v3 = eq.padrao_3_venc ? new Date(eq.padrao_3_venc).toLocaleDateString('pt-BR') : '--';

            csv += [
                eq.mac,
                eq.tipo || '--',
                eq.nome || '--',
                eq.local_instalacao || '--',
                isOnline,
                eq.unidade_nome || '--',
                eq.setor_nome || '--',
                eq.modelo || '--',
                eq.numero_serie || '--',
                eq.motorista || '--',
                eq.rota || '--',
                eq.numero_certificado || '--',
                venc,
                eq.padrao_1_tipo || '--',
                eq.padrao_1_cert || '--',
                v1,
                eq.padrao_2_tipo || '--',
                eq.padrao_2_cert || '--',
                v2,
                eq.padrao_3_tipo || '--',
                eq.padrao_3_cert || '--',
                v3
            ].map(val => String(val).replace(/;/g, ',')).join(';') + "\n";
        });

        const blob = new Blob(["\ufeff" + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const dataSim = new Date().toLocaleDateString('pt-BR').replace(/\//g, '.');
        link.href = url;
        link.download = `Inventario_Ativos_${dataSim}.csv`;
        link.click();
        ToastComponent.show("Inventário exportado!", "success");
    }

    container.addEventListener('change', (e) => {
        if (e.target.id === 'selectFiltroUnidade') {
            const val = e.target.value;
            if (val === 'todos' || val === '') { filtroAtivo = 'todos'; unidadeFiltro = ''; }
            else if (val === 'sem_unidade') { filtroAtivo = 'sem_unidade'; unidadeFiltro = ''; }
            else { filtroAtivo = 'unidade'; unidadeFiltro = val; }
            renderTabela();
        }
        if (e.target.id === 'checkMaster') {
            if (!isMaster) { e.target.checked = false; return; }
            const visiveis = equipamentosCache.filter(eq => {
                const matchBusca = (eq.mac.toLowerCase().includes(document.getElementById('inputBusca')?.value.toLowerCase() || ''));
                let matchFiltro = true;
                if (filtroAtivo === 'sem_unidade') matchFiltro = !eq.unidade_id;
                else if (unidadeFiltro) matchFiltro = eq.unidade_id === unidadeFiltro;
                return matchBusca && matchFiltro;
            });
            if (e.target.checked) visiveis.forEach(eq => selecionados.add(eq.mac));
            else visiveis.forEach(eq => selecionados.delete(eq.mac));
            renderTabela();
        }
    });

    if (document.getElementById('inputBusca')) document.getElementById('inputBusca').oninput = renderTabela;

    if (document.getElementById('fieldUnidade')) document.getElementById('fieldUnidade').onchange = (e) => {
        const selectSetor = document.getElementById('fieldSetor');
        if (!selectSetor) return;
        const uniId = e.target.value;
        if (!uniId) { selectSetor.innerHTML = '<option value="">Nenhum / Geral</option>'; selectSetor.disabled = true; return; }
        selectSetor.disabled = false;
        const filtrados = setoresGlobais.filter(s => s.unidade_id === uniId);
        selectSetor.innerHTML = '<option value="">Nenhum / Geral</option>' + filtrados.map(s => `<option value="${s.id}">${s.nome_setor}</option>`).join('');
    };

    document.getElementById('formConfig').onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnSalvarEq');
        btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Gravando...';
        const macs = document.getElementById('fieldMacs').value.split(',');
        const payload = {
            unidade_id: document.getElementById('fieldUnidade').value || null,
            setor_id: document.getElementById('fieldSetor').value || null,
            modelo: document.getElementById('fieldModelo').value,
            numero_certificado: document.getElementById('fieldCertificado').value,
            data_venc_cal: document.getElementById('fieldVencimento').value || null,
            padrao_1_cert: document.getElementById('fieldP1Cert').value,
            padrao_1_venc: document.getElementById('fieldP1Venc').value || null,
            padrao_1_tipo: document.getElementById('fieldP1Tipo').value,
            padrao_2_cert: document.getElementById('fieldP2Cert').value,
            padrao_2_venc: document.getElementById('fieldP2Venc').value || null,
            padrao_2_tipo: document.getElementById('fieldP2Tipo').value,
            padrao_3_cert: document.getElementById('fieldP3Cert').value,
            padrao_3_venc: document.getElementById('fieldP3Venc').value || null,
            padrao_3_tipo: document.getElementById('fieldP3Tipo').value,
            tipo: document.getElementById('fieldTipo').value,
            motorista: document.getElementById('fieldMotorista').value,
            rota: document.getElementById('fieldRota').value,
            local_instalacao: document.getElementById('fieldLocalInstalacao')?.value || null
        };

        // Regra: Se a data de vencimento estiver sendo alterada e salva (presume-se nova calibração), limpa providências pendentes.
        if (payload.data_venc_cal && macs.length === 1) {
            const eqAnterior = equipamentosCache.find(x => x.mac === macs[0]);
            if (eqAnterior && eqAnterior.data_venc_cal !== payload.data_venc_cal) {
                payload.calibracao_providencia = null;
                payload.calibracao_responsavel = null;
                payload.calibracao_data_agendada = null;
                payload.calibracao_observacao = null;
                payload.calibracao_ultimo_alerta_ts = null; // Reseta alertas de email para a nova data
            }
        }

        try {
            const filesToUpload = [
                { el: 'fieldPdf', key: 'pdf_calibracao_url', prefix: 'CERT' },
                { el: 'fieldPdfP1', key: 'pdf_padrao_1_url', prefix: 'PAD1' },
                { el: 'fieldPdfP2', key: 'pdf_padrao_2_url', prefix: 'PAD2' },
                { el: 'fieldPdfP3', key: 'pdf_padrao_3_url', prefix: 'PAD3' }
            ];
            for (const item of filesToUpload) {
                const input = document.getElementById(item.el);
                if (input && input.files && input.files[0]) payload[item.key] = await DataService.uploadArquivo(macs[0], input.files[0], item.prefix);
            }
            if (macs.length === 1) { payload.nome = document.getElementById('fieldNome').value; payload.numero_serie = document.getElementById('fieldSerie').value; }
            const { error } = (macs.length > 1) ? await DataService.salvarMassa(macs, payload) : await DataService.salvarConfig(macs[0], payload);
            if (!error) { ToastComponent.show("Sincronizado!", "success"); document.getElementById('modalConfig').classList.add('hidden'); selecionados.clear(); carregar(); }
        } catch (err) { ToastComponent.show("Erro ao salvar", "error"); }
        finally { btn.disabled = false; btn.innerHTML = "Salvar"; }
    };

    carregar();
}
