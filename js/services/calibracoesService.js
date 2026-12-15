import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

let cacheEqs = [];
let cacheUnidades = [];
let cacheSetores = [];
let filtroAtual = 'todos'; // todos, vencidos, d30, d60, d90, ok, sem_data

export async function renderCalibracoesView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

    if (!isMaster) {
        container.innerHTML = `<div class="p-20 text-center text-red-500 font-bold uppercase tracking-widest">Acesso restrito ao Administrador Master.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 gap-4">
                <div>
                    <h3 class="text-xl font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-scale-balanced text-blue-600 mr-3 text-sm"></i> Gestão de Calibrações
                    </h3>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Controle de Vencimentos e Certificados</p>
                </div>
                <button id="btnExportarCalibracoesCSV" class="bg-white border border-emerald-100 hover:bg-emerald-50 text-emerald-600 font-bold px-6 py-2.5 rounded-xl text-[10px] uppercase tracking-widest transition flex items-center shadow-sm cursor-pointer">
                    <i class="fa-solid fa-file-csv mr-2"></i> Exportar CSV
                </button>
            </div>

            <!-- CARDS DE RESUMO (Clicáveis) -->
            <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4" id="resumoCards">
                <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition" data-filter="todos">
                    <span class="text-xl font-black text-slate-800" id="cardTotal">0</span>
                    <span class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Todos</span>
                </div>
                <div class="bg-red-50 p-5 rounded-2xl border border-red-100 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:border-red-400 transition" data-filter="vencidos">
                    <span class="text-xl font-black text-red-600" id="cardVencidos">0</span>
                    <span class="text-[9px] font-bold text-red-500 uppercase tracking-widest mt-1 text-center">Vencidos<br>(Atrasados)</span>
                </div>
                <div class="bg-orange-50 p-5 rounded-2xl border border-orange-100 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:border-orange-400 transition" data-filter="d30">
                    <span class="text-xl font-black text-orange-600" id="cardD30">0</span>
                    <span class="text-[9px] font-bold text-orange-500 uppercase tracking-widest mt-1 text-center">Vence em<br>até 30 Dias</span>
                </div>
                <div class="bg-amber-50 p-5 rounded-2xl border border-amber-100 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:border-amber-400 transition" data-filter="d60">
                    <span class="text-xl font-black text-amber-600" id="cardD60">0</span>
                    <span class="text-[9px] font-bold text-amber-500 uppercase tracking-widest mt-1 text-center">Vence em<br>31 a 60 Dias</span>
                </div>
                <div class="bg-blue-50 p-5 rounded-2xl border border-blue-100 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition" data-filter="d90">
                    <span class="text-xl font-black text-blue-600" id="cardD90">0</span>
                    <span class="text-[9px] font-bold text-blue-500 uppercase tracking-widest mt-1 text-center">Vence em<br>61 a 90 Dias</span>
                </div>
                <div class="bg-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-sm flex flex-col items-center justify-center cursor-pointer hover:border-emerald-400 transition" data-filter="ok">
                    <span class="text-xl font-black text-emerald-600" id="cardOK">0</span>
                    <span class="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mt-1 text-center">Em Dia<br>(> 90 dias)</span>
                </div>
            </div>

            <!-- TABELA COM PESQUISA E FILTROS -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4">
                    <div class="flex items-center gap-3">
                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-4">Listagem de Equipamentos</span>
                        <span id="filtroLabel" class="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-[9px] font-bold uppercase hidden">Filtrado</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <div class="relative flex-1 min-w-[200px]">
                            <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                            <input type="text" id="filtroCalBusca" placeholder="Pesquisar N/S, nome, cert..." class="w-full pl-8 pr-4 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-600/5 outline-none font-semibold text-slate-600 transition-all">
                        </div>
                        <select id="filtroCalUnidade" class="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-600 outline-none cursor-pointer">
                            <option value="">Todas as Unidades</option>
                        </select>
                        <select id="filtroCalCert" class="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-600 outline-none cursor-pointer">
                            <option value="">PDF: Todos</option>
                            <option value="com">Com PDF</option>
                            <option value="sem">Sem PDF</option>
                        </select>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse" id="tableCal">
                        <thead>
                            <tr class="bg-slate-800 text-white font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-5 pl-8 border-b border-slate-700">Equipamento</th>
                                <th class="p-5 border-b border-slate-700">Unidade / Setor</th>
                                <th class="p-5 border-b border-slate-700">Certificado</th>
                                <th class="p-5 border-b border-slate-700 text-center">Vencimento</th>
                                <th class="p-5 border-b border-slate-700 text-center">Dias Restantes</th>
                                <th class="p-5 border-b border-slate-700 text-center">Providência</th>
                                <th class="p-5 pr-8 text-right border-b border-slate-700">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyCalibracoes" class="divide-y divide-slate-100 text-slate-600 font-medium bg-white"></tbody>
                    </table>
                </div>
            </div>

            <!-- SEÇÃO DE PADRÕES (RASTREABILIDADE) -->
            <div class="border-t-2 border-slate-200/60 pt-10 mt-10">
                <h4 class="text-[10px] font-bold text-slate-400 uppercase mb-6 tracking-[0.3em] flex items-center gap-4">Padrões de Calibração (Rastreabilidade) <span class="h-px bg-slate-200 flex-1"></span></h4>
                <div class="overflow-x-auto bg-white rounded-2xl shadow-sm border border-slate-100">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-emerald-50 text-emerald-700 font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-4 pl-8 border-b border-emerald-100">Ativo Base</th>
                                <th class="p-4 border-b border-emerald-100">Padrão 1</th>
                                <th class="p-4 border-b border-emerald-100">Padrão 2</th>
                                <th class="p-4 border-b border-emerald-100">Padrão 3</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyPadroes" class="divide-y divide-slate-100 text-[10px] font-medium"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL DE PROVIDÊNCIA -->
        <div id="modalProvidencia" class="hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700">
                    <h3 class="font-bold text-sm uppercase tracking-widest text-orange-400">Registrar Providência de Calibração</h3>
                    <button type="button" id="closeModalProv" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                </div>
                <form id="formProv" class="p-8 space-y-5">
                    <input type="hidden" id="provMac">
                    <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-4">
                        <p class="text-xs font-bold text-slate-800" id="provEqName">Equipamento</p>
                        <p class="text-[9px] font-bold text-slate-400 uppercase" id="provEqInfo">MAC / SÉRIE</p>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Ação / Tipo de Providência</label>
                        <select id="provTipo" required class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:ring-2 focus:ring-orange-500/20">
                            <option value="">Selecione...</option>
                            <option value="Retirar do cliente">Retirar do cliente</option>
                            <option value="Calibrar no local">Calibrar no local</option>
                            <option value="Trocar por reserva">Trocar por reserva</option>
                            <option value="Aguardando certificado">Aguardando certificado (Já calibrado)</option>
                        </select>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Responsável pela Ação</label>
                            <input type="text" id="provResp" required class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Data Agendada</label>
                            <input type="date" id="provData" required class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Observação Curta</label>
                        <textarea id="provObs" maxlength="150" class="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none resize-none h-20" placeholder="Detalhes (Opcional)..."></textarea>
                    </div>
                    <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <button type="button" id="btnCancelProv" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px] hover:text-slate-600 cursor-pointer">Cancelar</button>
                        <button type="submit" id="btnSalvarProv" class="px-8 py-2.5 bg-orange-500 text-white font-bold rounded-xl uppercase text-[10px] shadow-lg hover:bg-orange-600 transition cursor-pointer">Gravar Providência</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    carregarDados();

    // Filtros
    document.getElementById('filtroCalBusca').oninput = renderTabelas;
    document.getElementById('filtroCalUnidade').onchange = renderTabelas;
    document.getElementById('filtroCalCert').onchange = renderTabelas;

    // Cards Filtro
    document.querySelectorAll('#resumoCards > div').forEach(card => {
        card.onclick = () => {
            document.querySelectorAll('#resumoCards > div').forEach(c => c.classList.remove('ring-2', 'ring-offset-2', 'ring-slate-400'));
            card.classList.add('ring-2', 'ring-offset-2', 'ring-slate-400');
            filtroAtual = card.dataset.filter;

            const flabel = document.getElementById('filtroLabel');
            if (filtroAtual === 'todos') {
                flabel.classList.add('hidden');
            } else {
                flabel.classList.remove('hidden');
                flabel.innerText = `Filtro: ${card.querySelector('span:last-child').innerText.replace('<br>', ' ')}`;
            }
            renderTabelas();
        };
    });

    // Exportar CSV
    document.getElementById('btnExportarCalibracoesCSV').onclick = exportarCSV;

    // Modal Events
    document.getElementById('closeModalProv').onclick = () => document.getElementById('modalProvidencia').classList.add('hidden');
    document.getElementById('btnCancelProv').onclick = () => document.getElementById('modalProvidencia').classList.add('hidden');
    document.getElementById('formProv').onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnSalvarProv');
        btn.disabled = true; btn.innerHTML = 'Salvando...';

        const mac = document.getElementById('provMac').value;
        const payload = {
            calibracao_providencia: document.getElementById('provTipo').value,
            calibracao_responsavel: document.getElementById('provResp').value,
            calibracao_data_agendada: document.getElementById('provData').value,
            calibracao_observacao: document.getElementById('provObs').value
        };

        try {
            await DataService.salvarConfig(mac, payload);
            ToastComponent.show("Providência gravada com sucesso!", "success");
            document.getElementById('modalProvidencia').classList.add('hidden');
            await carregarDados(); // Recarrega para atualizar cache local
        } catch(err) {
            console.error(err);
            ToastComponent.show("Erro ao gravar providência", "error");
        } finally {
            btn.disabled = false; btn.innerHTML = 'Gravar Providência';
        }
    };
}

async function carregarDados() {
    try {
        const [eqs, unidades, setores] = await Promise.all([
            DataService.buscarPainelCompleto(),
            DataService.buscarUnidades(),
            DataService.buscarSetores()
        ]);
        cacheEqs = eqs;
        cacheUnidades = unidades;
        cacheSetores = setores;

        // Popula Select Unidades
        const sel = document.getElementById('filtroCalUnidade');
        if (sel) {
            const v = sel.value;
            sel.innerHTML = '<option value="">Todas as Unidades</option>' + unidades.map(u => `<option value="${u.id}">${u.nome_unidade}</option>`).join('');
            sel.value = v;
        }

        calcularERenderizar();
    } catch (e) { console.error("Erro calibrações:", e); }
}

function processarDatas(eq) {
    let diasDiff = null;
    let status = 'sem_data'; // sem_data, vencido, d30, d60, d90, ok

    if (eq.data_venc_cal) {
        // Usa hora local 00:00 para comparar
        const hoje = new Date();
        hoje.setHours(0,0,0,0);

        // Trata data que vem do banco (YYYY-MM-DD)
        const partes = eq.data_venc_cal.split('-');
        const dataVenc = new Date(partes[0], partes[1] - 1, partes[2]);
        dataVenc.setHours(0,0,0,0);

        const diffTime = dataVenc - hoje;
        diasDiff = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diasDiff < 0) status = 'vencido';
        else if (diasDiff === 0) status = 'vencido'; // Hoje conta como 0, consideramos prioridade máxima (vence hoje = tratar como vencido/urgente)
        else if (diasDiff <= 30) status = 'd30';
        else if (diasDiff <= 60) status = 'd60';
        else if (diasDiff <= 90) status = 'd90';
        else status = 'ok';
    }

    return { diasDiff, status };
}

function calcularERenderizar() {
    let totals = { todos: cacheEqs.length, vencidos: 0, d30: 0, d60: 0, d90: 0, ok: 0, sem_data: 0 };

    cacheEqs.forEach(eq => {
        const { status } = processarDatas(eq);
        totals[status]++;
        eq._cal_status = status; // cache local
    });

    document.getElementById('cardTotal').innerText = totals.todos;
    document.getElementById('cardVencidos').innerText = totals.vencidos;
    document.getElementById('cardD30').innerText = totals.d30;
    document.getElementById('cardD60').innerText = totals.d60;
    document.getElementById('cardD90').innerText = totals.d90;
    document.getElementById('cardOK').innerText = totals.ok;

    // Atualiza Menu Badge Master
    const badge = document.getElementById('badgeCalibracoesMenu');
    if (badge) {
        const criticos = totals.vencidos + totals.d30;
        if (criticos > 0) {
            badge.innerText = criticos;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    }

    renderTabelas();
}

function getStatusUI(status, diasDiff) {
    switch (status) {
        case 'vencido': return { class: 'bg-red-50 text-red-600 border-red-200', text: diasDiff === 0 ? 'Vence Hoje' : 'Vencido' };
        case 'd30': return { class: 'bg-orange-50 text-orange-600 border-orange-200', text: '< 30 Dias' };
        case 'd60': return { class: 'bg-amber-50 text-amber-600 border-amber-200', text: '< 60 Dias' };
        case 'd90': return { class: 'bg-blue-50 text-blue-600 border-blue-200', text: '< 90 Dias' };
        case 'ok': return { class: 'bg-emerald-50 text-emerald-600 border-emerald-200', text: 'Em Dia' };
        default: return { class: 'bg-slate-100 text-slate-500 border-slate-200', text: 'Sem Data' };
    }
}

function renderTabelas() {
    const tbodyCal = document.getElementById('tbodyCalibracoes');
    const tbodyPad = document.getElementById('tbodyPadroes');
    if (!tbodyCal) return;

    const busca = document.getElementById('filtroCalBusca').value.toLowerCase();
    const uni = document.getElementById('filtroCalUnidade').value;
    const certPDF = document.getElementById('filtroCalCert').value;

    let processados = cacheEqs.map(eq => {
        const { diasDiff, status } = processarDatas(eq);
        return { ...eq, diasDiff, calStatus: status };
    });

    // Ordenação: Sem data vai pro final. Vencidos primeiro, depois ordenados do menor pro maior.
    processados.sort((a, b) => {
        if (a.calStatus === 'sem_data' && b.calStatus !== 'sem_data') return 1;
        if (a.calStatus !== 'sem_data' && b.calStatus === 'sem_data') return -1;
        if (a.calStatus === 'sem_data' && b.calStatus === 'sem_data') return 0;
        return a.diasDiff - b.diasDiff;
    });

    let filtrados = processados.filter(eq => {
        if (filtroAtual !== 'todos' && eq.calStatus !== filtroAtual) return false;
        if (uni && eq.unidade_id !== uni) return false;

        if (certPDF === 'com' && !eq.pdf_calibracao_url) return false;
        if (certPDF === 'sem' && eq.pdf_calibracao_url) return false;

        if (busca) {
            const matchNome = (eq.nome || '').toLowerCase().includes(busca);
            const matchSerie = (eq.numero_serie || '').toLowerCase().includes(busca);
            const matchCert = (eq.numero_certificado || '').toLowerCase().includes(busca);
            if (!matchNome && !matchSerie && !matchCert) return false;
        }
        return true;
    });

    // 1. Tabela Principal
    if (filtrados.length === 0) {
        tbodyCal.innerHTML = `<tr><td colspan="7" class="p-10 text-center text-slate-400 italic">Nenhum equipamento filtrado.</td></tr>`;
    } else {
        tbodyCal.innerHTML = filtrados.map(eq => {
            const ui = getStatusUI(eq.calStatus, eq.diasDiff);
            const vStr = eq.data_venc_cal ? new Date(eq.data_venc_cal+'T12:00:00').toLocaleDateString('pt-BR') : '--';
            const diffStr = eq.calStatus === 'sem_data' ? '--' : (eq.diasDiff === 0 ? '0 dias' : (eq.diasDiff < 0 ? `-${Math.abs(eq.diasDiff)} dias` : `${eq.diasDiff} dias`));

            const pdfBtn = eq.pdf_calibracao_url
                ? `<a href="${eq.pdf_calibracao_url}" target="_blank" class="text-blue-500 hover:text-blue-700 transition px-1" title="Ver Certificado PDF"><i class="fa-solid fa-file-pdf"></i></a>`
                : `<span class="text-slate-300 px-1" title="Sem PDF"><i class="fa-solid fa-file-pdf"></i></span>`;

            let provHtml = '--';
            if (eq.calibracao_providencia) {
                provHtml = `
                    <div class="text-[9px] text-orange-600 bg-orange-50 px-2 py-1 rounded-lg border border-orange-100 max-w-[150px]">
                        <p class="font-bold uppercase truncate" title="${eq.calibracao_providencia}">${eq.calibracao_providencia}</p>
                        <p class="text-orange-500 font-medium truncate" title="${eq.calibracao_responsavel || ''}">${eq.calibracao_responsavel || ''}</p>
                    </div>`;
            }

            return `
                <tr class="hover:bg-slate-50 transition border-b border-slate-50 last:border-0">
                    <td class="p-5 pl-8">
                        <p class="font-black text-slate-800 text-[11px] uppercase">${eq.nome || 'SEM NOME'}</p>
                        <p class="text-[9px] text-slate-500 font-semibold tracking-widest uppercase">${eq.tipo || '--'} | S/N: ${eq.numero_serie || '--'}</p>
                    </td>
                    <td class="p-5">
                        <p class="font-bold text-slate-700 text-[10px] uppercase">${eq.unidade_nome || '--'}</p>
                        <p class="text-[9px] text-slate-400 font-semibold uppercase">${eq.setor_nome || 'GERAL'}</p>
                    </td>
                    <td class="p-5">
                        <span class="font-bold text-slate-700 text-[10px]">${eq.numero_certificado || '--'}</span>
                    </td>
                    <td class="p-5 text-center font-bold text-slate-800 text-[11px]">
                        ${vStr}
                    </td>
                    <td class="p-5 text-center">
                        <span class="text-[10px] font-black ${eq.diasDiff <= 0 ? 'text-red-500' : 'text-slate-600'}">${diffStr}</span>
                    </td>
                    <td class="p-5">
                        ${provHtml}
                    </td>
                    <td class="p-5 pr-8 text-right space-x-2">
                        ${pdfBtn}
                        <button type="button" class="btn-prov-cal text-orange-400 hover:text-orange-600 transition px-1 cursor-pointer" data-mac="${eq.mac}" title="Registrar Providência"><i class="fa-solid fa-triangle-exclamation"></i></button>
                        <button type="button" class="text-slate-300 hover:text-blue-500 transition px-1 cursor-pointer" onclick="window.location.hash='#/equipamentos'" title="Editar Cadastro (Vá para a aba Equipamentos)"><i class="fa-solid fa-sliders"></i></button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // 2. Tabela Padrões (Mesmos filtros)
    const padroesMapeados = filtrados.filter(eq => eq.padrao_1_cert || eq.padrao_2_cert || eq.padrao_3_cert);
    if (padroesMapeados.length === 0) {
        tbodyPad.innerHTML = `<tr><td colspan="4" class="p-6 text-center text-slate-400 italic">Nenhum padrão vinculado aos equipamentos exibidos.</td></tr>`;
    } else {
        const renderPadrao = (tipo, cert, venc) => {
            if (!cert && !tipo && !venc) return '--';

            let statusBadge = '';
            if (venc) {
                const hoje = new Date(); hoje.setHours(0,0,0,0);
                const p = venc.split('-');
                const dv = new Date(p[0], p[1]-1, p[2]); dv.setHours(0,0,0,0);
                const diff = Math.ceil((dv - hoje)/(1000*60*60*24));
                if (diff <= 0) statusBadge = '<span class="px-1.5 py-0.5 bg-red-100 text-red-700 rounded ml-1 uppercase text-[8px] font-black">Vencido</span>';
                else if (diff <= 30) statusBadge = '<span class="px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded ml-1 uppercase text-[8px] font-black"><30D</span>';
            }
            return `
                <p class="font-bold text-slate-700 truncate max-w-[120px]" title="${tipo || ''}">${tipo || '--'}</p>
                <p class="text-[9px] text-slate-500">Cert: <span class="font-semibold">${cert || '--'}</span></p>
                <p class="text-[9px] text-[#00a4a6] font-bold">Venc: ${venc ? new Date(venc+'T12:00:00').toLocaleDateString('pt-BR') : '--'} ${statusBadge}</p>
            `;
        };

        tbodyPad.innerHTML = padroesMapeados.map(eq => `
            <tr class="hover:bg-slate-50 transition border-b border-slate-50 last:border-0">
                <td class="p-4 pl-8">
                    <p class="font-black text-slate-800 text-[10px] uppercase">${eq.nome || 'SEM NOME'}</p>
                    <p class="text-[8px] text-slate-400 font-semibold uppercase">MAC: ${eq.mac}</p>
                </td>
                <td class="p-4">${renderPadrao(eq.padrao_1_tipo, eq.padrao_1_cert, eq.padrao_1_venc)}</td>
                <td class="p-4">${renderPadrao(eq.padrao_2_tipo, eq.padrao_2_cert, eq.padrao_2_venc)}</td>
                <td class="p-4">${renderPadrao(eq.padrao_3_tipo, eq.padrao_3_cert, eq.padrao_3_venc)}</td>
            </tr>
        `).join('');
    }

    // Bind botões
    document.querySelectorAll('.btn-prov-cal').forEach(btn => {
        btn.onclick = () => {
            const mac = btn.dataset.mac;
            const eq = cacheEqs.find(e => e.mac === mac);
            if (!eq) return;

            document.getElementById('provMac').value = mac;
            document.getElementById('provEqName').innerText = eq.nome || 'Sem Nome';
            document.getElementById('provEqInfo').innerText = `MAC: ${eq.mac} | Série: ${eq.numero_serie || '--'}`;

            // Preenche se já existir
            document.getElementById('provTipo').value = eq.calibracao_providencia || '';
            document.getElementById('provResp').value = eq.calibracao_responsavel || '';
            document.getElementById('provData').value = eq.calibracao_data_agendada || '';
            document.getElementById('provObs').value = eq.calibracao_observacao || '';

            document.getElementById('modalProvidencia').classList.remove('hidden');
        };
    });
}

