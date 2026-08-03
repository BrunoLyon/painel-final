// Módulo de Gerenciamento de Equipamentos

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, doc, updateDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { dbLeituras } from "../firebase-leituras-config.js"; 

export async function renderEquipamentosView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Renderiza a estrutura exclusiva da página de equipamentos dentro do container repassado
    container.innerHTML = `
        <div class="space-y-6" id="pagina-edicao-equipamentos">
            <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h3 class="text-lg font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-sliders text-blue-600 mr-2"></i> Edição e Cadastro de Equipamentos
                    </h3>
                    <p class="text-xs text-slate-500 mt-0.5">Gerencie os nomes, unidades e setores dos dispositivos cadastrados no banco de dados.</p>
                </div>
            </div>

            <div class="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-3 justify-between items-center">
                <div class="w-full md:w-96">
                    <input type="text" id="filtroBuscaEquipamento" placeholder="Buscar por nome, MAC ou unidade..." class="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                </div>
            </div>

            <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                                <th class="p-4">Dispositivo / Apelido & MAC</th>
                                <th class="p-4">Unidade</th>
                                <th class="p-4">Setor</th>
                                <th class="p-4 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaEquipamentosCorpo" class="divide-y divide-slate-100 text-slate-700">
                            <tr><td colspan="4" class="p-6 text-center text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i> Carregando equipamentos...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL DE VISUALIZAÇÃO -->
        <div id="modalVisualizar" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden text-xs">
                <div class="bg-slate-800 text-white px-6 py-4 flex justify-between items-center">
                    <h3 class="font-bold text-sm"><i class="fa-solid fa-eye mr-2 text-blue-400"></i> Detalhes do Dispositivo</h3>
                    <button id="fecharVisualizarBtn" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-base"></i></button>
                </div>
                <div id="conteudoVisualizar" class="p-6 space-y-3 text-slate-700"></div>
                <div class="bg-slate-50 px-6 py-3 flex justify-end border-t border-slate-100">
                    <button id="btnFecharVis" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg cursor-pointer">Fechar</button>
                </div>
            </div>
        </div>

        <!-- MODAL DE EDIÇÃO -->
        <div id="modalEquipamento" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
                <div class="bg-slate-800 text-white px-6 py-4 flex justify-between items-center">
                    <h3 class="font-bold text-sm">Editar Configurações do Equipamento</h3>
                    <button id="modalFecharBtn" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-base"></i></button>
                </div>
                <form id="formEquipamento" class="p-6 space-y-4 text-xs">
                    <input type="hidden" id="equipId">
                    <div>
                        <label class="block font-bold text-slate-700 uppercase mb-1">Nome / Apelido do Equipamento</label>
                        <input type="text" id="equipNome" required placeholder="Ex: Geladeira Vacinas 01" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                    </div>
                    <div>
                        <label class="block font-bold text-slate-700 uppercase mb-1">Endereço MAC / ID (Somente Leitura)</label>
                        <input type="text" id="equipMac" disabled class="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg text-slate-500 font-mono">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Unidade</label>
                            <select id="equipUnidade" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white">
                                <option value="">Selecione a Unidade</option>
                                <option value="OSASCO">OSASCO</option>
                                <option value="CIENTIFICA LAB">CIENTIFICA LAB</option>
                                <option value="MATRIZ JANDIRA">MATRIZ JANDIRA</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Setor</label>
                            <input type="text" id="equipSetor" required placeholder="Ex: Farmácia, Lab..." class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                        </div>
                    </div>
                    <div class="bg-slate-50 -mx-6 -mb-6 px-6 py-3 flex justify-end space-x-2 border-t border-slate-100 mt-4">
                        <button type="button" id="modalCancelar" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg cursor-pointer">Cancelar</button>
                        <button type="submit" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer">Salvar Alterações</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const corpoTabela = document.getElementById('tabelaEquipamentosCorpo');
    const modal = document.getElementById('modalEquipamento');
    const modalVisualizar = document.getElementById('modalVisualizar');
    const form = document.getElementById('formEquipamento');
    const inputBusca = document.getElementById('filtroBuscaEquipamento');

    let listaEquipamentosAtual = [];

    async function carregarDados() {
        try {
            const querySnapshot = await getDocs(collection(dbLeituras, "leituras"));
            listaEquipamentosAtual = querySnapshot.docs.map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    mac: docSnap.id,
                    nome: data.nomeEquipamento || data.nome || data.apelido || '',
                    unidade: data.unidade || '',
                    setor: data.setor || '',
                    ...data
                };
            });
            renderizarTabela(listaEquipamentosAtual);
        } catch (error) {
            console.error("Erro ao buscar equipamentos:", error);
            if (corpoTabela) {
                corpoTabela.innerHTML = `<tr><td colspan="4" class="p-6 text-center text-red-500">Erro ao carregar dados do banco: ${error.message}</td></tr>`;
            }
        }
    }

    function renderizarTabela(lista) {
        if (!corpoTabela) return;
        if (!lista.length) {
            corpoTabela.innerHTML = `<tr><td colspan="4" class="p-6 text-center text-slate-400">Nenhum equipamento encontrado.</td></tr>`;
            return;
        }

        corpoTabela.innerHTML = lista.map(eq => `
            <tr class="hover:bg-slate-50/80 transition">
                <td class="p-4">
                    <div class="font-bold text-slate-800 text-sm">${eq.nome || 'Sem Nome'}</div>
                    <div class="text-slate-400 font-mono text-[11px]"><i class="fa-solid fa-tag text-[10px] mr-1"></i>${eq.mac || eq.id}</div>
                </td>
                <td class="p-4">
                    <div class="font-semibold text-slate-700">${eq.unidade || 'Não vinculada'}</div>
                </td>
                <td class="p-4">
                    <div class="text-slate-600">${eq.setor || 'Sem setor'}</div>
                </td>
                <td class="p-4 text-right space-x-1">
                    <button class="btn-visualizar p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition cursor-pointer" data-id="${eq.id}" title="Visualizar Detalhes">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                    <button class="btn-editar p-2 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition cursor-pointer" data-id="${eq.id}" title="Editar Equipamento">
                        <i class="fa-solid fa-pencil"></i>
                    </button>
                </td>
            </tr>
        `).join('');

        atacharEventosAcoes();
    }

    function filtrarLista() {
        const termo = inputBusca ? inputBusca.value.toLowerCase() : '';
        const filtrados = listaEquipamentosAtual.filter(eq => {
            const nomeEq = (eq.nome || '').toLowerCase();
            const macEq = (eq.mac || eq.id || '').toLowerCase();
            const unidadeEq = (eq.unidade || '').toLowerCase();
            const setorEq = (eq.setor || '').toLowerCase();
            return nomeEq.includes(termo) || macEq.includes(termo) || unidadeEq.includes(termo) || setorEq.includes(termo);
        });
        renderizarTabela(filtrados);
    }

    if (inputBusca) {
        inputBusca.addEventListener('input', filtrarLista);
    }

    const fecharModal = () => {
        if (modal) modal.classList.add('hidden');
    };

    const fecharModalVis = () => {
        if (modalVisualizar) modalVisualizar.classList.add('hidden');
    };

    document.getElementById('modalFecharBtn')?.addEventListener('click', fecharModal);
    document.getElementById('modalCancelar')?.addEventListener('click', fecharModal);
    document.getElementById('fecharVisualizarBtn')?.addEventListener('click', fecharModalVis);
    document.getElementById('btnFecharVis')?.addEventListener('click', fecharModalVis);

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('equipId').value;
        const nome = document.getElementById('equipNome').value;
        const unidade = document.getElementById('equipUnidade').value;
        const setor = document.getElementById('equipSetor').value;

        try {
            const docRef = doc(dbLeituras, "leituras", id);
            await updateDoc(docRef, {
                nome: nome,
                unidade: unidade,
                setor: setor
            });
            fecharModal();
            await carregarDados();
        } catch (error) {
            console.error("Erro ao atualizar:", error);
            alert("Erro ao salvar alterações: " + error.message);
        }
    });

    function atacharEventosAcoes() {
        container.querySelectorAll('.btn-visualizar').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const eq = listaEquipamentosAtual.find(e => e.id == id);
                if (!eq) return;

                const conteudoVis = document.getElementById('conteudoVisualizar');
                if (conteudoVis) {
                    conteudoVis.innerHTML = `
                        <p><strong>Nome / Apelido:</strong> <span class="text-slate-900 font-semibold">${eq.nome || 'N/A'}</span></p>
                        <p><strong>Endereço MAC / ID:</strong> <span class="font-mono text-slate-900">${eq.mac || eq.id}</span></p>
                        <p><strong>Unidade:</strong> <span class="text-slate-900">${eq.unidade || 'Não definida'}</span></p>
                        <p><strong>Setor:</strong> <span class="text-slate-900">${eq.setor || 'Não definido'}</span></p>
                    `;
                }
                if (modalVisualizar) modalVisualizar.classList.remove('hidden');
            });
        });

        container.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const eq = listaEquipamentosAtual.find(e => e.id == id);
                if (!eq) return;

                document.getElementById('equipId').value = eq.id;
                document.getElementById('equipNome').value = eq.nome || '';
                document.getElementById('equipMac').value = eq.mac || eq.id;
                document.getElementById('equipUnidade').value = eq.unidade || '';
                document.getElementById('equipSetor').value = eq.setor || '';

                if (modal) modal.classList.remove('hidden');
            });
        });
    }

    await carregarDados();
}