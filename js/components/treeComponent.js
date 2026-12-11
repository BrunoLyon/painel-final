// js/components/treeComponent.js

export class TreeComponent {
    static renderUnidadeHeader(nomeUnidade, qtdEquipamentos) {
        return `
            <div class="flex items-center justify-between p-2 hover:bg-blue-50 rounded cursor-pointer font-medium text-slate-700 text-sm">
                <span class="flex items-center truncate">
                    <i class="fa-solid fa-house-chimney w-6 text-blue-600"></i>
                    <span class="truncate" title="${nomeUnidade}">${nomeUnidade}</span>
                </span>
                ${qtdEquipamentos > 0 ? `<span class="text-[10px] bg-slate-200 text-slate-600 font-bold rounded-full w-5 h-5 flex items-center justify-center">${qtdEquipamentos}</span>` : ''}
            </div>
        `;
    }

    static renderEquipamentoLink(eq) {
        const nomeEquipamento = eq.nome || eq.nomeEquipamento || `Tag ${eq.id.slice(-4)}`;

        return `
            <a href="#/equipamento-detalhe/${eq.id}" class="flex items-center p-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded truncate group">
                <i class="fa-solid fa-microchip w-5 text-slate-400 mr-2"></i>
                <span class="truncate">${nomeEquipamento}</span>
            </a>
        `;
    }
}