function exportarCSV() {
    const tbodyCal = document.getElementById('tbodyCalibracoes');
    if (!tbodyCal || !tbodyCal.querySelector('tr')) return;

    // Pega o mesmo filtro atual
    const busca = document.getElementById('filtroCalBusca').value.toLowerCase();
    const uni = document.getElementById('filtroCalUnidade').value;
    const certPDF = document.getElementById('filtroCalCert').value;

    let filtrados = cacheEqs.filter(eq => {
        const status = eq._cal_status;
        if (filtroAtual !== 'todos' && status !== filtroAtual) return false;
        if (uni && eq.unidade_id !== uni) return false;
        if (certPDF === 'com' && !eq.pdf_calibracao_url) return false;
        if (certPDF === 'sem' && eq.pdf_calibracao_url) return false;
        if (busca) {
            const matchNome = (eq.nome || '').toLowerCase().includes(busca);
            const matchSerie = (eq.numero_serie || '').toLowerCase().includes(busca);
            const matchCert = (eq.numero_certificado || '').toLowerCase().includes(busca);
            if (!matchNome && !matchSerie && !matchCert) return false;
        }
        return true;
    });

    let csvContent = "Status;Equipamento;Tipo;Modelo;Série;Unidade;Setor;Certificado;Vencimento;Providencia;Resp;Data Agendada\n";

    filtrados.forEach(eq => {
        const { diasDiff, status } = processarDatas(eq);
        const stUi = getStatusUI(status, diasDiff).text;
        const vStr = eq.data_venc_cal ? new Date(eq.data_venc_cal+'T12:00:00').toLocaleDateString('pt-BR') : '--';

        csvContent += `${stUi};${(eq.nome||'').replace(/;/g,',')};${(eq.tipo||'').replace(/;/g,',')};${(eq.modelo||'').replace(/;/g,',')};${(eq.numero_serie||'').replace(/;/g,',')};${(eq.unidade_nome||'').replace(/;/g,',')};${(eq.setor_nome||'Geral').replace(/;/g,',')};${(eq.numero_certificado||'').replace(/;/g,',')};${vStr};${(eq.calibracao_providencia||'').replace(/;/g,',')};${(eq.calibracao_responsavel||'').replace(/;/g,',')};${(eq.calibracao_data_agendada ? new Date(eq.calibracao_data_agendada+'T12:00:00').toLocaleDateString('pt-BR') : '')}\n`;
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `controle_calibracoes_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
