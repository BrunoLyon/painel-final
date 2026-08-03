// js/components/cardComponent.js

export class CardComponent {
    static renderizar(equipamento) {
        const isAlerta = equipamento.statusAlerta === "Alerta";
        const headerColor = isAlerta ? "bg-red-600" : "bg-emerald-500";
        const tempValor = equipamento.temperatura !== undefined ? `${equipamento.temperatura} °C` : "--";
        
        let ultimaAtualizacao = "Agora";
        if (equipamento.ultimaLeitura) {
            try {
                ultimaAtualizacao = new Date(equipamento.ultimaLeitura.toDate()).toLocaleTimeString();
            } catch (e) {
                ultimaAtualizacao = "Recente";
            }
        }

        return `
            <div class="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
                <div class="${headerColor} text-white px-4 py-2 flex items-center justify-between">
                    <span class="font-bold text-sm">${equipamento.codigo || equipamento.id}</span>
                    <div class="flex space-x-3 text-sm">
                        <i class="fa-solid fa-desktop cursor-pointer hover:text-gray-200" title="Ver Detalhes"></i>
                        <i class="fa-solid fa-gear cursor-pointer hover:text-gray-200" title="Configurações"></i>
                        <i class="fa-solid fa-bell cursor-pointer hover:text-gray-200" title="Silenciar Alertas"></i>
                    </div>
                </div>
                <div class="px-4 py-1 bg-gray-50 text-[11px] text-gray-500 border-b">
                    Última atualização: ${ultimaAtualizacao}
                </div>
                <div class="p-6 text-center">
                    <div class="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">Temperatura interna</div>
                    <div class="text-3xl font-bold text-gray-800">${tempValor}</div>
                    ${equipamento.umidade !== undefined ? `<div class="text-sm text-gray-500 mt-2">Umidade: ${equipamento.umidade}%</div>` : ''}
                </div>
            </div>
        `;
    }
}