// Módulo de Geração e Impressão de Relatórios (js/services/relatoriosService.js)
import { collection, getDocs, doc, getDoc, query, where, orderBy, collectionGroup, limit } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { dbLeituras } from '../firebase-leituras-config.js';

export async function renderRelatoriosView(containerId, macSelecionadoParam = null) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const agora = new Date();
    const dataAtualPadrao = agora.toISOString().split('T')[0];

    if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
    }

    // Estilo CSS de impressão corrigido para ocultar o painel de filtros e exibir perfeitamente o relatório
    if (!document.getElementById('print-style-relatorio')) {
        const stylePrint = document.createElement('style');
        stylePrint.id = 'print-style-relatorio';
        stylePrint.innerHTML = `
            @media print {
                /* Oculta tudo que pertence à navegação, topo e formulários de filtro */
                header, nav, aside, footer, .no-print {
                    display: none !important;
                }
                body {
                    background: white !important;
                    color: black !important;
                    margin: 0 !important;
                    padding: 0 !important;
                }
                /* Garante que a área de impressão ocupe a página inteira limpa */
                #areaImpressao {
                    display: block !important;
                    position: static !important;
                    width: 100% !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    border: none !important;
                    box-shadow: none !important;
                }
                /* Evita quebras ruins nas tabelas */
                tr { page-break-inside: avoid; }
            }
        `;
        document.head.appendChild(stylePrint);
    }

    container.innerHTML = `
        <div class="space-y-6 max-w-6xl mx-auto pb-12">
            <!-- Cabeçalho Principal -->
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-xl shadow-sm border border-slate-200 gap-4 no-print">
                <div>
                    <h3 class="text-lg font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-file-invoice text-blue-600 mr-2.5"></i> Central de Relatórios e Auditoria Técnica
                    </h3>
                    <p class="text-xs text-slate-500 mt-1">Defina os filtros de período e parâmetros para gerar, auditar e exportar relatórios operacionais completos.</p>
                </div>
                <div class="flex items-center gap-3 flex-wrap">
                    <button id="btnAtualizarDados" class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg text-xs transition flex items-center shadow-sm cursor-pointer">
                        <i class="fa-solid fa-rotate mr-2"></i> Atualizar Dados
                    </button>
                    <button id="btnExportarExcel" class="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-4 py-2.5 rounded-lg text-xs transition flex items-center shadow-sm cursor-pointer">
                        <i class="fa-solid fa-file-excel mr-2"></i> Baixar Excel (CSV)
                    </button>
                    <button id="btnImprimirRelatorio" class="bg-slate-800 hover:bg-slate-900 text-white font-semibold px-5 py-2.5 rounded-lg text-xs transition flex items-center shadow-sm cursor-pointer">
                        <i class="fa-solid fa-print mr-2"></i> Imprimir / PDF
                    </button>
                </div>
            </div>

            <!-- Formulário Profissional de Parâmetros e Filtros -->
            <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-6 no-print">
                <div class="flex justify-between items-center border-b border-slate-100 pb-3">
                    <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
                        <i class="fa-solid fa-filter text-blue-600 mr-2"></i> Parâmetros de Emissão e Período
                    </h4>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                    <!-- Equipamento -->
                    <div class="md:col-span-3">
                        <label class="block font-bold text-slate-700 uppercase mb-1">Equipamento / Tag (MAC)</label>
                        <select id="relatorioEquipamento" class="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium text-slate-800">
                            <option value="">Carregando equipamentos...</option>
                        </select>
                    </div>

                    <!-- Coluna 1: Período Inicial + Limites -->
                    <div class="space-y-4">
                        <div class="bg-slate-50/70 p-4 rounded-lg border border-slate-200/80 space-y-3">
                            <span class="block font-bold text-blue-900 uppercase tracking-wide text-[11px]">
                                <i class="fa-solid fa-hourglass-start mr-1 text-blue-600"></i> Início do Relatório
                            </span>
                            <div>
                                <label class="block font-semibold text-slate-600 mb-1 text-[11px]">Data Inicial</label>
                                <input type="date" id="dataInicioFiltro" value="${dataAtualPadrao}" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-600 mb-1 text-[11px]">Horário Inicial</label>
                                <input type="time" id="horaInicioFiltro" value="" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white">
                            </div>
                        </div>

                        <!-- LIMITES DE ALERTA -->
                        <div class="bg-blue-50/50 p-4 rounded-lg border border-blue-100 space-y-3">
                            <span class="block font-bold text-blue-900 uppercase tracking-wide text-[11px]">
                                <i class="fa-solid fa-triangle-exclamation mr-1 text-blue-600"></i> Limites de Alerta
                            </span>
                            
                            <div class="space-y-1">
                                <span class="text-[10px] font-bold text-slate-700 uppercase">Temperatura (ºC)</span>
                                <div class="grid grid-cols-2 gap-2">
                                    <div><input type="number" step="0.1" id="alertaMinInput" value="2" placeholder="Mín" class="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-center text-xs bg-white"></div>
                                    <div><input type="number" step="0.1" id="alertaMaxInput" value="8" placeholder="Máx" class="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-center text-xs bg-white"></div>
                                </div>
                            </div>

                            <div class="space-y-1 pt-1">
                                <span class="text-[10px] font-bold text-slate-700 uppercase">Umidade (%)</span>
                                <div class="grid grid-cols-2 gap-2">
                                    <div><input type="number" step="0.1" id="alertaHumMinInput" value="" placeholder="Mín" class="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-center text-xs bg-white"></div>
                                    <div><input type="number" step="0.1" id="alertaHumMaxInput" value="" placeholder="Máx" class="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-center text-xs bg-white"></div>
                                </div>
                            </div>

                            <div class="pt-1">
                                <button id="btnSalvarLimites" class="w-full bg-slate-700 hover:bg-slate-800 text-white font-bold py-1.5 px-3 rounded-md text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm">
                                    <i class="fa-solid fa-floppy-disk"></i> Salvar Limites no Relatório
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Coluna 2: Período Final + Configurações e Botão Gerar -->
                    <div class="space-y-4 flex flex-col justify-between">
                        <div class="bg-slate-50/70 p-4 rounded-lg border border-slate-200/80 space-y-3">
                            <span class="block font-bold text-blue-900 uppercase tracking-wide text-[11px]">
                                <i class="fa-solid fa-hourglass-end mr-1 text-blue-600"></i> Fim do Relatório
                            </span>
                            <div>
                                <label class="block font-semibold text-slate-600 mb-1 text-[11px]">Data Final</label>
                                <input type="date" id="dataFimFiltro" value="${dataAtualPadrao}" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-600 mb-1 text-[11px]">Horário Final</label>
                                <input type="time" id="horaFimFiltro" value="" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white">
                            </div>
                        </div>

                        <div class="space-y-3 bg-slate-50/50 p-4 rounded-lg border border-slate-200">
                            <div>
                                <label class="block font-bold text-slate-700 uppercase mb-1">Tipo de Relatório</label>
                                <select id="relatorioTipo" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium">
                                    <option value="Geral de Monitoramento">Monitoramento Geral</option>
                                    <option value="Manutenção Corretiva / Preventiva">Manutenção (Preventiva/Corretiva)</option>
                                    <option value="Auditoria e Conformidade">Auditoria e Conformidade</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-bold text-slate-700 uppercase mb-1">Técnico Responsável</label>
                                <input type="text" id="relatorioResponsavel" placeholder="Nome do técnico" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white">
                            </div>
                            <div>
                                <button id="btnGerarRelatorio" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg shadow-sm transition flex items-center justify-center gap-2 cursor-pointer">
                                    <i class="fa-solid fa-magnifying-glass-chart"></i> Gerar Relatório
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Coluna 3: MAPA INTERATIVO -->
                    <div class="bg-slate-50 p-4 rounded-lg border border-slate-200 flex flex-col justify-between h-full min-h-[340px]">
                        <div class="flex justify-between items-center mb-2">
                            <span class="block font-bold text-blue-900 uppercase tracking-wide text-[11px]">
                                <i class="fa-solid fa-map-location-dot mr-1 text-blue-600"></i> Rota / Localizações no Período
                            </span>
                            <span id="mapaContador" class="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-medium">0 pontos</span>
                        </div>
                        <div id="mapaRelatorio" class="w-full flex-1 rounded-lg border border-slate-300 z-0 min-h-[260px] bg-slate-100 flex items-center justify-center text-slate-400 text-xs text-center p-2">
                            <span><i class="fa-solid fa-map text-base block mb-1"></i> O mapa será exibido após gerar o relatório com um equipamento selecionado.</span>
                        </div>
                    </div>

                    <div class="md:col-span-3">
                        <label class="block font-bold text-slate-700 uppercase mb-1 text-xs">Observações / Laudo Técnico</label>
                        <textarea id="relatorioObservacoes" rows="2" placeholder="Insira considerações finais, laudos ou detalhes adicionais..." class="w-full px-3 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs"></textarea>
                    </div>
                </div>
            </div>

            <!-- PRÉ-VISUALIZAÇÃO DA FOLHA DE IMPRESSÃO / PDF -->
            <div id="areaImpressao" class="bg-white p-8 rounded-xl shadow-sm border border-slate-200 space-y-6">
                
                <table class="w-full border-collapse border border-slate-900 mb-4 text-center">
                    <tbody>
                        <tr>
                            <td class="border border-slate-900 p-4 w-1/6 font-extrabold bg-slate-100 text-base">4MALL</td>
                            <td class="border border-slate-900 p-0">
                                <table class="w-full border-collapse">
                                    <thead>
                                        <tr class="bg-slate-100 border-b border-slate-900">
                                            <th class="border-r border-slate-900 p-2 text-xs font-bold">Unidade / Rota</th>
                                            <th class="border-r border-slate-900 p-2 text-xs font-bold">Motorista</th>
                                            <th class="p-2 text-xs font-bold">Equipamento (MAC)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td id="infoRota" class="border-r border-slate-900 p-2 text-xs font-medium">Não atribuída</td>
                                            <td id="infoMotorista" class="border-r border-slate-900 p-2 text-xs font-medium">Não atribuído</td>
                                            <td id="infoMac" class="p-2 text-xs font-bold text-blue-600">--</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>
                        </tr>
                        <tr>
                            <td colspan="2" class="border border-slate-900 p-0">
                                <table class="w-full border-collapse text-center">
                                    <thead>
                                        <tr class="bg-slate-100 border-b border-slate-900">
                                            <th class="border-r border-slate-900 p-2 text-xs font-bold w-1/2">Início do Período Filtrado</th>
                                            <th class="p-2 text-xs font-bold w-1/2">Fim do Período Filtrado</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td id="dataInicio" class="border-r border-slate-900 p-2 text-xs">--</td>
                                            <td id="dataFim" class="p-2 text-xs">--</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <div class="bg-slate-300 text-slate-900 px-3 py-1 font-bold text-xs border border-slate-900 border-b-0 uppercase tracking-wider text-center">
                    Dados Estatísticos do Equipamento no Período
                </div>
                <table class="w-full border-collapse border border-slate-900 mb-6 text-center text-xs">
                    <thead>
                        <tr class="bg-slate-100 border-b border-slate-900">
                            <th class="border border-slate-900 p-2">Parâmetro</th>
                            <th class="border border-slate-900 p-2">Maior</th>
                            <th class="border border-slate-900 p-2">Menor</th>
                            <th class="border border-slate-900 p-2">Alerta Mín.</th>
                            <th class="border border-slate-900 p-2">Alerta Máx.</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td class="border border-slate-900 p-2 font-bold bg-slate-50">Temperatura Interna</td>
                            <td id="maiorTemp" class="border border-slate-900 p-2">--</td>
                            <td id="menorTemp" class="border border-slate-900 p-2">--</td>
                            <td id="displayAlertaMin" class="border border-slate-900 p-2 font-bold text-blue-700">2 °C</td>
                            <td id="displayAlertaMax" class="border border-slate-900 p-2 font-bold text-blue-700">8 °C</td>
                        </tr>
                        <tr>
                            <td class="border border-slate-900 p-2 font-bold bg-slate-50">Umidade Interna</td>
                            <td id="maiorHum" class="border border-slate-900 p-2">--</td>
                            <td id="menorHum" class="border border-slate-900 p-2">--</td>
                            <td id="displayAlertaHumMin" class="border border-slate-900 p-2 font-bold text-blue-700">--</td>
                            <td id="displayAlertaHumMax" class="border border-slate-900 p-2 font-bold text-blue-700">--</td>
                        </tr>
                    </tbody>
                </table>

                <div class="bg-slate-300 text-slate-900 px-3 py-1 font-bold text-xs border border-slate-900 border-b-0 uppercase tracking-wider text-center">
                    Registros Coletados
                </div>
                <div id="loadingTabela" class="p-6 text-center text-blue-600 text-xs border border-slate-900 bg-white">
                    <i class="fa-solid fa-triangle-exclamation mr-2"></i> Selecione um equipamento/tag acima e clique em "Gerar Relatório"...
                </div>
                <div class="overflow-x-auto">
                    <table id="tabelaDados" class="w-full border-collapse border border-slate-900 text-xs hidden">
                        <thead>
                            <tr class="bg-slate-100 border-b border-slate-900">
                                <th class="border border-slate-900 p-2 text-left w-1/4">Data / Hora</th>
                                <th class="border border-slate-900 p-2 text-center w-1/6">Temp. ºC</th>
                                <th class="border border-slate-900 p-2 text-center w-1/6">Umidade %</th>
                                <th class="border border-slate-900 p-2 text-center w-1/6">Status</th>
                                <th class="border border-slate-900 p-2 text-left w-1/6">Justificativa</th>
                                <th class="border border-slate-900 p-2 text-left w-1/6">Justificado Por</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyHistorico">
                            <!-- Preenchido via JS -->
                        </tbody>
                    </table>
                </div>

                <div class="pt-4">
                    <span class="block text-slate-400 uppercase font-bold text-[10px] mb-1">Observações / Laudo Registrado:</span>
                    <p id="previewObs" class="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg min-h-[50px] border border-slate-100 italic">Nenhuma observação informada.</p>
                </div>

                <div class="pt-8 grid grid-cols-2 gap-8 text-center text-xs mt-12">
                    <div class="border-t border-slate-400 pt-2">
                        <p class="font-bold text-slate-700">Assinatura do Técnico Responsável</p>
                        <p id="assinaturaTecnico" class="text-slate-500 text-[11px]">-</p>
                    </div>
                    <div class="border-t border-slate-400 pt-2">
                        <p class="font-bold text-slate-700">Gestão / Coordenação</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    const selectEquipamento = document.getElementById('relatorioEquipamento');
    let dadosCache = [];
    let mapaInstancia = null;
    let camadaMarkers = null;

    async function garantirLeafletCarregado() {
        if (window.L) return window.L;
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.onload = () => resolve(window.L);
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    async function obterRotaNasRuas(pontos) {
        if (pontos.length < 2) return [];
        let pontosRota = pontos;
        if (pontos.length > 50) {
            const passo = Math.ceil(pontos.length / 45);
            pontosRota = pontos.filter((_, idx) => idx === 0 || idx === pontos.length - 1 || idx % passo === 0);
        }
        const coordsStr = pontosRota.map(p => `${p.lonVal},${p.latVal}`).join(';');
        const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;
        try {
            const response = await fetch(url);
            const data = await response.json();
            if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
                return data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
            }
        } catch (e) {}
        return pontos.map(p => [p.latVal, p.lonVal]);
    }

    async function atualizarMapaComCoordenadas(dados) {
        const L = await garantirLeafletCarregado();
        const containerMapa = document.getElementById('mapaRelatorio');
        if (mapaInstancia) {
            mapaInstancia.remove();
            mapaInstancia = null;
            camadaMarkers = null;
        }
        containerMapa.innerHTML = `<div id="mapaDivReal" class="w-full h-full rounded-lg min-h-[260px]"></div>`;

        const pontosComCoordenadas = dados.map(d => {
            const lat = d.location?.lat ?? d.lat;
            const lon = d.location?.lon ?? d.location?.lng ?? d.lon ?? d.lng;
            return { ...d, latVal: lat, lonVal: lon };
        }).filter(d => d.latVal != null && d.lonVal != null && !isNaN(d.latVal) && !isNaN(d.lonVal));

        document.getElementById('mapaContador').innerText = `${pontosComCoordenadas.length} pontos com GPS`;

        if (pontosComCoordenadas.length === 0) {
            containerMapa.innerHTML = `<div class="text-slate-500 text-xs text-center p-4"><i class="fa-solid fa-triangle-exclamation text-amber-500 text-base block mb-1"></i> Nenhum registro com dados de GPS encontrado neste período.</div>`;
            return;
        }

        const primeiraCoord = [pontosComCoordenadas[0].latVal, pontosComCoordenadas[0].lonVal];
        mapaInstancia = L.map('mapaDivReal').setView(primeiraCoord, 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapaInstancia);
        camadaMarkers = L.layerGroup().addTo(mapaInstancia);

        pontosComCoordenadas.forEach((d, index) => {
            const latLng = [d.latVal, d.lonVal];
            const numeroSequencial = index + 1;
            const corFundo = index === 0 ? '#10b981' : (index === pontosComCoordenadas.length - 1 ? '#ef4444' : '#2563eb');
            const iconeCustom = L.divIcon({
                className: 'custom-div-icon-num',
                html: `<div style="background-color: ${corFundo}; color: white; width: 22px; height: 22px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold;">${numeroSequencial}</div>`,
                iconSize: [22, 22],
                iconAnchor: [11, 11]
            });
            const marker = L.marker(latLng, { icon: iconeCustom });
            camadaMarkers.addLayer(marker);
        });

        if (pontosComCoordenadas.length > 1) {
            const rotaRuasCoords = await obterRotaNasRuas(pontosComCoordenadas);
            const polyline = L.polyline(rotaRuasCoords.length > 0 ? rotaRuasCoords : pontosComCoordenadas.map(d => [d.latVal, d.lonVal]), { color: '#2563eb', weight: 4.5 });
            camadaMarkers.addLayer(polyline);
            mapaInstancia.fitBounds(polyline.getBounds(), { padding: [30, 30] });
        }
        setTimeout(() => { if (mapaInstancia) mapaInstancia.invalidateSize(); }, 150);
    }

    function aplicarLimitesNaTela() {
        const alertaMinVal = parseFloat(document.getElementById('alertaMinInput').value);
        const alertaMaxVal = parseFloat(document.getElementById('alertaMaxInput').value);
        const alertaHumMinVal = parseFloat(document.getElementById('alertaHumMinInput').value);
        const alertaHumMaxVal = parseFloat(document.getElementById('alertaHumMaxInput').value);

        document.getElementById('displayAlertaMin').innerText = !isNaN(alertaMinVal) ? `${alertaMinVal} °C` : '--';
        document.getElementById('displayAlertaMax').innerText = !isNaN(alertaMaxVal) ? `${alertaMaxVal} °C` : '--';
        document.getElementById('displayAlertaHumMin').innerText = !isNaN(alertaHumMinVal) ? `${alertaHumMinVal} %` : '--';
        document.getElementById('displayAlertaHumMax').innerText = !isNaN(alertaHumMaxVal) ? `${alertaHumMaxVal} %` : '--';

        if (dadosCache.length > 0) preencherTabelaEstatisticas(dadosCache);
    }

    try {
        const qGroup = query(collectionGroup(dbLeituras, "historico"), orderBy("ts", "desc"), limit(150));
        const snapGroup = await getDocs(qGroup);
        const macsUnicos = new Set();
        snapGroup.forEach(docSnap => {
            const macId = docSnap.ref.parent.parent.id;
            if (macId) macsUnicos.add(macId);
        });

        if (macsUnicos.size > 0) {
            selectEquipamento.innerHTML = `<option value="">Selecione o Equipamento / Tag (MAC)...</option>`;
            for (const macId of macsUnicos) {
                let nomeEq = macId;
                try {
                    const macSnap = await getDoc(doc(dbLeituras, "leituras", macId));
                    if (macSnap.exists()) {
                        const data = macSnap.data();
                        nomeEq = data.nome || data.nomeEquipamento || data.descricao || macId;
                    }
                } catch (e) {}
                selectEquipamento.innerHTML += `<option value="${macId}">${nomeEq} (${macId})</option>`;
            }
            
            // SELEÇÃO AUTOMÁTICA DO MAC PASSADO POR PARÂMETRO
            if (macSelecionadoParam) {
                selectEquipamento.value = macSelecionadoParam;
            }
        } else {
            selectEquipamento.innerHTML = `<option value="">Nenhum equipamento encontrado no banco</option>`;
        }
    } catch (err) {
        selectEquipamento.innerHTML = `<option value="">Erro ao buscar equipamentos</option>`;
    }

    function preencherTabelaEstatisticas(dados) {
        const tbodyEl = document.getElementById('tbodyHistorico');
        tbodyEl.innerHTML = '';

        const alertaMinVal = parseFloat(document.getElementById('alertaMinInput').value);
        const alertaMaxVal = parseFloat(document.getElementById('alertaMaxInput').value);
        const alertaHumMinVal = parseFloat(document.getElementById('alertaHumMinInput').value);
        const alertaHumMaxVal = parseFloat(document.getElementById('alertaHumMaxInput').value);

        const temperaturas = dados.map(d => d.temp).filter(t => t != null);
        const maiorTemp = temperaturas.length > 0 ? Math.max(...temperaturas).toFixed(2) : '--';
        const menorTemp = temperaturas.length > 0 ? Math.min(...temperaturas).toFixed(2) : '--';

        const umidades = dados.map(d => d.hum).filter(h => h != null);
        const maiorHum = umidades.length > 0 ? Math.max(...umidades).toFixed(2) : '--';
        const menorHum = umidades.length > 0 ? Math.min(...umidades).toFixed(2) : '--';

        document.getElementById('dataInicio').innerText = dados.length > 0 ? new Date(dados[dados.length - 1].ts).toLocaleString() : '--';
        document.getElementById('dataFim').innerText = dados.length > 0 ? new Date(dados[0].ts).toLocaleString() : '--';

        document.getElementById('maiorTemp').innerText = maiorTemp !== '--' ? `${maiorTemp} °C` : '--';
        document.getElementById('menorTemp').innerText = menorTemp !== '--' ? `${menorTemp} °C` : '--';
        document.getElementById('maiorHum').innerText = maiorHum !== '--' ? `${maiorHum} %` : '--';
        document.getElementById('menorHum').innerText = menorHum !== '--' ? `${menorHum} %` : '--';

        dados.forEach(d => {
            const tempVal = d.temp != null ? parseFloat(d.temp) : null;
            const humVal = d.hum != null ? parseFloat(d.hum) : null;
            
            let isAlerta = false;
            if (!isNaN(alertaMinVal) && tempVal !== null && tempVal < alertaMinVal) isAlerta = true;
            if (!isNaN(alertaMaxVal) && tempVal !== null && tempVal > alertaMaxVal) isAlerta = true;
            if (!isNaN(alertaHumMinVal) && humVal !== null && humVal < alertaHumMinVal) isAlerta = true;
            if (!isNaN(alertaHumMaxVal) && humVal !== null && humVal > alertaHumMaxVal) isAlerta = true;

            tbodyEl.innerHTML += `
                <tr style="border-bottom: 1px solid #000;">
                    <td style="border: 1px solid #000; padding: 6px;">${new Date(d.ts).toLocaleString()}</td>
                    <td style="border: 1px solid #000; padding: 6px; text-align: center;">${tempVal !== null ? tempVal.toFixed(2) : '--'}</td>
                    <td style="border: 1px solid #000; padding: 6px; text-align: center;">${humVal !== null ? humVal.toFixed(2) : '--'}</td>
                    <td style="border: 1px solid #000; padding: 6px; text-align: center; color: ${isAlerta ? 'red' : 'green'}; font-weight: bold;">${isAlerta ? 'Alerta' : 'Normal'}</td>
                    <td style="border: 1px solid #000; padding: 6px;">${d.justificativa || '-'}</td>
                    <td style="border: 1px solid #000; padding: 6px;">${d.justificadoPor || '-'}</td>
                </tr>
            `;
        });
    }

    async function carregarDadosRelatorio() {
        const macId = selectEquipamento.value;
        const dataInicioStr = document.getElementById('dataInicioFiltro').value;
        const horaInicioStr = document.getElementById('horaInicioFiltro').value;
        const dataFimStr = document.getElementById('dataFimFiltro').value;
        const horaFimStr = document.getElementById('horaFimFiltro').value;

        if (!macId) {
            alert('Por favor, selecione um equipamento.');
            return;
        }

        let tsInicio = 0;
        if (dataInicioStr) {
            const hInicio = horaInicioStr ? horaInicioStr : '00:00';
            tsInicio = new Date(`${dataInicioStr}T${hInicio}:00`).getTime();
        }

        let tsFim = Number.MAX_SAFE_INTEGER;
        if (dataFimStr) {
            const hFim = horaFimStr ? horaFimStr : '23:59';
            tsFim = new Date(`${dataFimStr}T${hFim}:59`).getTime();
        }

        document.getElementById('loadingTabela').innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i> Carregando registros do Firebase...`;
        document.getElementById('loadingTabela').classList.remove('hidden');
        document.getElementById('tabelaDados').classList.add('hidden');

        try {
            const histRef = collection(dbLeituras, "leituras", macId, "historico");
            const q = query(histRef, orderBy("ts", "desc"), limit(500));
            const querySnapshot = await getDocs(q);

            dadosCache = [];
            querySnapshot.forEach(docSnap => {
                const d = docSnap.data();
                if (d.ts && d.ts >= tsInicio && d.ts <= tsFim) {
                    dadosCache.push(d);
                }
            });

            if (dadosCache.length === 0) {
                document.getElementById('loadingTabela').innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-2"></i> Nenhum registro encontrado para o período selecionado.`;
                document.getElementById('tabelaDados').classList.add('hidden');
            } else {
                document.getElementById('loadingTabela').classList.add('hidden');
                document.getElementById('tabelaDados').classList.remove('hidden');
                preencherTabelaEstatisticas(dadosCache);
                atualizarMapaComCoordenadas(dadosCache);
            }

            const macSnap = await getDoc(doc(dbLeituras, "leituras", macId));
            if (macSnap.exists()) {
                const info = macSnap.data();
                document.getElementById('infoRota').innerText = info.rota || info.unidade || 'Não atribuída';
                document.getElementById('infoMotorista').innerText = info.motorista || info.responsavel || 'Não atribuído';
                document.getElementById('infoMac').innerText = macId;
            } else {
                document.getElementById('infoRota').innerText = 'Não atribuída';
                document.getElementById('infoMotorista').innerText = 'Não atribuído';
                document.getElementById('infoMac').innerText = macId;
            }

        } catch (error) {
            console.error("Erro ao carregar dados do relatório:", error);
            document.getElementById('loadingTabela').innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-2 text-red-500"></i> Erro ao carregar dados do Firebase.`;
        }
    }

    document.getElementById('btnGerarRelatorio').addEventListener('click', carregarDadosRelatorio);
    document.getElementById('btnAtualizarDados').addEventListener('click', carregarDadosRelatorio);
    document.getElementById('btnSalvarLimites').addEventListener('click', aplicarLimitesNaTela);

    document.getElementById('relatorioResponsavel').addEventListener('input', (e) => {
        const val = e.target.value.trim();
        document.getElementById('assinaturaTecnico').innerText = val !== '' ? val : '-';
    });

    document.getElementById('relatorioObservacoes').addEventListener('input', (e) => {
        const val = e.target.value.trim();
        document.getElementById('previewObs').innerText = val !== '' ? val : 'Nenhuma observação informada.';
    });

    document.getElementById('btnImprimirRelatorio').addEventListener('click', () => {
        window.print();
    });

    document.getElementById('btnExportarExcel').addEventListener('click', () => {
        if (dadosCache.length === 0) {
            alert('Não há dados para exportar. Gere o relatório primeiro.');
            return;
        }
        let csvContent = "data:text/csv;charset=utf-8,Data/Hora;Temperatura (C);Umidade (%);Status;Justificativa;Justificado Por\n";
        dadosCache.forEach(d => {
            const dataHora = new Date(d.ts).toLocaleString();
            const temp = d.temp != null ? d.temp : '';
            const hum = d.hum != null ? d.hum : '';
            const status = 'Normal';
            const just = d.justificativa || '';
            const justPor = d.justificadoPor || '';
            csvContent += `"${dataHora}";"${temp}";"${hum}";"${status}";"${just}";"${justPor}"\n`;
        });
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `relatorio_${selectEquipamento.value}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // AUTO-GERAR SE JÁ HOUVER UM MAC SELECIONADO NA ENTRADA
    if (macSelecionadoParam) {
        setTimeout(() => {
            carregarDadosRelatorio();
        }, 500);
    }
}