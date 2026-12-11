// js/services/relatoriosService.js - Auditoria Master v2026.FINAL.INTEGRITY.FIXED
import { DataService } from '../api.js';
import { PDFGenerator } from './pdfGenerator.js';
import { ToastComponent } from '../components/toastComponent.js';

export async function renderRelatoriosView(containerId, macPreSelecionado = null) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const d = new Date();
    const hoje = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

    let dataInicioDefault = hoje;

    let configAlarme = { temp_min: 2.0, temp_max: 8.0 };
    let eqAtual = null;
    let modoTodos = false;

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                    <h3 class="text-xl font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-clipboard-check text-blue-600 mr-3 text-sm"></i> Auditoria de Conformidade
                    </h3>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Relatório técnico de rastreabilidade</p>
                </div>
                <div class="flex flex-wrap gap-2">
                    <button id="btnExportarExcel" class="px-5 py-2.5 bg-white text-emerald-600 font-bold rounded-xl text-[10px] uppercase border border-emerald-100 cursor-pointer shadow-sm hover:bg-emerald-50 transition"><i class="fa-solid fa-file-csv mr-1.5"></i> CSV</button>
                    <button id="btnImprimirREQ" class="px-5 py-2.5 bg-slate-800 text-white font-bold rounded-xl text-[10px] uppercase hover:bg-black transition shadow-lg cursor-pointer"><i class="fa-solid fa-file-contract mr-1.5 text-[#00a4a6]"></i> TRACKER CT</button>
                    <button id="btnImprimirPDF" class="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-[10px] uppercase hover:bg-blue-700 transition shadow-lg cursor-pointer"><i class="fa-solid fa-print mr-1.5"></i> Imprimir Laudo</button>
                </div>
            </div>

            <!-- FILTROS -->
            <div class="bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6">
                <!-- ATALHO RÁPIDO DE PERÍODO -->
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
                    <span class="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <i class="fa-solid fa-clock-rotate-left text-blue-600"></i> Atalho Rápido de Período:
                    </span>
                    <div class="bg-white p-1 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-1">
                        <button class="btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition" data-h="12">12H</button>
                        <button class="btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition" data-h="24">24H</button>
                        <button class="btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition" data-h="48">48H</button>
                        <button class="btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition" data-h="168">7D</button>
                        <button class="btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition" data-h="360">15D</button>
                        <button class="btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition" data-h="720">30D</button>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-5 gap-6 items-end">
                    <div class="md:col-span-1">
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 tracking-wider">Equipamento</label>
                        <select id="selectRelatorioMac" class="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-blue-600/5">
                            <option value="">Selecione um ativo...</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2">Início</label>
                        <div class="flex gap-2">
                            <input type="date" id="relDataInicio" value="${dataInicioDefault}" max="${hoje}" class="w-2/3 px-4 py-3 bg-white border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs">
                            <input type="time" id="relHoraInicio" value="00:00" class="w-1/3 px-2 py-3 bg-white border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs">
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2">Fim</label>
                        <div class="flex gap-2">
                            <input type="date" id="relDataFim" value="${hoje}" max="${hoje}" class="w-2/3 px-4 py-3 bg-white border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs">
                            <input type="time" id="relHoraFim" value="23:59" class="w-1/3 px-2 py-3 bg-white border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs">
                        </div>
                    </div>
                    <div class="md:col-span-2">
                        <button id="btnFiltrarRelatorio" class="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl text-[10px] uppercase shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition"><i class="fa-solid fa-magnifying-glass mr-2"></i> Processar Auditoria</button>
                    </div>
                </div>
            </div>

            <!-- BLOCO 2: RASTREABILIDADE E IDENTIFICAÇÃO -->
            <div id="blocoTecnico" class="hidden bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm animate-slideUp space-y-8">
                <div>
                    <h4 class="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-[0.2em] flex items-center"><i class="fa-solid fa-microchip text-blue-600 mr-2"></i> Identificação do Ativo</h4>
                    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p class="text-[8px] font-bold text-slate-400 uppercase">Tipo de Ativo</p><p id="tecTipo" class="text-xs font-bold text-slate-800 mt-1">--</p></div>
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p class="text-[8px] font-bold text-slate-400 uppercase">Etiqueta</p><p id="tecNome" class="text-xs font-bold text-slate-800 mt-1">--</p></div>
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p class="text-[8px] font-bold text-slate-400 uppercase">Nº de Série</p><p id="tecSerie" class="text-xs font-bold text-slate-800 mt-1">--</p></div>
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p class="text-[8px] font-bold text-slate-400 uppercase">Setor</p><p id="tecSetor" class="text-xs font-bold text-blue-600 mt-1 uppercase">--</p></div>
                    </div>
                </div>

                <div>
                    <h4 class="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-[0.2em] flex items-center"><i class="fa-solid fa-certificate text-blue-600 mr-2"></i> Rastreabilidade de Calibração</h4>
                    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p class="text-[8px] font-bold text-slate-400 uppercase">Certificado Ativo</p><p id="tecCert" class="text-xs font-bold text-slate-800 mt-1">--</p><p id="tecVenc" class="text-[9px] font-bold text-blue-600 mt-0.5">Venc: --</p></div>
                        <div class="bg-emerald-50/30 p-4 rounded-2xl border border-emerald-100"><p class="text-[8px] font-bold text-emerald-600 uppercase">Padrão 01</p><p id="tecP1Nome" class="text-xs font-bold text-slate-800 mt-1 truncate">--</p><p id="tecP1Cert" class="text-[9px] font-bold text-slate-500 mt-0.5">Cert: --</p></div>
                        <div class="bg-emerald-50/30 p-4 rounded-2xl border border-emerald-100"><p class="text-[8px] font-bold text-emerald-600 uppercase">Padrão 02</p><p id="tecP2Nome" class="text-xs font-bold text-slate-800 mt-1 truncate">--</p><p id="tecP2Cert" class="text-[9px] font-bold text-slate-500 mt-0.5">Cert: --</p></div>
                        <div class="bg-emerald-50/30 p-4 rounded-2xl border border-emerald-100"><p class="text-[8px] font-bold text-emerald-600 uppercase">Padrão 03</p><p id="tecP3Nome" class="text-xs font-bold text-slate-800 mt-1 truncate">--</p><p id="tecP3Cert" class="text-[9px] font-bold text-slate-500 mt-0.5">Cert: --</p></div>
                    </div>
                </div>
            </div>

            <!-- TABELA DE REGISTROS -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                    <h4 class="text-xs font-bold text-slate-400 uppercase tracking-widest">Logs de Monitoramento</h4>
                    <div class="flex items-center gap-4">
                        <span id="rangeAlarme" class="text-[10px] font-bold text-slate-400 uppercase bg-white px-3 py-1 rounded-full border border-slate-100 shadow-sm">Range: --</span>
                        <span id="contadorRegistros" class="px-3 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-bold text-slate-500 shadow-sm">0 Pontos</span>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-blue-600 text-white font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-5 pl-8 border-b border-blue-700">Data / Hora</th>
                                <th class="p-5 border-b border-blue-700">Temperatura</th>
                                <th class="p-5 border-b border-blue-700 text-center">Umidade</th>
                                <th class="p-5 border-b border-blue-700 text-center">Status</th>
                                <th class="p-5 border-b border-blue-700 text-center">Justificativa</th>
                                <th class="p-5 border-b border-blue-700 text-center">Responsável</th>
                                <th class="p-5 border-b border-blue-700 text-center">Data/Hora Conferência</th>
                                <th class="p-5 pr-8 border-b border-blue-700 text-center">Conferência ANVISA</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaRelatorioCorpo" class="divide-y divide-slate-100 text-slate-600 font-medium bg-white">
                            <tr><td colspan="8" class="p-20 text-center text-slate-300 italic uppercase text-[10px]">Aguardando processamento...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- OPÇÕES RÁPIDAS DE JUSTIFICATIVA (DATALIST) PADRÃO CAP / ANVISA -->
            <datalist id="listaOpcoesJustificativa">
                <option value="AC-01 - Abertura Prolongada de Porta"></option>
                <option value="AC-02 - Ciclo de Degelo Automático / Programado"></option>
                <option value="AC-03 - Abastecimento / Carga de Insumos (Reposição)"></option>
                <option value="AC-04 - Queda de Energia / Interrupção Elétrica"></option>
                <option value="AC-05 - Manutenção Preventiva / Corretiva ou Calibração"></option>
                <option value="AC-06 - Oscilação Térmica do Compressor / Termostato"></option>
                <option value="AC-07 - Acondicionamento Prévio Fora de Faixa"></option>
                <option value="AC-08 - Outros (Ocorrência Manual / Descritiva)"></option>
            </datalist>
        </div>
    `;

    let dadosCache = [];

    async function carregarListaEConfig() {
        try {
            const [eqs, config] = await Promise.all([DataService.buscarPainelCompleto(), DataService.buscarConfigAlarmes()]);
            if (config) configAlarme = config;
            const select = document.getElementById('selectRelatorioMac');
            if (select) {
                const unidadesUnicas = [...new Set(eqs.map(e => e.unidade_nome || 'Sem Unidade'))].sort();
                let options = '<option value="">Selecione um ativo...</option>' +
                '<option value="TODOS" class="font-black text-blue-600 bg-blue-50">-- TODOS OS ATIVOS --</option>';

                unidadesUnicas.forEach(uniNome => {
                    const eqsDaUni = eqs.filter(e => (e.unidade_nome || 'Sem Unidade') === uniNome);
                    options += `<optgroup label="${uniNome}">`;
                    eqsDaUni.forEach(e => {
                        const label = `${e.tipo || 'ATIVO'} - ${e.nome_exibicao} (SÉRIE: ${e.numero_serie || 'N/I'})`;
                        options += `<option value="${e.mac}" ${e.mac === macPreSelecionado ? 'selected' : ''}>${label}</option>`;
                    });
                    options += `</optgroup>`;
                });

                select.innerHTML = options;
            }
            if (macPreSelecionado) setTimeout(() => processarFiltro(), 500);
        } catch (e) { console.error(e); }
    }

    function renderizarLinhaTabela(d, min, max) {
        const t = Number(d.temp || 0);
        const h = Number(d.hum || 0);
        const isAlert = t < min || t > max;
        const modeloEquip = d.eq_modelo || eqAtual?.modelo;
        const temUmidade = modeloEquip !== 'T SONDA' && modeloEquip !== 'Padrão Sonda';

        const identify = d.eq_nome ? `<br><span class="text-[8px] text-blue-500 font-black uppercase">${d.eq_nome}</span>` : '';

        const tempHtml = `<span class="font-bold ${isAlert ? 'text-red-600' : 'text-slate-800'} text-[11px]">${t.toFixed(1)}°C</span>`;
        const humHtml = temUmidade
            ? `<span class="font-bold text-slate-800 text-[11px]">${h.toFixed(1)}% HR</span>`
            : `<span class="text-slate-300 text-[10px] font-bold">—</span>`;

        // CAIXA DE TEXTO DE JUSTIFICATIVA COM CAIXA CINZA UNIFORME, TEXTO PRETO E BOTÃO DE VISUALIZAÇÃO (OLHO)
        const justificativaInput = isAlert
            ? `<div class="relative flex items-center gap-1 max-w-[230px]">
                   <input type="text" list="listaOpcoesJustificativa" value="${String(d.justificativa || '').replace(/"/g, '&quot;')}" maxlength="150" placeholder="Escolher ou digitar motivo..." class="input-justificativa-rel px-3 py-1.5 bg-slate-100 border border-slate-300 rounded-xl text-[10px] font-black text-black outline-none focus:ring-2 focus:ring-blue-500/20 w-full text-center cursor-pointer" data-id="${d.id || ''}">
                   <button type="button" class="btn-ver-obs text-blue-500 hover:text-blue-700 text-[11px] px-1 ${d.justificativa ? '' : 'hidden'}" data-obs="${String(d.justificativa || '').replace(/"/g, '&quot;')}" title="Visualizar observação completa"><i class="fa-solid fa-eye"></i></button>
                   <button type="button" class="btn-limpar-just text-red-400 hover:text-red-600 text-[10px] px-1" data-id="${d.id || ''}" title="Apagar justificativa"><i class="fa-solid fa-trash"></i></button>
               </div>`
            : `<span class="text-slate-300 text-[10px] italic">Conforme</span>${d.conferido ? `<button type="button" class="btn-limpar-check text-red-400 hover:text-red-600 text-[10px] px-1 ml-1" data-id="${d.id || ''}" title="Remover conferência"><i class="fa-solid fa-trash"></i></button>` : ''}`;

        const responsavelDisplay = `<span id="respUser_${d.id || ''}" class="text-[10px] font-bold text-slate-700 uppercase">${d.conferido_por || d.justificativa_usuario || '--'}</span>`;

        const dtConfStr = d.conferido_ts ? new Date(Number(d.conferido_ts)).toLocaleString('pt-BR') : '';
        const dataConfDisplay = `<span id="dtConf_${d.id || ''}" class="text-[10px] font-bold text-slate-500">${dtConfStr || '--'}</span>`;

        // BOTÃO DE CONFERÊNCIA / CHECK (ÍCONE DIRETO LIMPO)
        const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
        const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

        let conferenciaBtn = '';
        if (d.conferido) {
            if (isMaster) {
                conferenciaBtn = `<button class="btn-check-alerta text-emerald-500 hover:text-emerald-700 transition cursor-pointer p-1 inline-flex items-center justify-center" data-id="${d.id || ''}" data-status="true" data-alert="${isAlert}" title="Conferido por ${d.conferido_por || 'Operador'} em ${dtConfStr} (Clique para alterar - Acesso Master)"><i class="fa-solid fa-circle-check text-2xl"></i></button>`;
            } else {
                conferenciaBtn = `<span class="text-emerald-600 p-1 inline-flex items-center justify-center cursor-not-allowed" title="Conferido em definitivo por ${d.conferido_por || 'Operador'} em ${dtConfStr}"><i class="fa-solid fa-lock text-xl"></i></span>`;
            }
        } else {
            conferenciaBtn = `<button class="btn-check-alerta text-slate-300 hover:text-emerald-500 transition cursor-pointer p-1 inline-flex items-center justify-center" data-id="${d.id || ''}" data-status="false" data-alert="${isAlert}" title="Clique para conferir a leitura"><i class="fa-regular fa-square-check text-2xl"></i></button>`;
        }

        return `
            <tr class="hover:bg-slate-50 transition">
                <td class="p-5 pl-8 font-bold text-slate-800 text-[11px]">${new Date(Number(d.ts)).toLocaleString('pt-BR')}${identify}</td>
                <td class="p-5">${tempHtml}</td>
                <td class="p-5 text-center">${humHtml}</td>
                <td class="p-5 text-center">
                    <span class="px-2 py-0.5 rounded-lg ${isAlert ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'} text-[9px] font-bold uppercase">
                        ${isAlert ? 'Desvio' : 'OK'}
                    </span>
                </td>
                <td class="p-5 text-center">${justificativaInput}</td>
                <td class="p-5 text-center">${responsavelDisplay}</td>
                <td class="p-5 text-center">${dataConfDisplay}</td>
                <td class="p-5 pr-8 text-center" id="tdBtnCheck_${d.id || ''}">${conferenciaBtn}</td>
            </tr>`;
    }

    async function processarFiltro() {
        const mac = document.getElementById('selectRelatorioMac').value;
        if (!mac) { ToastComponent.show("Selecione um dispositivo", "warning"); return; }
        const dataInicioVal = document.getElementById('relDataInicio').value;
        const dataFimVal = document.getElementById('relDataFim').value;
        const hojeStr = new Date().toISOString().slice(0, 10);
        if (dataFimVal > hojeStr) { ToastComponent.show("Data final não pode ser no futuro", "warning"); return; }
        if (dataInicioVal > dataFimVal) { ToastComponent.show("Data de início deve ser anterior à data final", "warning"); return; }
        const tsInicio = new Date(`${dataInicioVal}T${document.getElementById('relHoraInicio').value}:00`).getTime();
        const tsFim = new Date(`${document.getElementById('relDataFim').value}T${document.getElementById('relHoraFim').value}:59`).getTime();
        const tbody = document.getElementById('tabelaRelatorioCorpo');
        tbody.innerHTML = `<tr><td colspan="4" class="p-20 text-center animate-pulse font-bold text-slate-400 uppercase text-[10px]">Sincronizando auditoria...</td></tr>`;

        try {
            if (mac === 'TODOS') {
                modoTodos = true;
                eqAtual = null;
                document.getElementById('blocoTecnico').classList.add('hidden');
                document.getElementById('rangeAlarme').innerText = 'Range: Múltiplos';

                const eqs = await DataService.buscarPainelCompleto();
                ToastComponent.show(`Processando ${eqs.length} ativos...`, "info");

                const promessas = eqs.map(async (e) => {
                    const historico = await DataService.buscarHistoricoPeriodo(e.mac, tsInicio, tsFim);
                    return historico.map(h => ({
                        ...h,
                        eq_nome: e.nome,
                        eq_tipo: e.tipo,
                        eq_modelo: e.modelo,
                        eq_serie: e.numero_serie,
                        eq_unidade: e.unidade_nome,
                        eq_setor: e.setor_nome,
                        eq_min: e.range_especifico ? Number(e.range_especifico.temp_min) : configAlarme.temp_min,
                        eq_max: e.range_especifico ? Number(e.range_especifico.temp_max) : configAlarme.temp_max
                    }));
                });

                const resultados = await Promise.all(promessas);
                dadosCache = resultados.flat().sort((a, b) => b.ts - a.ts);

                const limitados = dadosCache.slice(0, 5000);
                tbody.innerHTML = limitados.map(d => renderizarLinhaTabela(d, d.eq_min, d.eq_max)).join('');
                if (dadosCache.length > 500) {
                    tbody.innerHTML += `<tr><td colspan="8" class="p-4 text-center bg-slate-50 text-slate-400 font-bold text-[9px] uppercase italic">Visualização limitada aos últimos 500 pontos. O Excel conterá todos os registros.</td></tr>`;
                }
            } else {
                modoTodos = false;
                eqAtual = await DataService.buscarEquipamento(mac);
                if (eqAtual) {
                    document.getElementById('blocoTecnico').classList.remove('hidden');
                    document.getElementById('tecTipo').innerText = eqAtual.tipo || 'NÃO INFORMADO';
                    document.getElementById('tecNome').innerText = eqAtual.nome || 'SEM NOME';
                    document.getElementById('tecSerie').innerText = eqAtual.numero_serie || 'SEM SÉRIE';
                    document.getElementById('tecSetor').innerText = eqAtual.setor_nome || 'GERAL';
                    document.getElementById('tecCert').innerText = eqAtual.numero_certificado || 'NÃO CADASTRADO';
                    document.getElementById('tecVenc').innerText = eqAtual.data_venc_cal ? `Venc: ${new Date(eqAtual.data_venc_cal).toLocaleDateString('pt-BR')}` : 'Venc: PENDENTE';
                    document.getElementById('tecP1Nome').innerText = eqAtual.padrao_1_tipo || '--';
                    document.getElementById('tecP1Cert').innerText = `Cert: ${eqAtual.padrao_1_cert || '--'}`;
                    document.getElementById('tecP2Nome').innerText = eqAtual.padrao_2_tipo || '--';
                    document.getElementById('tecP2Cert').innerText = `Cert: ${eqAtual.padrao_2_cert || '--'}`;
                    document.getElementById('tecP3Nome').innerText = eqAtual.padrao_3_tipo || '--';
                    document.getElementById('tecP3Cert').innerText = `Cert: ${eqAtual.padrao_3_cert || '--'}`;
                }

                dadosCache = await DataService.buscarHistoricoPeriodo(mac, tsInicio, tsFim);
                const limitadosUnico = dadosCache.slice(0, 10000);
                const minEfetivo = eqAtual.range_especifico ? Number(eqAtual.range_especifico.temp_min) : configAlarme.temp_min;
                const maxEfetivo = eqAtual.range_especifico ? Number(eqAtual.range_especifico.temp_max) : configAlarme.temp_max;
                document.getElementById('rangeAlarme').innerText = `Range: ${minEfetivo.toFixed(1)}° a ${maxEfetivo.toFixed(1)}°`;

                tbody.innerHTML = limitadosUnico.map(d => renderizarLinhaTabela(d, minEfetivo, maxEfetivo)).join('');

                if (dadosCache.length > 1000) {
                    tbody.innerHTML += `<tr><td colspan="8" class="p-4 text-center bg-slate-50 text-slate-400 font-bold text-[9px] uppercase italic">Exibindo os últimos 1.000 pontos. O Excel/CSV conterá o histórico completo.</td></tr>`;
                }
            }
            document.getElementById('contadorRegistros').innerText = `${dadosCache.length} Pontos`;
            atrelarEventosJustificativa();
        } catch (error) { console.error(error); }
    }

    function atrelarEventosJustificativa() {
        const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
        const nomeUsuario = uLogado.nome || 'Usuário';
        const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

        // EVENTO DE JUSTIFICATIVA (TEXTO)
        document.querySelectorAll('.input-justificativa-rel').forEach(input => {
            input.onfocus = (e) => {
                e.target.dataset.prevValue = e.target.value;
            };

            input.oninput = (e) => {
                const val = e.target.value;
                const tooltip = e.target.parentElement.querySelector('.tooltip-obs');
                if (tooltip) {
                    if (val.trim()) {
                        tooltip.innerText = val;
                        tooltip.classList.remove('hidden');
                        tooltip.classList.add('group-hover:block');
                    } else {
                        tooltip.classList.add('hidden');
                        tooltip.classList.remove('group-hover:block');
                    }
                }
            };

            input.onchange = async (e) => {
                const id = e.target.dataset.id;
                let novaJustificativa = e.target.value.trim();
                if (novaJustificativa.toUpperCase().startsWith('AC-08')) {
                    const prev = e.target.dataset.prevValue || '';
                    // Modal customizado com cinza neutro padrão
                    const overlay = document.createElement('div');
                    overlay.className = 'fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn';
                    overlay.innerHTML = `
                      <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
                        <div class="bg-[#00a4a6] text-white px-8 py-5 flex justify-between items-center border-b border-[#008a8c]">
                            <h3 class="font-bold text-sm uppercase tracking-widest text-white">Justificativa AC-08 — Ocorrência Manual</h3>
                        </div>
                        <div class="p-8 space-y-5">
                            <textarea id="ac08txt" maxlength="150" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none focus:ring-4 focus:ring-[#00a4a6]/20 h-28 resize-none transition-all" style="white-space: pre-wrap; word-wrap: break-word; overflow-wrap: anywhere; word-break: break-word; overflow-x: hidden; overflow-y: auto;" placeholder="Descreva a ocorrência (máx. 150 caracteres)"></textarea>
                            <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                              <button id="ac08cancel" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px] cursor-pointer hover:text-slate-800">Cancelar</button>
                              <button id="ac08save" class="px-8 py-2.5 bg-[#00a4a6] text-white font-bold rounded-xl uppercase text-[10px] shadow-lg shadow-[#00a4a6]/20 hover:bg-[#008a8c] transition cursor-pointer">Salvar</button>
                            </div>
                        </div>
                      </div>`;
                    document.body.appendChild(overlay);
                    const ta = overlay.querySelector('#ac08txt');
                    ta.value = (e.target.dataset.prevValue || e.target.value || '').replace(/^AC-08\s*-\s*/i, '').trim();
                    ta.focus();
                    const close = async (save) => {
                        if (save) {
                            const desc = ta.value.trim();
                            if (!desc) {
                                return close(false);
                            }
                            novaJustificativa = ('AC-08 - ' + desc).slice(0, 150);
                            e.target.value = novaJustificativa;
                            e.target.dataset.prevValue = novaJustificativa;
                            const id = e.target.dataset.id;
                            if (id) {
                                const respNome = novaJustificativa ? nomeUsuario : null;
                                await DataService.salvarJustificativaHistorico(id, novaJustificativa, respNome);
                                const item = dadosCache.find(x => String(x.id) === String(id));
                                if (item) { item.justificativa = novaJustificativa; item.justificativa_usuario = respNome; }
                                const respSpan = document.getElementById(`respUser_${id}`);
                                if (respSpan) respSpan.innerText = respNome || '--';
                                ToastComponent.show("Justificativa e Responsável salvos!", "success");
                            }
                            const containerInput = e.target.closest('div.relative');
                            if (containerInput) {
                                let eyeBtn = containerInput.querySelector('.btn-ver-obs');
                                if (novaJustificativa) {
                                    if (!eyeBtn) {
                                        eyeBtn = document.createElement('button');
                                        eyeBtn.type = 'button';
                                        eyeBtn.className = 'btn-ver-obs text-blue-500 hover:text-blue-700 text-[11px] px-1';
                                        eyeBtn.title = 'Visualizar observação completa';
                                        eyeBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
                                        const trashBtn = containerInput.querySelector('.btn-limpar-just');
                                        if (trashBtn) containerInput.insertBefore(eyeBtn, trashBtn);
                                    }
                                    eyeBtn.dataset.obs = novaJustificativa;
                                    eyeBtn.classList.remove('hidden');
                                } else if (eyeBtn) {
                                    eyeBtn.classList.add('hidden');
                                }
                            }
                        } else {
                            e.target.value = prev;
                            e.target.dataset.prevValue = prev;
                            const tooltip = e.target.parentElement.querySelector('.tooltip-obs');
                            if (tooltip) {
                                if (prev.trim()) {
                                    tooltip.innerText = prev;
                                    tooltip.classList.remove('hidden');
                                    tooltip.classList.add('group-hover:block');
                                } else {
                                    tooltip.innerText = '';
                                    tooltip.classList.add('hidden');
                                    tooltip.classList.remove('group-hover:block');
                                }
                            }
                        }
                        overlay.remove();
                    };
                    overlay.querySelector('#ac08save').onclick = () => close(true);
                    overlay.querySelector('#ac08cancel').onclick = () => close(false);
                    overlay.addEventListener('click', (ev) => { if (ev.target === overlay) close(false); });
                    // Evita continuar síncrono
                    return;
                }
                if (id) {
                    const respNome = novaJustificativa ? nomeUsuario : null;
                    await DataService.salvarJustificativaHistorico(id, novaJustificativa, respNome);
                    const item = dadosCache.find(x => String(x.id) === String(id));
                    if (item) {
                        item.justificativa = novaJustificativa;
                        item.justificativa_usuario = respNome;
                    }
                    const respSpan = document.getElementById(`respUser_${id}`);
                    if (respSpan) {
                        respSpan.innerText = respNome || '--';
                    }

                    // Atualização instantânea do botão de olho na linha da tabela sem F5
                    const containerInput = e.target.closest('div.relative');
                    if (containerInput) {
                        let eyeBtn = containerInput.querySelector('.btn-ver-obs');
                        if (novaJustificativa) {
                            if (!eyeBtn) {
                                eyeBtn = document.createElement('button');
                                eyeBtn.type = 'button';
                                eyeBtn.className = 'btn-ver-obs text-blue-500 hover:text-blue-700 text-[11px] px-1';
                                eyeBtn.title = 'Visualizar observação completa';
                                eyeBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
                                const trashBtn = containerInput.querySelector('.btn-limpar-just');
                                if (trashBtn) containerInput.insertBefore(eyeBtn, trashBtn);
                            }
                            eyeBtn.dataset.obs = novaJustificativa;
                            eyeBtn.classList.remove('hidden');
                        } else if (eyeBtn) {
                            eyeBtn.classList.add('hidden');
                        }
                    }

                    ToastComponent.show("Justificativa e Responsável salvos!", "success");
                }
            };
        });

        document.querySelectorAll('.btn-ver-obs').forEach(btn => {
            btn.onclick = (e) => {
                const obsText = btn.dataset.obs || '';
                const overlay = document.createElement('div');
                overlay.className = 'fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn';
                overlay.innerHTML = `
                  <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
                    <div class="bg-[#00a4a6] text-white px-8 py-5 flex justify-between items-center border-b border-[#008a8c]">
                        <h3 class="font-bold text-sm uppercase tracking-widest text-white">VISUALIZAÇÃO AC-08 — OCORRÊNCIA MANUAL</h3>
                        <button type="button" id="closeObsModal" class="text-white hover:text-white/80 cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                    </div>
                    <div class="p-8 space-y-6">
                        <div class="w-full px-4 py-4 bg-slate-100 border border-slate-200 rounded-2xl font-bold text-slate-800 text-xs min-h-[100px] max-h-48 overflow-y-auto" style="white-space: pre-wrap; word-wrap: break-word; overflow-wrap: anywhere; word-break: break-word; overflow-x: hidden;">${obsText.replace(/</g, '&lt;')}</div>
                        <div class="flex justify-end pt-2 border-t border-slate-100">
                          <button type="button" id="btnVoltarObs" class="px-8 py-2.5 bg-[#00a4a6] hover:bg-[#008a8c] text-white font-bold rounded-xl uppercase text-[10px] shadow-lg shadow-[#00a4a6]/20 transition cursor-pointer">VOLTAR</button>
                        </div>
                    </div>
                  </div>`;
                document.body.appendChild(overlay);

                const fechar = () => overlay.remove();
                overlay.querySelector('#closeObsModal').onclick = fechar;
                overlay.querySelector('#btnVoltarObs').onclick = fechar;
                overlay.addEventListener('click', (ev) => { if (ev.target === overlay) fechar(); });
            };
        });

        document.querySelectorAll('.btn-limpar-just').forEach(btn => {
            btn.onclick = async (e) => {
                const id = btn.dataset.id;
                if (!id) return;
                const inputEl = document.querySelector(`.input-justificativa-rel[data-id="${id}"]`);
                if (inputEl) inputEl.value = '';
                try {
                    await DataService.salvarJustificativaHistorico(id, '', null);
                    const item = dadosCache.find(x => String(x.id) === String(id));
                    if (item) { item.justificativa = ''; item.justificativa_usuario = null; }
                    const respSpan = document.getElementById(`respUser_${id}`);
                    if (respSpan) respSpan.innerText = '--';
                    ToastComponent.show("Justificativa removida", "success");
                } catch (err) { console.error(err); ToastComponent.show("Erro ao remover justificativa", "error"); }
            };
        }); // (ANVISA - REGRA DE JUSTIFICATIVA OBRIGATÓRIA EM ALERTAS)
        document.querySelectorAll('.btn-limpar-check').forEach(btn => {
            btn.onclick = async (e) => {
                const id = btn.dataset.id;
                if (!id) return;
                const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
                const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';
                if (!isMaster) { ToastComponent.show("Apenas Master pode remover conferência.", "warning"); return; }
                try {
                    await DataService.salvarConferenciaHistorico(id, false, null);
                    const item = dadosCache.find(x => String(x.id) === String(id));
                    if (item) { item.conferido = false; item.conferido_por = null; item.conferido_ts = null; }
                    const respSpan = document.getElementById(`respUser_${id}`);
                    if (respSpan) respSpan.innerText = '--';
                    const dtSpan = document.getElementById(`dtConf_${id}`);
                    if (dtSpan) dtSpan.innerText = '--';
                    const checkBtn = document.querySelector(`.btn-check-alerta[data-id="${id}"]`);
                    if (checkBtn) {
                        checkBtn.className = "btn-check-alerta text-slate-300 hover:text-emerald-500 transition cursor-pointer p-1 inline-flex items-center justify-center";
                        checkBtn.innerHTML = '<i class="fa-regular fa-square-check text-2xl"></i>';
                        checkBtn.dataset.status = "false";
                    }
                    btn.remove();
                    ToastComponent.show("Conferência removida", "success");
                } catch (err) { console.error(err); ToastComponent.show("Erro ao remover conferência", "error"); }
            };
        });

        document.querySelectorAll('.btn-check-alerta').forEach(btn => {
            btn.onclick = async (e) => {
                const id = btn.dataset.id;
                const statusAtual = btn.dataset.status === 'true';
                const isDesvioRow = btn.dataset.alert === 'true';
                const item = dadosCache.find(x => String(x.id) === String(id));

                // REGRA 1: Se for temperatura em Desvio/Alerta e NÃO tiver justificativa, bloqueia!
                if (!statusAtual && isDesvioRow && (!item || !item.justificativa || !item.justificativa.trim())) {
                    ToastComponent.show("Preencha a Justificativa do Desvio antes de marcar a conferência!", "warning");
                    const inputEl = document.querySelector(`.input-justificativa-rel[data-id="${id}"]`);
                    if (inputEl) inputEl.focus();
                    return;
                }

                // REGRA 2: Se já estiver conferido e o usuário NÃO for Master, bloqueia a remoção!
                if (statusAtual && !isMaster) {
                    ToastComponent.show("Uma conferência gravada só pode ser alterada pelo usuário Master.", "warning");
                    return;
                }

                const novoStatus = !statusAtual;
                if (id) {
                    await DataService.salvarConferenciaHistorico(id, novoStatus, nomeUsuario);
                    const agoraTs = Date.now();
                    const agoraStr = new Date(agoraTs).toLocaleString('pt-BR');

                    if (item) {
                        item.conferido = novoStatus;
                        item.conferido_por = novoStatus ? nomeUsuario : null;
                        item.conferido_ts = novoStatus ? agoraTs : null;
                    }

                    // Atualiza dinamicamente as colunas de Responsável e Data na linha da tabela na hora
                    const respSpan = document.getElementById(`respUser_${id}`);
                    const dtSpan = document.getElementById(`dtConf_${id}`);

                    if (respSpan) respSpan.innerText = novoStatus ? nomeUsuario : '--';
                    if (dtSpan) dtSpan.innerText = novoStatus ? agoraStr : '--';

                    ToastComponent.show(
                        novoStatus ? `Conferência gravada por ${nomeUsuario} às ${new Date(agoraTs).toLocaleTimeString('pt-BR')}!` : "Conferência alterada pelo Master",
                        novoStatus ? "success" : "info"
                    );

                    // Atualiza o Ícone / Botão na tela instantaneamente sem F5
                    const tdBtnCheck = document.getElementById(`tdBtnCheck_${id}`);
                    if (tdBtnCheck) {
                        if (novoStatus) {
                            if (isMaster) {
                                tdBtnCheck.innerHTML = `<button type="button" class="btn-check-alerta text-emerald-500 hover:text-emerald-700 transition cursor-pointer p-1 inline-flex items-center justify-center" data-id="${id}" data-status="true" data-alert="${isDesvioRow}" title="Conferido por ${nomeUsuario} em ${agoraStr} (Clique para alterar - Acesso Master)"><i class="fa-solid fa-circle-check text-2xl"></i></button>`;
                            } else {
                                tdBtnCheck.innerHTML = `<span class="text-emerald-600 p-1 inline-flex items-center justify-center cursor-not-allowed" title="Conferido em definitivo por ${nomeUsuario} em ${agoraStr}"><i class="fa-solid fa-lock text-xl"></i></span>`;
                            }
                        } else {
                            tdBtnCheck.innerHTML = `<button type="button" class="btn-check-alerta text-slate-300 hover:text-emerald-500 transition cursor-pointer p-1 inline-flex items-center justify-center" data-id="${id}" data-status="false" data-alert="${isDesvioRow}" title="Clique para conferir a leitura"><i class="fa-regular fa-square-check text-2xl"></i></button>`;
                        }

                        // Re-anexa TODOS os eventos da tabela para capturar o novo botão
                        atrelarEventosJustificativa();
                    }
                }
            };
        });
    }

    document.getElementById('btnFiltrarRelatorio').onclick = processarFiltro;
    document.getElementById('selectRelatorioMac').onchange = () => {
        if (document.getElementById('selectRelatorioMac').value) {
            processarFiltro();
        }
    };

    // EVENTOS DE BOTOES RAPIDOS DE PERIODO (12H, 24H, 48H, 7D, 15D, 30D)
    document.querySelectorAll('.btn-periodo-rel').forEach(btn => {
        btn.onclick = () => {
            const horas = parseInt(btn.dataset.h);
            const agora = new Date();
            const inicio = new Date(agora.getTime() - (horas * 60 * 60 * 1000));

            const fmtData = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
            const fmtHora = (dt) => `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

            document.getElementById('relDataInicio').value = fmtData(inicio);
            document.getElementById('relHoraInicio').value = fmtHora(inicio);
            document.getElementById('relDataFim').value = fmtData(agora);
            document.getElementById('relHoraFim').value = fmtHora(agora);

            // Destaca o botão ativo
            document.querySelectorAll('.btn-periodo-rel').forEach(b => b.className = 'btn-periodo-rel px-3 py-1.5 text-[9px] font-bold text-slate-400 hover:bg-slate-50 rounded-lg transition');
            btn.className = 'btn-periodo-rel px-3 py-1.5 text-[9px] font-bold bg-blue-600 text-white rounded-lg transition shadow-md';

            // Dispara a busca se já tiver um equipamento selecionado
            if (document.getElementById('selectRelatorioMac').value) {
                processarFiltro();
            }
        };
    });

    document.getElementById('btnImprimirREQ').onclick = () => {
        if (modoTodos) { ToastComponent.show("O formulário Tracker CT é gerado para 1 ativo por vez.", "info"); return; }
        abrirModalREQ00326();
    };

    function abrirModalREQ00326() {
        const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
        const macSel = eqAtual?.mac || document.getElementById('selectRelatorioMac')?.value;
        if (!macSel || macSel === 'TODOS') {
            ToastComponent.show("Selecione 1 equipamento específico para gerar o Tracker CT.", "warning");
            return;
        }

        const existingModal = document.getElementById('modalReqModalWrapper');
        if (existingModal) existingModal.remove();

        const agora = new Date();
        const mesAtual = agora.getMonth() + 1; // 1 a 12
        const anoAtual = agora.getFullYear();

        const mesesNomes = [
            "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
            "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
        ];

        const optionsMeses = mesesNomes.map((m, idx) => {
            const num = idx + 1;
            return `<option value="${num}" ${num === mesAtual ? 'selected' : ''}>${m} (${String(num).padStart(2,'0')})</option>`;
        }).join('');

        const anos = [anoAtual, anoAtual - 1, anoAtual - 2];
        const optionsAnos = anos.map(a => `<option value="${a}">${a}</option>`).join('');

        const wrapper = document.createElement('div');
        wrapper.id = 'modalReqModalWrapper';
        wrapper.innerHTML = `
            <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
                <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
                    <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 bg-[#00a4a6] text-white rounded-2xl flex items-center justify-center font-black text-lg shadow">
                                <i class="fa-solid fa-clock-rotate-left"></i>
                            </div>
                            <div>
                                <h3 class="font-bold text-sm text-slate-100 uppercase tracking-wider">Seleção de Mês/Ano de Auditoria</h3>
                                <p class="text-[9px] text-emerald-400 font-bold uppercase tracking-widest mt-0.5">Configuração de Período e Turnos</p>
                            </div>
                        </div>
                        <button id="closeReqModal" class="text-slate-400 hover:text-white transition cursor-pointer p-1"><i class="fa-solid fa-xmark text-lg"></i></button>
                    </div>

                    <div class="p-8 space-y-6">
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1">
                            <p class="text-[9px] font-bold text-slate-400 uppercase">Equipamento Selecionado:</p>
                            <p class="text-xs font-black text-slate-800 uppercase">${eqAtual?.nome || 'Equipamento'} (${eqAtual?.numero_serie || macSel})</p>
                        </div>

                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2">Mês de Referência</label>
                                <select id="reqSelectMes" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-[#00a4a6]/20 cursor-pointer">
                                    ${optionsMeses}
                                </select>
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2">Ano</label>
                                <select id="reqSelectAno" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-[#00a4a6]/20 cursor-pointer">
                                    ${optionsAnos}
                                </select>
                            </div>
                        </div>

                        <!-- CONFIGURAÇÃO CUSTOMIZADA DOS HORÁRIOS DOS 3 TURNOS -->
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2">Horários Programados dos 3 Turnos</label>
                            <div class="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                                <div class="text-center">
                                    <span class="block text-[8px] font-bold text-slate-400 uppercase mb-1">1º Turno</span>
                                    <input type="time" id="reqTimeT1" value="07:00" disabled class="w-full px-2 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 text-center outline-none cursor-not-allowed opacity-60">
                                </div>
                                <div class="text-center">
                                    <span class="block text-[8px] font-bold text-slate-400 uppercase mb-1">2º Turno</span>
                                    <input type="time" id="reqTimeT2" value="15:00" disabled class="w-full px-2 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 text-center outline-none cursor-not-allowed opacity-60">
                                </div>
                                <div class="text-center">
                                    <span class="block text-[8px] font-bold text-slate-400 uppercase mb-1">3º Turno</span>
                                    <input type="time" id="reqTimeT3" value="23:00" disabled class="w-full px-2 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 text-center outline-none cursor-not-allowed opacity-60">
                                </div>
                            </div>
                        </div>

                        <p class="text-[9px] font-semibold text-slate-400 italic text-center">
                            * O laudo processará os 31 dias nos horários de turno configurados acima.
                        </p>
                    </div>

                    <div class="bg-slate-50 px-8 py-5 flex justify-between items-center border-t border-slate-200">
                        <button type="button" id="btnAssinarMesCap" class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl uppercase text-[10px] shadow-lg transition cursor-pointer flex items-center gap-2">
                            <i class="fa-solid fa-signature"></i> ✍️ Assinar Mês
                        </button>
                        <div class="flex gap-3">
                            <button id="btnCancelReqModal" class="px-6 py-2.5 text-slate-500 font-bold uppercase text-[10px] cursor-pointer">Sair</button>
                            <button id="btnConfirmReqModal" class="px-8 py-2.5 bg-slate-800 hover:bg-black text-white font-black rounded-xl uppercase text-[10px] shadow-lg transition cursor-pointer flex items-center gap-2">
                                <i class="fa-solid fa-print text-[#00a4a6]"></i> TRACKER CT
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(wrapper);

        const fecharModal = () => wrapper.remove();
        document.getElementById('closeReqModal').onclick = fecharModal;
        document.getElementById('btnCancelReqModal').onclick = fecharModal;

        document.getElementById('btnAssinarMesCap').onclick = async () => {
            const nivel = (uLogado.nivel || uLogado.permissao || '').toLowerCase();
            if (nivel !== 'master' && nivel !== 'coordenador' && nivel !== 'supervisor') {
                ToastComponent.show("Apenas Supervisores, Coordenadores ou Master podem assinar o laudo.", "warning");
                return;
            }
            if (nivel === 'analista') {
                ToastComponent.show("Analistas não podem assinar o laudo CAP.", "warning");
                return;
            }

            if (!uLogado.assinatura_url) {
                ToastComponent.show("Cadastre sua Assinatura Digital no seu Perfil antes de assinar o laudo.", "warning");
                return;
            }

            const mVal = String(document.getElementById('reqSelectMes').value).padStart(2, '0');
            const aVal = document.getElementById('reqSelectAno').value;
            const mesAnoStr = `${mVal}/${aVal}`;

            try {
                const existente = await DataService.buscarAssinaturaMensal(macSel, mesAnoStr);
                if (existente) {
                    ToastComponent.show(`Este mês já foi assinado por ${existente.user_nome}. Não é possível assinar novamente.`, "warning");
                    return;
                }
            } catch (e) { console.error(e); }

            // Verificar desvios sem tratativa
            try {
                const dtInicioMes = new Date(Number(aVal), Number(mVal) - 1, 1, 0, 0, 0).getTime();
                const dtFimMes = new Date(Number(aVal), Number(mVal), 0, 23, 59, 59, 999).getTime();
                const dadosMes = await DataService.buscarHistoricoPeriodo(macSel, dtInicioMes, dtFimMes);
                const temDesvioSemTratativa = (dadosMes || []).some(d => {
                    const t = Number(d.temp);
                    const isDesvio = !isNaN(t) && (t < 15 || t > 25);
                    const just = String(d.justificativa || '').trim();
                    return isDesvio && (!just || just === '--' || just === 'Sem justificativa');
                });
                if (temDesvioSemTratativa) {
                    ToastComponent.show("Existem desvios sem tratativa. Resolva todos antes de assinar.", "warning");
                    return;
                }
            } catch (e) { console.error(e); }

            if (!confirm(`Deseja assinar o laudo de ${mesAnoStr} para este equipamento como Coordenador Técnico?`)) return;

            try {
                const signPayload = {
                    mac: macSel,
                    mes_ano: mesAnoStr,
                    user_id: uLogado.id,
                    user_nome: uLogado.nome,
                    user_cargo: uLogado.cargo || 'Coordenador Técnico',
                    user_setor: uLogado.setor || 'Qualidade',
                    assinatura_url: uLogado.assinatura_url,
                    signed_at: Date.now()
                };

                await DataService.salvarAssinaturaMensal(signPayload);
                ToastComponent.show(`Laudo de ${mesAnoStr} assinado com sucesso!`, "success");
            } catch (err) {
                console.error(err);
                ToastComponent.show("Erro ao salvar assinatura mensal.", "error");
            }
        };

        document.getElementById('btnConfirmReqModal').onclick = async () => {
            // Abre a janela em branco IMEDIATAMENTE no clique (síncrono) para evitar bloqueio de popup do navegador
            const newWin = window.open('about:blank', '_blank');
            if (newWin) {
                newWin.document.write('<html><head><title>Gerando TRACKER CT...</title></head><body style="font-family: Arial; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f8fafc; color: #0f172a;"><h3>Gerando relatório TRACKER CT, aguarde um instante...</h3></body></html>');
                newWin.document.close();
            }

            try {
                const mVal = String(document.getElementById('reqSelectMes').value).padStart(2, '0');
                const aVal = document.getElementById('reqSelectAno').value;
                const mesAnoStr = `${mVal}/${aVal}`;

                const str1 = document.getElementById('reqTimeT1')?.value || '07:00';
                const str2 = document.getElementById('reqTimeT2')?.value || '15:00';
                const str3 = document.getElementById('reqTimeT3')?.value || '23:00';

                const h1 = parseInt(str1.split(':')[0], 10) || 7;
                const h2 = parseInt(str2.split(':')[0], 10) || 15;
                const h3 = parseInt(str3.split(':')[0], 10) || 23;

                const horaiosTurnos = { h1, h2, h3, str1, str2, str3 };

                const dtInicioMes = new Date(Number(aVal), Number(mVal) - 1, 1, 0, 0, 0).getTime();
                const dtFimMes = new Date(Number(aVal), Number(mVal), 0, 23, 59, 59).getTime();

                fecharModal();
                ToastComponent.show(`Buscando histórico de ${mesAnoStr}...`, "info");

                const dadosMes = await DataService.buscarHistoricoPeriodo(macSel, dtInicioMes, dtFimMes);
                await PDFGenerator.gerarRelatorioREQ00326(macSel, dadosMes, configAlarme, mesAnoStr, horaiosTurnos, newWin);
            } catch (err) {
                console.error("Erro ao gerar TRACKER CT:", err);
                ToastComponent.show("Erro ao gerar relatório TRACKER CT", "error");
                if (newWin && !newWin.closed) {
                    newWin.document.open();
                    newWin.document.write('<html><head><title>Erro</title></head><body style="font-family: Arial; text-align: center; padding-top: 50px;"><h3>Erro ao gerar relatório. Verifique o console.</h3></body></html>');
                    newWin.document.close();
                }
            }
        };
    }

    document.getElementById('btnImprimirPDF').onclick = () => {
        if (modoTodos) { ToastComponent.show("A impressão está disponível apenas para um ativo por vez.", "info"); return; }
        if (!eqAtual || dadosCache.length === 0) { ToastComponent.show("Processe a auditoria primeiro", "warning"); return; }
        PDFGenerator.gerarRelatorio(eqAtual.mac, dadosCache, configAlarme, 'imprimir');
    };

    document.getElementById('btnExportarExcel').onclick = () => {
        if (!dadosCache || dadosCache.length === 0) {
            ToastComponent.show("Não há dados para exportar", "warning");
            return;
        }

        let csvContent = "Unidade;Setor;Local de Instalacao;Tipo;Modelo;Etiqueta (Nome);Serie;Data/Hora;Temperatura;Umidade;Status;Justificativa;Responsavel pela Justificativa;Conferido;Conferido Por;Data Conferencia\n";

        dadosCache.forEach(d => {
            const dataHora = new Date(Number(d.ts)).toLocaleString('pt-BR');
            const temp = Number(d.temp || 0).toFixed(1).replace('.', ',');
            const hum = Number(d.hum || 0).toFixed(1).replace('.', ',');

            const unidade = d.eq_unidade || eqAtual?.unidade_nome || "---";
            const setor = d.eq_setor || eqAtual?.setor_nome || "---";
            const localInst = d.eq_local_instalacao || eqAtual?.local_instalacao || "---";
            const tipo = d.eq_tipo || eqAtual?.tipo || "---";
            const modelo = d.eq_modelo || eqAtual?.modelo || "---";
            const etiqueta = d.eq_nome || eqAtual?.nome || "---";
            const serie = d.eq_serie || eqAtual?.numero_serie || "---";
            const min = d.eq_min || (eqAtual?.range_especifico ? Number(eqAtual.range_especifico.temp_min) : configAlarme.temp_min);
            const max = d.eq_max || (eqAtual?.range_especifico ? Number(eqAtual.range_especifico.temp_max) : configAlarme.temp_max);

            const isAlert = Number(d.temp) < min || Number(d.temp) > max;
            const status = isAlert ? "DESVIO" : "OK";
            const justificativa = (d.justificativa || (isAlert ? "Sem justificativa" : "OK")).replace(/;/g, ',');
            const respUser = (d.justificativa_usuario || (isAlert ? "N/A" : "OK")).replace(/;/g, ',');
            const confStatus = d.conferido ? "CONFERIDO" : (isAlert ? "PENDENTE" : "OK");
            const confPor = (d.conferido_por || "---").replace(/;/g, ',');
            const confData = d.conferido_ts ? new Date(Number(d.conferido_ts)).toLocaleString('pt-BR') : "---";

            const isFixo = modelo === 'T SONDA' || modelo === 'Padrão Sonda';
            const humVal = isFixo ? '---' : `${hum}%`;

            csvContent += `${unidade};${setor};${localInst};${tipo};${modelo};${etiqueta};${serie};${dataHora};${temp};${humVal};${status};${justificativa};${respUser};${confStatus};${confPor};${confData}\n`;
        });

        const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const dataSim = new Date().toLocaleDateString('pt-BR').replace(/\//g, '.');
        const nomeArquivo = modoTodos ? `Relatorio_Geral_Auditoria_${dataSim}.csv` : `Exportacao_${eqAtual?.nome || 'Ativo'}_${dataSim}.csv`;

        link.setAttribute("href", url);
        link.setAttribute("download", nomeArquivo.replace(/\s+/g, '_'));
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        ToastComponent.show("CSV gerado com sucesso!", "success");
    };

    await carregarListaEConfig();
}
