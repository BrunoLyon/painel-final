// js/services/tagDetailService.js - Auditoria Industrial v2026.ULTIMATE (Dossiê + PDF + CSV Auditoria)
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';
import { PDFGenerator } from './pdfGenerator.js';

let chartTemp = null;
let chartHum = null;
let currentMac = null;

// Estado de filtro de período
let currentPeriod = 24; // Padrão 24H
let isCustomFilter = false;
let customStartTs = null;
let customEndTs = null;

export async function renderTagDetailView(containerId, mac) {
    const container = document.getElementById(containerId);
    if (!container) return;

    currentMac = mac;
    isCustomFilter = false;
    currentPeriod = 24;
    limparInstancias();

    container.innerHTML = `
        <div class="p-20 text-center animate-pulse">
            <p class="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Gerando dossiê técnico multivariado...</p>
        </div>
    `;

    await carregarDados(containerId);
}

async function carregarDados(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const d = new Date();
    const hoje = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

    try {
        let historicoBruto = [];
        const agora = Date.now();

        if (isCustomFilter && customStartTs && customEndTs) {
            historicoBruto = await DataService.buscarHistoricoPeriodo(currentMac, customStartTs, customEndTs);
        } else {
            const inicio = agora - (currentPeriod * 60 * 60 * 1000);
            historicoBruto = await DataService.buscarHistoricoPeriodo(currentMac, inicio, agora);
        }

        const [equipamento, configAlarme] = await Promise.all([
            DataService.buscarEquipamento(currentMac),
            DataService.buscarConfigAlarmes()
        ]);

        if (!equipamento) {
            container.innerHTML = `<div class="bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-100 text-center"><i class="fa-solid fa-circle-exclamation text-amber-500 text-3xl mb-4"></i><h3 class="text-lg font-bold text-slate-800">Equipamento não localizado</h3></div>`;
            return;
        }

        const historico = [...historicoBruto].sort((a, b) => Number(a.ts) - Number(b.ts));

        // ESTATÍSTICAS DE TEMPERATURA
        const temps = historico.map(d => Number(d.temp || 0));
        const avgTemp = historico.length ? (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1) : '--';
        const maxTemp = historico.length ? Math.max(...temps).toFixed(1) : '--';
        const minTemp = historico.length ? Math.min(...temps).toFixed(1) : '--';
        const currentTemp = equipamento.last_temp !== undefined && equipamento.last_temp !== null
            ? Number(equipamento.last_temp).toFixed(1)
            : (historico.length ? Number(historico[historico.length - 1].temp || 0).toFixed(1) : '--');

        // ESTATÍSTICAS DE UMIDADE
        const hums = historico.map(d => Number(d.hum || 0));
        const maxHum = historico.length ? Math.max(...hums).toFixed(1) : '--';
        const minHum = historico.length ? Math.min(...hums).toFixed(1) : '--';
        const currentHum = equipamento.last_hum !== undefined && equipamento.last_hum !== null
            ? Number(equipamento.last_hum).toFixed(1)
            : (historico.length ? Number(historico[historico.length - 1].hum || 0).toFixed(1) : '--');

        const rangeMin = equipamento.range_especifico ? Number(equipamento.range_especifico.temp_min) : (configAlarme ? configAlarme.temp_min : 2.0);
        const rangeMax = equipamento.range_especifico ? Number(equipamento.range_especifico.temp_max) : (configAlarme ? configAlarme.temp_max : 8.0);
        const isFixo = equipamento.modelo === 'Tag Fixa' || equipamento.modelo === 'TAG FIXA' || equipamento.modelo === 'T SONDA' || equipamento.modelo === 'TH SONDA' || equipamento.modelo === 'Padrão Sonda';
        const temUmidade = equipamento.modelo !== 'T SONDA' && equipamento.modelo !== 'Padrão Sonda';

        // Formatação local de data/hora para refletir o período selecionado nos campos de input
        const fmtData = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        const fmtHora = (dt) => `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

        const dtCalculadaIni = isCustomFilter && customStartTs ? new Date(customStartTs) : new Date(agora - (currentPeriod * 60 * 60 * 1000));
        const dtCalculadaFim = isCustomFilter && customEndTs ? new Date(customEndTs) : new Date(agora);

        const defaultDataIni = fmtData(dtCalculadaIni);
        const defaultHoraIni = fmtHora(dtCalculadaIni);
        const defaultDataFim = fmtData(dtCalculadaFim);
        const defaultHoraFim = fmtHora(dtCalculadaFim);

        container.innerHTML = `
            <div class="space-y-6 animate-fadeIn" id="dossieContainer">

                <!-- CABEÇALHO TÉCNICO -->
                <div class="bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
                    <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
                        <div class="flex-1">
                            <h3 class="text-4xl font-bold text-slate-900 tracking-tight leading-none mb-3">${equipamento.nome || 'Tag ' + currentMac.slice(-4)}</h3>
                            <p class="text-[10px] font-bold text-slate-900 uppercase tracking-[0.3em] ml-1">${equipamento.tipo || 'OUTROS'}</p>

                            <div class="flex flex-wrap items-center gap-6 mt-6">
                                <div class="flex flex-col items-center">
                                    <p class="text-[8px] font-bold text-slate-400 uppercase mb-1.5">Nº de Série</p>
                                    <div class="text-[10px] font-bold text-slate-900 font-mono bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm min-w-[120px] text-center">${equipamento.numero_serie || 'S/N'}</div>
                                </div>
                                <div class="flex flex-col items-center">
                                    <p class="text-[8px] font-bold text-slate-400 uppercase mb-1.5">Local de Instalação</p>
                                    <div class="text-[10px] font-bold text-slate-800 uppercase bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm min-w-[120px] text-center">${equipamento.local_instalacao || 'Não cadastrado'}</div>
                                </div>
                                <div class="flex flex-col items-center">
                                    <p class="text-[8px] font-bold text-slate-400 uppercase mb-1.5">Unidade</p>
                                    <div class="text-[10px] font-bold text-slate-700 uppercase bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm min-w-[120px] text-center">${equipamento.unidade_nome || 'Sem Unidade'}</div>
                                </div>
                                <div class="flex flex-col items-center">
                                    <p class="text-[8px] font-bold text-slate-400 uppercase mb-1.5">Setor</p>
                                    <div class="text-[10px] font-bold text-slate-700 uppercase bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm min-w-[120px] text-center">${equipamento.setor_nome || 'Geral'}</div>
                                </div>
                            </div>
                        </div>

                        <div class="flex flex-col gap-4">
                            <div class="flex flex-wrap gap-2 justify-end items-center">
                                <!-- SELETOR RÁPIDO DE PERÍODO -->
                                <div class="bg-white p-1 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-0.5">
                                    <button class="btn-periodo px-2.5 py-1.5 text-[9px] font-bold rounded-lg transition ${!isCustomFilter && currentPeriod === 12 ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}" data-h="12">12H</button>
                                    <button class="btn-periodo px-2.5 py-1.5 text-[9px] font-bold rounded-lg transition ${!isCustomFilter && currentPeriod === 24 ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}" data-h="24">24H</button>
                                    <button class="btn-periodo px-2.5 py-1.5 text-[9px] font-bold rounded-lg transition ${!isCustomFilter && currentPeriod === 48 ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}" data-h="48">48H</button>
                                    <button class="btn-periodo px-2.5 py-1.5 text-[9px] font-bold rounded-lg transition ${!isCustomFilter && currentPeriod === 168 ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}" data-h="168">7D</button>
                                    <button class="btn-periodo px-2.5 py-1.5 text-[9px] font-bold rounded-lg transition ${!isCustomFilter && currentPeriod === 360 ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}" data-h="360">15D</button>
                                    <button class="btn-periodo px-2.5 py-1.5 text-[9px] font-bold rounded-lg transition ${!isCustomFilter && currentPeriod === 720 ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}" data-h="720">30D</button>
                                </div>
                                <!-- AÇÕES DE EXPORTAÇÃO -->
                                <div class="flex gap-2">
                                    <button id="btnExportarCSV" class="px-4 py-2.5 bg-white text-emerald-600 border border-emerald-100 font-bold rounded-xl text-[10px] uppercase shadow-sm hover:bg-emerald-50 transition cursor-pointer">
                                        <i class="fa-solid fa-file-csv mr-2"></i> CSV Completo
                                    </button>
                                    <button id="btnImprimirPDF" class="px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-[10px] uppercase shadow-lg hover:bg-blue-700 transition cursor-pointer">
                                        <i class="fa-solid fa-print mr-2"></i> Imprimir
                                    </button>
                                </div>
                            </div>

                            <div class="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm text-center min-w-[200px]">
                                <p class="text-[8px] font-bold text-slate-400 uppercase mb-1">Faixa de Alarme Técnica</p>
                                <p class="text-[14px] font-bold text-slate-800">${rangeMin.toFixed(1)}° à ${rangeMax.toFixed(1)}°C</p>
                                <div class="flex items-center justify-center gap-2 mt-1">
                                    <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                                    <span class="text-[8px] font-bold text-emerald-600 uppercase tracking-tighter">Telemetria Ativa</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- BARRA DE FILTRO DE DATA/HORA PERSONALIZADA -->
                    <div class="mt-6 pt-6 border-t border-slate-200/60 flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                        <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
                            <span class="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                <i class="fa-solid fa-calendar-days text-blue-600"></i> Intervalo Personalizado:
                            </span>
                            <div class="flex items-center gap-1">
                                <input type="date" id="detDataInicio" value="${defaultDataIni}" class="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none">
                                <input type="time" id="detHoraInicio" value="${defaultHoraIni}" class="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none">
                            </div>
                            <span class="text-slate-300 font-bold text-xs">até</span>
                            <div class="flex items-center gap-1">
                                <input type="date" id="detDataFim" value="${defaultDataFim}" class="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none">
                                <input type="time" id="detHoraFim" value="${defaultHoraFim}" class="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none">
                            </div>
                        </div>
                        <button id="btnAplicarFiltroData" class="w-full md:w-auto px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-[10px] uppercase shadow-md transition cursor-pointer">
                            <i class="fa-solid fa-filter mr-1.5"></i> Filtrar Período
                        </button>
                    </div>
                </div>

                <!-- CARDS DE ESTATÍSTICA DE TEMPERATURA -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                        <div class="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-xl shadow-sm"><i class="fa-solid fa-temperature-half"></i></div>
                        <div><p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Temperatura Atual</p><p class="text-2xl font-bold text-slate-800">${currentTemp}°C</p></div>
                    </div>
                    <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                        <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl shadow-sm"><i class="fa-solid fa-temperature-arrow-down"></i></div>
                        <div><p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Temperatura Mínima</p><p class="text-2xl font-bold text-blue-600">${minTemp}°C</p></div>
                    </div>
                    <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                        <div class="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center text-xl shadow-sm"><i class="fa-solid fa-temperature-arrow-up"></i></div>
                        <div><p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Temperatura Máxima</p><p class="text-2xl font-bold text-red-600">${maxTemp}°C</p></div>
                    </div>
                </div>

                <!-- GRÁFICO DE TEMPERATURA -->
                <div class="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
                    <div class="flex justify-between items-center mb-8 border-b border-slate-50 pb-4">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shadow-sm"><i class="fa-solid fa-temperature-half text-sm"></i></div>
                            <h4 class="text-xs font-bold text-slate-800 uppercase tracking-widest">Estabilidade Térmica</h4>
                        </div>
                        <span class="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[9px] font-bold uppercase border border-emerald-100">${historico.length} Leituras</span>
                    </div>
                    <div class="h-96 relative"><canvas id="chartTemp"></canvas></div>
                </div>

                <!-- BLOCO DE UMIDADE (EXIBIDO PARA 'TH SONDA' E 'TAG DIGITAL') -->
                ${temUmidade ? `
                <!-- CARDS DE ESTATÍSTICA DE UMIDADE -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                    <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                        <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl shadow-sm"><i class="fa-solid fa-droplet"></i></div>
                        <div><p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Umidade Atual</p><p class="text-2xl font-bold text-slate-800">${currentHum}%</p></div>
                    </div>
                    <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                        <div class="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center text-xl shadow-sm"><i class="fa-solid fa-temperature-arrow-down"></i></div>
                        <div><p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Umidade Mínima</p><p class="text-2xl font-bold text-sky-600">${minHum}%</p></div>
                    </div>
                    <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
                        <div class="w-12 h-12 bg-blue-100/60 text-blue-700 rounded-2xl flex items-center justify-center text-xl shadow-sm"><i class="fa-solid fa-temperature-arrow-up"></i></div>
                        <div><p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Umidade Máxima</p><p class="text-2xl font-bold text-blue-700">${maxHum}%</p></div>
                    </div>
                </div>

                <!-- GRÁFICO DE UMIDADE -->
                <div class="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
                    <div class="flex justify-between items-center mb-8 border-b border-slate-50 pb-4">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shadow-sm"><i class="fa-solid fa-droplet text-sm"></i></div>
                            <h4 class="text-xs font-bold text-slate-800 uppercase tracking-widest">Monitoramento de Umidade</h4>
                        </div>
                        <span class="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[9px] font-bold uppercase border border-blue-100">${historico.length} Leituras</span>
                    </div>
                    <div class="h-96 relative"><canvas id="chartHum"></canvas></div>
                </div>
                ` : ''}

                <div id="noDataAlert" class="${historico.length > 0 ? 'hidden' : ''} bg-white p-20 rounded-[2.5rem] border border-slate-100 shadow-sm text-center">
                    <i class="fa-solid fa-ghost text-slate-200 text-5xl mb-4"></i>
                    <p class="text-sm font-bold text-slate-400 uppercase tracking-widest italic">Aguardando telemetria técnica...</p>
                </div>
            </div>
        `;

        if (historico.length > 0) {
            renderCharts(historico, rangeMin, rangeMax, !temUmidade);
        }

        // EVENTOS DE BOTÕES RÁPIDOS (12H, 24H, 48H, 7D)
        document.querySelectorAll('.btn-periodo').forEach(btn => {
            btn.onclick = () => {
                isCustomFilter = false;
                currentPeriod = parseInt(btn.dataset.h);
                carregarDados(containerId);
            };
        });

        // REGRA DE TRAVA INTELIGENTE DE DATA
        const inputDataIni = document.getElementById('detDataInicio');
        const inputDataFim = document.getElementById('detDataFim');
        const inputHoraIni = document.getElementById('detHoraInicio');
        const inputHoraFim = document.getElementById('detHoraFim');

        const checarAjusteHorario = () => {
            if (inputDataIni && inputDataFim && inputHoraIni && inputHoraFim) {
                if (inputDataIni.value !== inputDataFim.value) {
                    inputHoraIni.value = "00:00";
                    inputHoraFim.value = "23:59";
                }
            }
        };

        if (inputDataIni) inputDataIni.onchange = checarAjusteHorario;
        if (inputDataFim) inputDataFim.onchange = checarAjusteHorario;

        // BOTAO APLICAR FILTRO PERSONALIZADO
        document.getElementById('btnAplicarFiltroData')?.addEventListener('click', () => {
            const dataIni = document.getElementById('detDataInicio').value;
            const horaIni = document.getElementById('detHoraInicio').value || "00:00";
            const dataFim = document.getElementById('detDataFim').value;
            const horaFim = document.getElementById('detHoraFim').value || "23:59";

            if (!dataIni || !dataFim) {
                ToastComponent.show("Selecione as datas de início e fim", "warning");
                return;
            }

            const startTs = new Date(`${dataIni}T${horaIni}:00`).getTime();
            const endTs = new Date(`${dataFim}T${horaFim}:59`).getTime();

            if (startTs > endTs) {
                ToastComponent.show("A data inicial deve ser anterior à data final", "error");
                return;
            }

            const diffDias = (endTs - startTs) / (1000 * 60 * 60 * 24);
            if (diffDias > 30) {
                ToastComponent.show("O intervalo máximo para pesquisa é de 30 dias", "warning");
                return;
            }

            isCustomFilter = true;
            customStartTs = startTs;
            customEndTs = endTs;
            carregarDados(containerId);
        });

        // EXPORTAÇÃO CSV COMPLETA DE AUDITORIA
        document.getElementById('btnExportarCSV')?.addEventListener('click', () => exportarCSV(historico, equipamento, rangeMin, rangeMax, avgTemp));

        document.getElementById('btnImprimirPDF')?.addEventListener('click', () => {
            const tipoLimpo = (equipamento.tipo || 'Equipamento').replace(/[^a-z0-9]/gi, '_');
            const serieLimpa = (equipamento.numero_serie || 'SN').replace(/[^a-z0-9]/gi, '_');
            const nomeArquivo = `Analise_${tipoLimpo}_${serieLimpa}`;
            PDFGenerator.gerarPdfGrafico('dossieContainer', nomeArquivo);
        });

    } catch (error) {
        console.error(error);
        container.innerHTML = `<div class="p-20 text-center text-red-500 font-bold uppercase text-xs">Erro ao processar dossiê técnico.</div>`;
    }
}

function exportarCSV(dados, eq, rangeMin, rangeMax, mediaTemp) {
    if (!dados || !dados.length) {
        ToastComponent.show("Não há dados para exportar", "warning");
        return;
    }

    let csv = "Unidade;Setor;Local de Instalacao;Tipo de Ativo;Modelo;Etiqueta (Nome);Numero de Serie;Certificado;Data;Hora;Temperatura;Umidade;Status;Justificativa;Responsavel pela Justificativa;Faixa Minima;Faixa Maxima;Media do Periodo;Rota;Motorista\n";

    dados.forEach(d => {
        const dt = new Date(Number(d.ts));
        const dataStr = dt.toLocaleDateString('pt-BR');
        const horaStr = dt.toLocaleTimeString('pt-BR');
        const tempVal = Number(d.temp || 0).toFixed(1).replace('.', ',');

        const isFixo = eq.modelo === 'T SONDA' || eq.modelo === 'Padrão Sonda';
        const humVal = isFixo ? '---' : Number(d.hum || 0).toFixed(1).replace('.', ',') + '%';

        const isAlert = Number(d.temp) < rangeMin || Number(d.temp) > rangeMax;
        const statusStr = isAlert ? "DESVIO" : "OK";

        const unidade = (eq.unidade_nome || "Geral").replace(/;/g, ',');
        const setor = (eq.setor_nome || "Geral").replace(/;/g, ',');
        const localInst = (eq.local_instalacao || "---").replace(/;/g, ',');
        const tipo = (eq.tipo || "OUTROS").replace(/;/g, ',');
        const modelo = (eq.modelo || "N/I").replace(/;/g, ',');
        const etiqueta = (eq.nome || "Tag").replace(/;/g, ',');
        const serie = (eq.numero_serie || "N/I").replace(/;/g, ',');
        const cert = (eq.numero_certificado || "N/I").replace(/;/g, ',');
        const justificativa = (d.justificativa || (isAlert ? "Sem justificativa" : "OK")).replace(/;/g, ',');
        const respUser = (d.justificativa_usuario || (isAlert ? "N/A" : "OK")).replace(/;/g, ',');
        const rota = (d.rota_momento || "---").replace(/;/g, ',');
        const motorista = (d.motorista_momento || "---").replace(/;/g, ',');

        csv += `${unidade};${setor};${localInst};${tipo};${modelo};${etiqueta};${serie};${cert};${dataStr};${horaStr};${tempVal};${humVal};${statusStr};${justificativa};${respUser};${rangeMin.toFixed(1)};${rangeMax.toFixed(1)};${mediaTemp};${rota};${motorista}\n`;
    });

    const blob = new Blob(["\ufeff" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dataSim = new Date().toLocaleDateString('pt-BR').replace(/\//g, '.');

    link.setAttribute("href", url);
    link.setAttribute("download", `Dossie_Auditoria_${eq.nome || 'Ativo'}_${dataSim}.csv`.replace(/\s+/g, '_'));
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    ToastComponent.show("CSV Completo de Auditoria exportado!", "success");
}

function limparInstancias() {
    if (chartTemp) { chartTemp.destroy(); chartTemp = null; }
    if (chartHum) { chartHum.destroy(); chartHum = null; }
}

function renderCharts(dados, min, max, isFixo = false) {
    const labels = dados.map(d => {
        const dt = new Date(Number(d.ts));
        return (isCustomFilter || currentPeriod > 24) ? dt.toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'}) : dt.toLocaleString('pt-BR', {hour:'2-digit', minute:'2-digit'});
    });

    const ctxTemp = document.getElementById('chartTemp');
    if (ctxTemp) {
        chartTemp = new Chart(ctxTemp, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Temperatura',
                        data: dados.map(d => d.temp),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.05)',
                        borderWidth: 2,
                        pointRadius: 0,
                        pointHoverRadius: 6,
                        pointHitRadius: 15,
                        pointBackgroundColor: dados.map(d => (d.temp < min || d.temp > max) ? '#ef4444' : '#10b981'),
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2,
                        tension: 0.3,
                        fill: true
                    },
                    { data: new Array(dados.length).fill(max), borderColor: 'rgba(239, 68, 68, 0.4)', borderWidth: 1.5, borderDash: [5, 5], pointRadius: 0, fill: false },
                    { data: new Array(dados.length).fill(min), borderColor: 'rgba(59, 130, 246, 0.4)', borderWidth: 1.5, borderDash: [5, 5], pointRadius: 0, fill: false }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                layout: { padding: { top: 10 } },
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: true }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { font: { size: 9, weight: 'bold' }, color: '#94a3b8', maxTicksLimit: 10 } },
                    y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 9, weight: 'bold' }, color: '#64748b' }, suggestedMin: min - 2, suggestedMax: max + 2 }
                }
            }
        });
    }

    if (!isFixo) {
        const ctxHum = document.getElementById('chartHum');
        if (ctxHum) {
            chartHum = new Chart(ctxHum, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        {
                            data: dados.map(d => d.hum),
                            borderColor: '#3b82f6',
                            backgroundColor: 'rgba(59, 130, 246, 0.05)',
                            borderWidth: 2,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            pointHitRadius: 15,
                            pointBackgroundColor: dados.map(d => (d.hum < 30 || d.hum > 80) ? '#ef4444' : '#3b82f6'),
                            pointBorderColor: '#fff',
                            pointBorderWidth: 2,
                            tension: 0.3,
                            fill: true
                        },
                        { data: new Array(dados.length).fill(80), borderColor: 'rgba(59, 130, 246, 0.2)', borderWidth: 1, borderDash: [5, 5], pointRadius: 0, fill: false },
                        { data: new Array(dados.length).fill(30), borderColor: 'rgba(59, 130, 246, 0.2)', borderWidth: 1, borderDash: [5, 5], pointRadius: 0, fill: false }
                    ]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    layout: { padding: { top: 10 } },
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: { display: false },
                        tooltip: { enabled: true }
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { font: { size: 9, weight: 'bold' }, color: '#94a3b8', maxTicksLimit: 10 } },
                        y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 9, weight: 'bold' }, color: '#64748b' }, min: 0, max: 100 }
                    }
                }
            });
        }
    }
}
