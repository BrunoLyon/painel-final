// js/services/rotaService.js - Motor de Trajetória Sênior v2026.ULTIMATE (Clean + Satélite)
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

let mapInstance = null;
let pathLine = null;
let markersLayer = null;

export async function renderRotaView(containerId, macPreSelecionado = null) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const d = new Date();
    const hoje = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER TÉCNICO -->
            <div class="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
                <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-end">
                    <div class="xl:col-span-3">
                        <label class="block text-[10px] font-black text-slate-500 uppercase mb-2 tracking-[0.2em] ml-1">Equipamento</label>
                        <select id="selectRotaMac" class="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-600/5 transition-all text-xs shadow-sm"></select>
                    </div>

                    <div class="xl:col-span-3">
                        <label class="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1">Data da Rota</label>
                        <input type="date" id="rotaDataBusca" value="${hoje}" class="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs">
                    </div>

                    <div class="xl:col-span-3">
                        <label class="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1">Intervalo de Horário</label>
                        <div class="flex gap-2">
                            <input type="time" id="rotaHoraInicio" value="00:00" class="w-1/2 px-2 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs" title="Início">
                            <input type="time" id="rotaHoraFim" value="23:59" class="w-1/2 px-2 py-3 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-800 text-xs" title="Fim">
                        </div>
                    </div>

                    <div class="xl:col-span-3">
                        <button id="btnFiltrarRota" class="w-full py-4 bg-blue-600 text-white font-black rounded-2xl text-[10px] uppercase shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition active:scale-95">
                            <i class="fa-solid fa-location-crosshairs mr-2"></i> Mapear Trajeto
                        </button>
                    </div>
                </div>

                <div id="infoEquipamento" class="hidden mt-8 pt-8 border-t border-slate-50 grid grid-cols-2 md:grid-cols-5 gap-6 animate-slideUp">
                    <div><p class="text-[9px] font-black text-slate-400 uppercase mb-1">Dispositivo</p><p id="dispNome" class="text-sm font-black text-slate-800 truncate">--</p></div>
                    <div><p class="text-[9px] font-black text-slate-400 uppercase mb-1">Unidade</p><p id="dispUnidade" class="text-sm font-black text-slate-800 truncate">--</p></div>
                    <div><p class="text-[9px] font-black text-slate-400 uppercase mb-1">Setor</p><p id="dispSetor" class="text-sm font-black text-slate-800 truncate">--</p></div>
                    <div><p class="text-[9px] font-black text-slate-400 uppercase mb-1">Motorista</p><p id="dispMotorista" class="text-sm font-black text-slate-800 truncate">--</p></div>
                    <div class="text-center bg-slate-50 rounded-2xl p-3 border border-slate-100">
                        <p class="text-[9px] font-black text-slate-400 uppercase mb-1">Leituras</p>
                        <p id="countPontos" class="text-xl font-black text-blue-600">0</p>
                    </div>
                </div>
            </div>

            <!-- MAPA -->
            <div class="bg-white p-2 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden relative">
                <div id="mapaRota" class="w-full h-[600px] rounded-[2.2rem] z-0 bg-slate-50"></div>
                <div id="mapLoading" class="hidden absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
                    <div class="flex flex-col items-center gap-2">
                        <div class="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-[10px] font-black text-slate-500 uppercase tracking-widest">Processando Inteligência...</p>
                    </div>
                </div>
            </div>
        </div>

        <style>
            .marker-base { border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 10px; color: white; box-shadow: 0 4px 10px rgba(0,0,0,0.2); }
            .marker-start { background: #3b82f6 !important; width: 26px !important; height: 26px !important; border-radius: 12px 12px 0 12px; transform: rotate(45deg); }
            .marker-start span { transform: rotate(-45deg); }
            .marker-waypoint { background: #2563eb; width: 22px; height: 22px; }
            .marker-last { background: #10b981 !important; width: 32px !important; height: 32px !important; font-size: 14px; border: 4px solid white; box-shadow: 0 0 20px rgba(16, 185, 129, 0.4); }
            .leaflet-popup-content-wrapper { border-radius: 16px; padding: 0; }
        </style>
    `;

    if (mapInstance) { mapInstance.remove(); mapInstance = null; }

    setTimeout(() => {
        // Opção 1: OpenStreetMap Standard (Gratuito e sem marcas d'água)
        const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        });

        // Opção 2: Satélite (Esri World Imagery)
        const esriSatellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EBP, and the GIS User Community'
        });

        mapInstance = L.map('mapaRota', {
            zoomControl: true,
            layers: [osmLayer] // Mapa padrão inicial
        }).setView([-23.5505, -46.6333], 12);

        // Adiciona Controle de Camadas
        const baseMaps = {
            "<i class='fa-solid fa-map text-blue-500 mr-1'></i> Mapa Padrão": osmLayer,
            "<i class='fa-solid fa-satellite text-emerald-500 mr-1'></i> Satélite": esriSatellite
        };
        L.control.layers(baseMaps, null, { position: 'topright' }).addTo(mapInstance);

        markersLayer = L.layerGroup().addTo(mapInstance);
        carregarListaTags(macPreSelecionado);
    }, 200);

    async function carregarListaTags(preMac) {
        const eqsAll = await DataService.buscarPainelCompleto();

        // FILTRO DE SEGURANÇA: Apenas equipamentos móveis (exclui sondas e tags fixas)
        const eqs = eqsAll.filter(e => e.modelo !== 'Tag Fixa' && e.modelo !== 'TAG FIXA' && e.modelo !== 'T SONDA' && e.modelo !== 'TH SONDA' && e.modelo !== 'Padrão Sonda');

        const select = document.getElementById('selectRotaMac');
        if (!select) return;

        const unidadesUnicas = [...new Set(eqs.map(e => e.unidade_nome || 'Sem Unidade'))].sort();
        let options = '<option value="">Escolha um dispositivo...</option>';

        unidadesUnicas.forEach(uniNome => {
            const eqsDaUni = eqs.filter(e => (e.unidade_nome || 'Sem Unidade') === uniNome);
            if (eqsDaUni.length > 0) {
                options += `<optgroup label="${uniNome}">`;
                eqsDaUni.forEach(e => {
                    options += `<option value="${e.mac}" ${e.mac === preMac ? 'selected' : ''}>${e.nome_exibicao} (${e.mac.slice(-4)})</option>`;
                });
                options += `</optgroup>`;
            }
        });

        select.innerHTML = options;
        if (preMac) executarBusca();
    }

    async function executarBusca() {
        const mac = document.getElementById('selectRotaMac').value;
        if (!mac) { ToastComponent.show("Selecione um equipamento", "warning"); return; }

        const dataSelecionada = document.getElementById('rotaDataBusca').value;
        const tsInicio = new Date(`${dataSelecionada}T${document.getElementById('rotaHoraInicio').value}:00`).getTime();
        const tsFim = new Date(`${dataSelecionada}T${document.getElementById('rotaHoraFim').value}:59`).getTime();

        const loader = document.getElementById('mapLoading');
        loader.classList.remove('hidden');
        markersLayer.clearLayers();
        if (pathLine) { mapInstance.removeLayer(pathLine); pathLine = null; }

        try {
            const [eq, historico] = await Promise.all([
                DataService.buscarEquipamento(mac),
                DataService.buscarHistoricoPeriodo(mac, tsInicio, tsFim)
            ]);

            const pontosRaw = historico.filter(d => d.lat && d.lng && d.lat !== 0).sort((a,b) => Number(a.ts) - Number(b.ts));

            // FILTRAGEM SÊNIOR EVOLUÍDA: Mantém o ÚLTIMO ponto de uma sequência parado (Representa a Partida/Movimento)
            const pontos = pontosRaw.filter((p, i) => {
                if (i === pontosRaw.length - 1) return true; // Sempre mantém o ponto atual/final
                const proximo = pontosRaw[i+1];
                return (p.lat !== proximo.lat || p.lng !== proximo.lng);
            });

            document.getElementById('countPontos').innerText = pontos.length;
            if (eq) {
                document.getElementById('infoEquipamento').classList.remove('hidden');
                document.getElementById('dispNome').innerText = eq.nome || 'Sem nome';
                document.getElementById('dispUnidade').innerText = eq.unidade_nome || 'Não informada';
                document.getElementById('dispSetor').innerText = eq.setor_nome || 'Geral';
                document.getElementById('dispMotorista').innerText = eq.motorista || 'Não atribuído';
            }

            if (pontos.length === 0) { ToastComponent.show("Sem movimento no período", "info"); loader.classList.add('hidden'); return; }

            const coordenadas = pontos.map(p => [Number(p.lat), Number(p.lng)]);
            const dateInicio = new Date(tsInicio).toLocaleDateString();
            const dateFim = new Date(tsFim).toLocaleDateString();
            const isMesmoDia = dateInicio === dateFim;

            // Lógica de Traçado Inteligente
            if (isMesmoDia && coordenadas.length >= 2 && coordenadas.length <= 100) {
                try {
                    const osrmCoords = pontos.map(p => `${p.lng},${p.lat}`).join(';');
                    const resp = await fetch(`https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=geojson`);
                    const data = await resp.json();
                    if (data.code === 'Ok' && data.routes[0]) {
                        const routeCoords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
                        pathLine = L.polyline(routeCoords, { color: '#2563eb', weight: 5, opacity: 0.8 }).addTo(mapInstance);
                    } else {
                        pathLine = L.polyline(coordenadas, { color: '#2563eb', weight: 4, opacity: 0.5, dashArray: '5, 10' }).addTo(mapInstance);
                    }
                } catch (e) {
                    pathLine = L.polyline(coordenadas, { color: '#2563eb', weight: 4, opacity: 0.5, dashArray: '5, 10' }).addTo(mapInstance);
                }
            } else {
                pathLine = L.polyline(coordenadas, { color: '#2563eb', weight: 4, opacity: 0.5, dashArray: '5, 10' }).addTo(mapInstance);
            }

            pontos.forEach((p, i) => {
                const num = i + 1;
                const isFirst = i === 0;
                const isLast = i === pontos.length - 1;

                const icon = L.divIcon({
                    className: `marker-base ${isFirst ? 'marker-start' : (isLast ? 'marker-last' : 'marker-waypoint')}`,
                    html: `<span>${isFirst ? 'INÍCIO' : (isLast ? 'AGORA' : num)}</span>`,
                    iconSize: isLast ? [60, 32] : (isFirst ? [50, 30] : [22, 22]),
                    iconAnchor: isLast ? [30, 32] : (isFirst ? [25, 30] : [11, 11])
                });

                const dt = new Date(Number(p.ts));
                L.marker([p.lat, p.lng], { icon: icon, zIndexOffset: isLast ? 1000 : (isFirst ? 900 : i) }).addTo(markersLayer)
                .bindPopup(`
                    <div class="font-sans text-[11px] p-2">
                        <p class="font-bold border-b pb-1 mb-1">Ponto #${num}</p>
                        <p>🕒 ${dt.toLocaleString('pt-BR')}</p>
                        <p>🌡️ Temp: <b>${Number(p.temp).toFixed(1)}°C</b></p>
                        <p>💧 Umidade: <b>${Number(p.hum || 0).toFixed(1)}%</b></p>
                    </div>
                `);
            });

            mapInstance.fitBounds(pathLine.getBounds(), { padding: [80, 80] });
        } catch (error) { console.error(error); } finally { loader.classList.add('hidden'); }
    }

    document.getElementById('btnFiltrarRota').onclick = executarBusca;
}
