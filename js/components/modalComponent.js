// js/components/modalComponent.js
export class ModalComponent {
    static abrir(titulo, conteudoHtml, callbackSalvar) {
        // Remove modal anterior se existir
        const modalAntigo = document.getElementById('modalDasaSistema');
        if (modalAntigo) modalAntigo.remove();

        const modalHTML = `
            <div id="modalDasaSistema" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div class="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden">
                    <div class="bg-[#343a40] text-white px-4 py-3 flex justify-between items-center">
                        <h3 class="font-bold text-lg">${titulo}</h3>
                        <button id="fecharModalBtn" class="text-gray-300 hover:text-white"><i class="fa-solid fa-xmark text-xl"></i></button>
                    </div>
                    <div class="p-6 space-y-4">
                        ${conteudoHtml}
                    </div>
                    <div class="bg-gray-100 px-4 py-3 flex justify-end space-x-2 border-t">
                        <button id="cancelarModalBtn" class="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 text-sm font-medium">Cancelar</button>
                        <button id="salvarModalBtn" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium">Salvar</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);

        document.getElementById('fecharModalBtn').addEventListener('click', () => ModalComponent.fechar());
        document.getElementById('cancelarModalBtn').addEventListener('click', () => ModalComponent.fechar());
        document.getElementById('salvarModalBtn').addEventListener('click', () => {
            if (callbackSalvar) callbackSalvar();
        });
    }

    static fechar() {
        const modal = document.getElementById('modalDasaSistema');
        if (modal) modal.remove();
    }
}