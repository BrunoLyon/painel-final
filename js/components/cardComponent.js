// js/components/cardComponent.js - v2026.ULTIMATE.FINAL (Visual Premium com Alerta Realtime)
export class CardComponent {
    static render(tag, agora) {
        const ts = Number(tag.ts || 0);
        const diffMin = (agora - ts) / (1000 * 60);

        // PADRÃO: Limite de 16 minutos (Compatível com ciclo de 15 min da VM).
        let statusColor = '#ef4444';
        let statusBg = 'bg-red-500';
        let isOnline = false;

        if (ts > 0 && diffMin <= 16) {
            statusColor = '#10b981';
            statusBg = 'bg-emerald-500';
            isOnline = true;
        }

        const lat = tag.lat;
        const lng = tag.lng;
        const temLocal = (lat && lng && lat !== 0);

        const format = (v) => (v === null || v === undefined) ? '--' : Number(v).toFixed(1).replace('.', ',');
        const dataHora = ts > 0 ? new Date(ts).toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit'}) : '--/-- --:--:--';
        const pct = Math.max(0, Math.min(100, Math.round((((tag.batt || 1000) - 1000) / 2132) * 100)));

        const isAlarmOn = tag.alarm_enabled !== false;

        // 🧠 LÓGICA DE ALERTA VISUAL (ZONA CRÍTICA - MATEMATICAMENTE ISOLADA)
        const rawMin = tag.range_especifico ? Number(tag.range_especifico.temp_min) : 2.0;
        const rawMax = tag.range_especifico ? Number(tag.range_especifico.temp_max) : 8.0;
        const rangeMin = Math.min(rawMin, rawMax);
        const rangeMax = Math.max(rawMin, rawMax);
        const isDesvio = isOnline && (Number(tag.temp) < rangeMin || Number(tag.temp) > rangeMax);

        // IDENTIFICAÇÃO DO MODELO (Sonda Fixa vs Móvel)
        const isFixo = tag.modelo === 'Tag Fixa' || tag.modelo === 'TAG FIXA' || tag.modelo === 'T SONDA' || tag.modelo === 'TH SONDA' || tag.modelo === 'Padrão Sonda';
        const temUmidade = tag.modelo !== 'T SONDA' && tag.modelo !== 'Padrão Sonda';

        // Estilo comum para o Alerta Piscante
        const alertaHtml = isDesvio && isAlarmOn ? `
            <div class="absolute inset-x-0 -top-3 flex justify-center z-20">
                <div class="bg-red-600 text-white text-[10px] font-black px-4 py-1 rounded-full shadow-lg animate-pulse ring-4 ring-white flex items-center gap-1.5 uppercase tracking-widest">
                    <i class="fa-solid fa-triangle-exclamation animate-bounce"></i> Alarmado
                </div>
            </div>
        ` : '';

        const cardContent = isFixo ? `
            <!-- CARD MODELO FIXO (T SONDA / TH SONDA / PADRÃO SONDA) -->
            <div class="bg-white rounded-[2rem] border border-slate-200 p-5 xl:p-6 transition-all duration-500 hover:shadow-2xl relative flex flex-col h-full group ${isDesvio && isAlarmOn ? 'ring-4 ring-red-100' : ''}" style="border-top: 6px solid ${statusColor};">
                ${alertaHtml}

                <div class="flex justify-between items-start mb-6">
                    <div class="max-w-[78%] space-y-1.5">
                        <div class="inline-block px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-lg text-[9px] font-extrabold uppercase tracking-[0.15em] mb-1">
                            ${tag.tipo || 'Equipamento'}
                        </div>
                        <h4 class="text-[18px] text-slate-900 font-extrabold leading-tight truncate tracking-tight">${tag.nome_exibicao}</h4>
                        ${tag.local_instalacao ? `
                        <p class="text-[10px] text-slate-800 font-bold uppercase tracking-tight mt-0.5 truncate">
                            <span class="text-slate-400 font-semibold">Local de Instalação:</span> ${tag.local_instalacao}
                        </p>
                        ` : ''}
                        <p class="text-[10px] text-slate-500 font-semibold uppercase tracking-wide">
                            <span class="text-slate-400">Modelo:</span> ${tag.modelo || 'T SONDA'} | <span class="text-slate-400">Série:</span> ${tag.numero_serie || 'N/I'}
                        </p>
                    </div>
                    <div class="flex flex-col items-center gap-4">
                        <div class="w-4 h-4 rounded-full ${statusBg} ${isOnline ? 'animate-pulse shadow-lg shadow-emerald-200' : ''} border-2 border-white shadow-sm"></div>
                        <button class="btn-toggle-alarm w-10 h-10 flex items-center justify-center bg-slate-50 rounded-2xl border border-slate-100 hover:bg-white hover:shadow-md transition-all cursor-pointer" data-mac="${tag.mac}" data-active="${isAlarmOn}">
                            <i class="fa-solid ${isAlarmOn ? 'fa-bell text-emerald-500' : 'fa-bell-slash text-slate-400'} text-[13px]"></i>
                        </button>
                    </div>
                </div>

                <div class="space-y-3 mb-8">
                    <div class="flex items-center gap-3.5 bg-slate-50/60 p-4 rounded-2xl border border-slate-100/80 group-hover:bg-white group-hover:border-blue-100 transition-colors">
                        <div class="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-blue-600 shadow-sm border border-slate-100"><i class="fa-solid fa-hospital text-[12px]"></i></div>
                        <div class="flex flex-col">
                            <p class="text-[9px] text-slate-400 font-extrabold uppercase leading-none mb-1">Unidade / Localização</p>
                            <span class="text-[12px] text-slate-700 font-bold truncate leading-tight">${tag.unidade_nome || 'Não informada'}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-3.5 bg-slate-50/60 p-4 rounded-2xl border border-slate-100/80 group-hover:bg-white group-hover:border-emerald-100 transition-colors">
                        <div class="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-emerald-600 shadow-sm border border-slate-100"><i class="fa-solid fa-layer-group text-[12px]"></i></div>
                        <div class="flex flex-col">
                            <p class="text-[9px] text-slate-400 font-extrabold uppercase leading-none mb-1">Setor de Operação</p>
                            <span class="text-[12px] text-slate-700 font-bold truncate leading-tight">${tag.setor_nome || 'Geral'}</span>
                        </div>
                    </div>
                </div>

                <div class="${temUmidade ? 'grid grid-cols-2 gap-4' : ''} mb-8">
                    <div class="flex flex-col gap-3 bg-emerald-50/40 rounded-[2rem] p-5 border border-emerald-100/50 transition-all group-hover:bg-emerald-50/60">
                        <p class="text-[10px] text-emerald-700 font-black uppercase tracking-widest text-center">Temperatura</p>
                        <div class="flex items-center justify-center gap-2">
                            <i class="fa-solid fa-temperature-three-quarters text-emerald-500 text-lg"></i>
                            <p class="text-2xl text-slate-900 font-black tracking-tighter">${format(tag.temp)}°C</p>
                        </div>
                    </div>
                    ${temUmidade ? `
                    <div class="flex flex-col gap-3 bg-blue-50/40 rounded-[2rem] p-5 border border-blue-100/50 transition-all group-hover:bg-blue-50/60">
                        <p class="text-[10px] text-blue-700 font-black uppercase tracking-widest text-center">Umidade</p>
                        <div class="flex items-center justify-center gap-2">
                            <i class="fa-solid fa-droplet text-blue-500 text-lg"></i>
                            <p class="text-2xl text-slate-900 font-black tracking-tighter">${format(tag.hum)}%</p>
                        </div>
                    </div>
                    ` : ''}
                </div>

                <div class="mt-auto pt-5 border-t border-slate-100">
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex gap-1.5 shrink-0">
                            <button class="btn-detalhes-card w-9 h-9 flex items-center justify-center bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl transition-all cursor-pointer border border-blue-100 shadow-sm" data-mac="${tag.mac}" title="Análise de Gráfico"><i class="fa-solid fa-chart-simple text-[12px]"></i></button>
                            <button class="btn-imprimir-card w-9 h-9 flex items-center justify-center bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl transition-all cursor-pointer border border-emerald-100 shadow-sm" data-mac="${tag.mac}" title="Gerar Laudo PDF"><i class="fa-solid fa-file-invoice text-[12px]"></i></button>
                        </div>
                        <div class="text-right flex-1 min-w-0">
                            <p class="text-[8px] text-slate-400 font-extrabold uppercase mb-0.5 leading-none tracking-wider truncate">Última atualização</p>
                            <p class="text-[11px] xl:text-[12px] text-slate-900 font-black tracking-tight leading-tight truncate">${dataHora}</p>
                            <div class="flex items-center gap-1.5 justify-end mt-1">
                                <div class="w-10 h-1.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner border border-slate-50"><div class="h-full ${pct < 20 ? 'bg-red-500' : 'bg-emerald-500'}" style="width: ${pct}%"></div></div>
                                <span class="text-[10px] text-slate-700 font-bold">${pct}%</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        ` : `
            <!-- CARD MODELO MÓVEL (TAG DIGITAL) -->
            <div class="bg-white rounded-[2rem] border border-slate-200 p-5 xl:p-6 transition-all duration-500 hover:shadow-2xl relative flex flex-col h-full group ${isDesvio && isAlarmOn ? 'ring-4 ring-red-100' : ''}" style="border-top: 6px solid ${statusColor};">
                ${alertaHtml}

                <div class="flex justify-between items-start mb-6">
                    <div class="max-w-[78%] space-y-1.5">
                        <div class="inline-block px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-lg text-[9px] font-extrabold uppercase tracking-[0.15em] mb-1">
                            ${tag.tipo || 'Equipamento'}
                        </div>
                        <h4 class="text-[18px] text-slate-900 font-extrabold leading-tight truncate tracking-tight">${tag.nome_exibicao}</h4>
                        ${tag.local_instalacao ? `
                        <p class="text-[10px] text-slate-800 font-bold uppercase tracking-tight mt-0.5 truncate">
                            <span class="text-slate-400 font-semibold">Local de Instalação:</span> ${tag.local_instalacao}
                        </p>
                        ` : ''}
                        <div class="flex flex-col space-y-0.5">
                            <p class="text-[10px] text-slate-500 font-semibold uppercase tracking-wide"><span class="text-slate-400">Modelo:</span> ${tag.modelo || 'Tag Digital'}</p>
                            <p class="text-[10px] text-slate-500 font-semibold uppercase tracking-wide"><span class="text-slate-400">Série:</span> ${tag.numero_serie || 'N/I'}</p>
                        </div>
                        <p class="text-[11px] text-slate-800 font-bold uppercase tracking-widest pt-1 flex items-center gap-1.5">
                            <span class="w-1 h-1 bg-blue-500 rounded-full"></span> Setor: ${tag.setor_nome || 'Geral'}
                        </p>
                    </div>
                    <div class="flex flex-col items-center gap-4">
                        <div class="relative">
                            <div class="w-4 h-4 rounded-full ${statusBg} ${isOnline ? 'animate-ping opacity-40 absolute' : 'hidden'}"></div>
                            <div class="w-4 h-4 rounded-full ${statusBg} border-2 border-white shadow-sm relative z-10"></div>
                        </div>
                        <button class="btn-toggle-alarm w-10 h-10 flex items-center justify-center bg-slate-50 rounded-2xl border border-slate-100 hover:bg-white hover:shadow-md transition-all cursor-pointer" data-mac="${tag.mac}" data-active="${isAlarmOn}">
                            <i class="fa-solid ${isAlarmOn ? 'fa-bell text-emerald-500' : 'fa-bell-slash text-slate-400'} text-[13px]"></i>
                        </button>
                    </div>
                </div>

                <div class="space-y-3 mb-8">
                    <div class="flex items-center gap-3.5 bg-slate-50/60 p-3.5 rounded-2xl border border-slate-100/80 group-hover:bg-white group-hover:border-blue-100 transition-colors">
                        <div class="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-blue-600 shadow-sm border border-slate-100"><i class="fa-solid fa-user-tie text-[12px]"></i></div>
                        <div class="flex flex-col">
                            <p class="text-[9px] text-slate-400 font-extrabold uppercase leading-none mb-1">Motorista Responsável</p>
                            <span class="text-[12px] text-slate-700 font-bold truncate leading-tight">${tag.motorista || 'Aguardando Atribuição'}</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-3.5 bg-slate-50/60 p-3.5 rounded-2xl border border-slate-100/80 group-hover:bg-white group-hover:border-indigo-100 transition-colors">
                        <div class="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm border border-slate-100"><i class="fa-solid fa-map-location-dot text-[12px]"></i></div>
                        <div class="flex flex-col">
                            <p class="text-[9px] text-slate-400 font-extrabold uppercase leading-none mb-1">Rota de Operação</p>
                            <span class="text-[12px] text-slate-700 font-bold truncate leading-tight">${tag.rota || 'Rota não definida'}</span>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-5 mb-8">
                    <div class="flex flex-col gap-2 bg-emerald-50/40 rounded-[1.5rem] p-4 border border-emerald-100/50">
                        <p class="text-[10px] text-emerald-700 font-extrabold uppercase tracking-widest text-center">Temperatura</p>
                        <div class="flex items-center justify-center gap-2">
                            <i class="fa-solid fa-temperature-three-quarters text-emerald-500 text-sm"></i>
                            <p class="text-3xl text-slate-900 font-black tracking-tighter">${format(tag.temp)}°</p>
                        </div>
                    </div>
                    <div class="flex flex-col gap-2 bg-blue-50/40 rounded-[1.5rem] p-4 border border-blue-100/50">
                        <p class="text-[10px] text-blue-700 font-extrabold uppercase tracking-widest text-center">Umidade</p>
                        <div class="flex items-center justify-center gap-2">
                            <i class="fa-solid fa-droplet text-blue-500 text-sm"></i>
                            <p class="text-3xl text-slate-900 font-black tracking-tighter">${format(tag.hum)}%</p>
                        </div>
                    </div>
                </div>

                <div class="mt-auto pt-5 border-t border-slate-100">
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex gap-1.5 shrink-0">
                            <button class="btn-detalhes-card w-9 h-9 flex items-center justify-center bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl transition-all cursor-pointer border border-blue-100 shadow-sm" data-mac="${tag.mac}" title="Análise de Gráfico"><i class="fa-solid fa-chart-simple text-[12px]"></i></button>
                            ${temLocal ? `
                                <a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" onclick="event.stopPropagation();" class="w-9 h-9 flex items-center justify-center bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl transition-all border border-red-100 shadow-sm"><i class="fa-solid fa-location-arrow text-[12px]"></i></a>
                                <button class="btn-rota-card w-9 h-9 flex items-center justify-center bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl transition-all border border-indigo-100 shadow-sm" data-mac="${tag.mac}"><i class="fa-solid fa-route text-[12px]"></i></button>
                            ` : `
                                <button class="w-9 h-9 flex items-center justify-center text-slate-200 bg-slate-50 rounded-xl border border-slate-100 cursor-not-allowed"><i class="fa-solid fa-location-arrow text-[12px]"></i></button>
                                <button class="w-9 h-9 flex items-center justify-center text-slate-200 bg-slate-50 rounded-xl border border-slate-100 cursor-not-allowed"><i class="fa-solid fa-route text-[12px]"></i></button>
                            `}
                            <button class="btn-imprimir-card w-9 h-9 flex items-center justify-center bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-xl transition-all cursor-pointer border border-emerald-100 shadow-sm" data-mac="${tag.mac}"><i class="fa-solid fa-file-invoice text-[12px]"></i></button>
                            <button class="btn-config-card w-9 h-9 flex items-center justify-center bg-slate-50 text-slate-600 hover:bg-slate-600 hover:text-white rounded-xl transition-all cursor-pointer border border-slate-100 shadow-sm" data-mac="${tag.mac}"><i class="fa-solid fa-gear text-[12px]"></i></button>
                        </div>
                        <div class="text-right flex-1 min-w-0">
                            <p class="text-[8px] text-slate-400 font-extrabold uppercase mb-0.5 leading-none tracking-wider truncate">Última atualização</p>
                            <p class="text-[11px] xl:text-[12px] text-slate-900 font-black tracking-tight leading-tight truncate">${dataHora}</p>
                            <div class="flex items-center gap-1.5 justify-end mt-1">
                                <div class="w-10 h-1.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner border border-slate-50"><div class="h-full ${pct < 20 ? 'bg-red-500' : 'bg-emerald-500'}" style="width: ${pct}%"></div></div>
                                <span class="text-[10px] text-slate-700 font-bold">${pct}%</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        return cardContent;
    }
}
