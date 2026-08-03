// Módulo de Gerenciamento de Unidades (js/services/unidadesService.js)
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    projectId: "painelmonitoramentodasa",
};

export async function renderUnidadesView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    const db = getFirestore(app);

    const usuarioLogadoStr = localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado');
    let perfilLogado = 'admin';
    try {
        if (usuarioLogadoStr) {
            const parsed = JSON.parse(usuarioLogadoStr);
            perfilLogado = parsed.permissao || parsed.nivel || 'admin';
        }
    } catch(e) {}

    const isAdmin = perfilLogado.toLowerCase() === 'admin';

    container.innerHTML = `
        <div class="space-y-6">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-xl shadow-sm border border-slate-200 gap-4">
                <div>
                    <h3 class="text-lg font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-building text-blue-600 mr-2"></i> Gerenciamento de Unidades
                    </h3>
                    <p class="text-xs text-slate-500 mt-1">Visualize e controle as unidades cadastradas no Firestore.</p>
                </div>
                ${isAdmin ? `
                <button id="btnNovaUnidade" class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg text-xs transition flex items-center shadow-sm cursor-pointer">
                    <i class="fa-solid fa-plus mr-2"></i> Nova Unidade
                </button>` : `<span class="text-xs bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg font-medium border border-amber-200"><i class="fa-solid fa-lock mr-1"></i> Modo Consulta (Apenas Leitura)</span>`}
            </div>

            <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <span class="text-xs font-bold text-slate-700 uppercase tracking-wider">Registros do Firestore</span>
                    <input type="text" id="filtroUnidades" placeholder="Filtrar por nome da unidade..." class="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 w-64">
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-100/70 text-slate-600 font-bold border-b border-slate-200">
                                <th class="p-3 pl-6">Nome / Nome Unidade</th>
                                <th class="p-3">Endereço / Cidade</th>
                                <th class="p-3">CNPJ / Razão Social</th>
                                <th class="p-3">Status</th>
                                <th class="p-3 pr-6 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaUnidadesCorpo" class="divide-y divide-slate-100 text-slate-700">
                            <tr>
                                <td colspan="5" class="p-6 text-center text-slate-400">Carregando unidades do Firestore...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL DE CADASTRO / EDIÇÃO DE UNIDADE -->
        <div id="modalUnidade" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden my-8 animate-fadeIn">
                <div class="bg-slate-800 text-white px-6 py-4 flex justify-between items-center">
                    <h3 id="modalUnidadeTitulo" class="font-bold text-sm"><i class="fa-solid fa-building mr-2 text-blue-400"></i> Nova Unidade</h3>
                    <button id="modalUnidadeFechar" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-base"></i></button>
                </div>
                <form id="formUnidade" class="p-6 space-y-4 text-xs">
                    <input type="hidden" id="unidadeIdDoc">
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Nome</label>
                            <input type="text" id="inputNome" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: ooohhh">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Nome Unidade</label>
                            <input type="text" id="inputNomeUnidade" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: OSASCO">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Razão Social</label>
                            <input type="text" id="inputRazaoSocial" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: OSASCO">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">CNPJ</label>
                            <input type="text" id="inputCnpj" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: 00000000000000">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Endereço</label>
                            <input type="text" id="inputEndereco" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: R. Tibérias, 62">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Cidade</label>
                            <input type="text" id="inputCidade" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: Jandira">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">E-mail</label>
                            <input type="email" id="inputEmail" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: email@empresa.com">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Telefone</label>
                            <input type="text" id="inputTelefone" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: 11978244301">
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Ativo / Status</label>
                            <select id="inputAtivo" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs bg-white">
                                <option value="Sim">Sim</option>
                                <option value="Não">Não</option>
                            </select>
                        </div>
                    </div>

                    <div class="bg-slate-50 px-6 py-3 -mx-6 -mb-6 mt-6 flex justify-end space-x-2 border-t border-slate-100">
                        <button type="button" id="modalUnidadeCancelar" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg cursor-pointer">Cancelar</button>
                        <button type="submit" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer">Salvar Dados</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    let listaUnidadesCache = [];

    async function carregarUnidades() {
        const tbody = document.getElementById('tabelaUnidadesCorpo');
        if (!tbody) return;

        try {
            const querySnapshot = await getDocs(collection(db, "unidades"));
            
            if (querySnapshot.empty) {
                tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">Nenhuma unidade encontrada na coleção 'unidades'.</td></tr>`;
                listaUnidadesCache = [];
                return;
            }

            listaUnidadesCache = [];
            querySnapshot.forEach((docSnap) => {
                listaUnidadesCache.push({ id: docSnap.id, ...docSnap.data() });
            });

            renderizarTabelaUnidades(listaUnidadesCache);

        } catch (erro) {
            console.error("Erro ao buscar unidades do Firestore:", erro);
            tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-red-500">Erro ao carregar dados do Firestore: ${erro.message}</td></tr>`;
        }
    }

    function renderizarTabelaUnidades(dados) {
        const tbody = document.getElementById('tabelaUnidadesCorpo');
        if (!tbody) return;

        if (dados.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">Nenhuma unidade corresponde à busca.</td></tr>`;
            return;
        }

        tbody.innerHTML = dados.map(item => {
            const ativoTexto = item.ativo || item.status || 'Sim';
            const isAtivo = ativoTexto === 'Sim' || ativoTexto.toLowerCase() === 'ativo' || ativoTexto === true;
            
            const acoesHtml = isAdmin ? `
                <button data-action="editar" data-id="${item.id}" class="text-slate-400 hover:text-blue-600 transition cursor-pointer" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                <button data-action="excluir" data-id="${item.id}" class="text-slate-400 hover:text-red-600 transition cursor-pointer" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            ` : `<span class="text-slate-300 text-[10px]">Somente leitura</span>`;

            return `
                <tr class="hover:bg-slate-50/80 transition">
                    <td class="p-3 pl-6 font-semibold">
                        <div class="flex items-center">
                            <div class="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-2 text-xs"><i class="fa-solid fa-building"></i></div>
                            <div>
                                <div class="text-slate-800">${item.nome || 'Sem Nome'}</div>
                                <div class="text-[10px] text-slate-400 font-normal">${item.nomeUnidade || '-'}</div>
                            </div>
                        </div>
                    </td>
                    <td class="p-3 text-slate-500">
                        <div>${item.endereco || '-'}</div>
                        <div class="text-[10px] text-slate-400">${item.cidade || ''}</div>
                    </td>
                    <td class="p-3 text-slate-500">
                        <div>${item.razaoSocial || '-'}</div>
                        <div class="text-[10px] text-slate-400">CNPJ: ${item.cnpj || '-'}</div>
                    </td>
                    <td class="p-3"><span class="px-2 py-0.5 ${isAtivo ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'} rounded-full font-medium">${ativoTexto}</span></td>
                    <td class="p-3 pr-6 text-right space-x-2">
                        ${acoesHtml}
                    </td>
                </tr>
            `;
        }).join('');
    }

    const filtroInput = document.getElementById('filtroUnidades');
    if (filtroInput) {
        filtroInput.addEventListener('input', (e) => {
            const termo = e.target.value.toLowerCase();
            const filtrados = listaUnidadesCache.filter(u => 
                (u.nome && u.nome.toLowerCase().includes(termo)) || 
                (u.nomeUnidade && u.nomeUnidade.toLowerCase().includes(termo)) ||
                (u.razaoSocial && u.razaoSocial.toLowerCase().includes(termo)) ||
                (u.cidade && u.cidade.toLowerCase().includes(termo))
            );
            renderizarTabelaUnidades(filtrados);
        });
    }

    const modal = document.getElementById('modalUnidade');
    const form = document.getElementById('formUnidade');
    const modalTitulo = document.getElementById('modalUnidadeTitulo');
    const btnNovaUnidade = document.getElementById('btnNovaUnidade');
    const modalFechar = document.getElementById('modalUnidadeFechar');
    const modalCancelar = document.getElementById('modalUnidadeCancelar');

    function abrirModal(isEdicao = false) {
        if (!isAdmin) return;
        modal.classList.remove('hidden');
        if (!isEdicao) {
            modalTitulo.innerHTML = `<i class="fa-solid fa-plus mr-2 text-blue-400"></i> Nova Unidade`;
            form.reset();
            document.getElementById('unidadeIdDoc').value = '';
        }
    }

    function fecharModal() {
        modal.classList.add('hidden');
    }

    if (btnNovaUnidade) btnNovaUnidade.addEventListener('click', () => abrirModal(false));
    if (modalFechar) modalFechar.addEventListener('click', fecharModal);
    if (modalCancelar) modalCancelar.addEventListener('click', fecharModal);

    const tabelaCorpo = document.getElementById('tabelaUnidadesCorpo');
    if (tabelaCorpo && isAdmin) {
        tabelaCorpo.addEventListener('click', async (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            const action = btn.getAttribute('data-action');
            const id = btn.getAttribute('data-id');

            if (action === 'excluir') {
                if (confirm('Tem certeza que deseja excluir esta unidade do banco de dados?')) {
                    try {
                        await deleteDoc(doc(db, "unidades", id));
                        await carregarUnidades();
                    } catch (err) {
                        console.error("Erro ao excluir:", err);
                        alert("Erro ao excluir unidade.");
                    }
                }
            } else if (action === 'editar') {
                try {
                    const docRef = doc(db, "unidades", id);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        document.getElementById('unidadeIdDoc').value = id;
                        document.getElementById('inputNome').value = data.nome || '';
                        document.getElementById('inputNomeUnidade').value = data.nomeUnidade || '';
                        document.getElementById('inputRazaoSocial').value = data.razaoSocial || '';
                        document.getElementById('inputCnpj').value = data.cnpj || '';
                        document.getElementById('inputEndereco').value = data.endereco || '';
                        document.getElementById('inputCidade').value = data.cidade || '';
                        document.getElementById('inputEmail').value = data.email || '';
                        document.getElementById('inputTelefone').value = data.telefone || '';
                        document.getElementById('inputAtivo').value = data.ativo || data.status || 'Sim';
                        
                        modalTitulo.innerHTML = `<i class="fa-solid fa-pen-to-square mr-2 text-blue-400"></i> Editar Unidade`;
                        modal.classList.remove('hidden');
                    }
                } catch (err) {
                    console.error("Erro ao carregar dados para edição:", err);
                    alert("Erro ao carregar detalhes da unidade.");
                }
            }
        });
    }

    if (form && isAdmin) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const idPersonalizado = document.getElementById('unidadeIdDoc').value;
            
            const dadosUnidade = {
                nome: document.getElementById('inputNome').value,
                nomeUnidade: document.getElementById('inputNomeUnidade').value,
                razaoSocial: document.getElementById('inputRazaoSocial').value,
                cnpj: document.getElementById('inputCnpj').value,
                endereco: document.getElementById('inputEndereco').value,
                cidade: document.getElementById('inputCidade').value,
                email: document.getElementById('inputEmail').value,
                telefone: document.getElementById('inputTelefone').value,
                ativo: document.getElementById('inputAtivo').value
            };

            try {
                if (idPersonalizado) {
                    await setDoc(doc(db, "unidades", idPersonalizado), dadosUnidade, { merge: true });
                } else {
                    const novoDocRef = doc(collection(db, "unidades"));
                    await setDoc(novoDocRef, dadosUnidade);
                }

                fecharModal();
                await carregarUnidades();
            } catch (err) {
                console.error("Erro ao salvar unidade:", err);
                alert("Erro ao salvar dados no Firestore: " + err.message);
            }
        });
    }

    carregarUnidades();
}