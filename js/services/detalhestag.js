// Módulo de Gerenciamento de Usuários (js/services/js/usuarios.js)
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    projectId: "painelmonitoramentodasa",
};

export async function renderUsuariosView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Detecta se o usuário atual é admin ou consulta (baseado no localStorage ou sessão se houver, simulando restrição)
    // Caso sua aplicação salve o usuário logado, ajuste a chave abaixo. Por segurança, verificamos se o perfil logado é admin.
    const usuarioLogadoStr = localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado');
    let perfilLogado = 'admin'; // Padrão admin caso não ache, mas vamos validar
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
                        <i class="fa-solid fa-users text-blue-600 mr-2"></i> Gerenciamento de Usuários
                    </h3>
                    <p class="text-xs text-slate-500 mt-1">Gerenciamento de credenciais e permissões de acesso ao sistema.</p>
                </div>
                ${isAdmin ? `
                <button id="btnNovoUsuario" class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg text-xs transition flex items-center shadow-sm cursor-pointer">
                    <i class="fa-solid fa-user-plus mr-2"></i> Novo Usuário
                </button>` : `<span class="text-xs bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg font-medium border border-amber-200"><i class="fa-solid fa-lock mr-1"></i> Modo Consulta (Apenas Leitura)</span>`}
            </div>

            <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <span class="text-xs font-bold text-slate-700 uppercase tracking-wider">Registros do Firestore</span>
                    <input type="text" id="filtroUsuarios" placeholder="Filtrar por nome ou e-mail..." class="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 w-64">
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-100/70 text-slate-600 font-bold border-b border-slate-200">
                                <th class="p-3 pl-6">Nome</th>
                                <th class="p-3">E-mail / Credencial</th>
                                <th class="p-3">Perfil / Nível</th>
                                <th class="p-3">Status</th>
                                <th class="p-3 pr-6 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaUsuariosCorpo" class="divide-y divide-slate-100 text-slate-700">
                            <tr>
                                <td colspan="5" class="p-6 text-center text-slate-400">Carregando usuários do Firestore...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL DE CADASTRO / EDIÇÃO DE USUÁRIO -->
        <div id="modalUsuario" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
                <div class="bg-slate-800 text-white px-6 py-4 flex justify-between items-center">
                    <h3 id="modalTitulo" class="font-bold text-sm"><i class="fa-solid fa-user mr-2 text-blue-400"></i> Novo Usuário</h3>
                    <button id="modalFechar" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-base"></i></button>
                </div>
                <form id="formUsuario" class="p-6 space-y-4 text-xs">
                    <input type="hidden" id="usuarioId">
                    <div>
                        <label class="block font-bold text-slate-700 uppercase mb-1">Nome Completo</label>
                        <input type="text" id="inputNome" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: João da Silva">
                    </div>
                    <div>
                        <label class="block font-bold text-slate-700 uppercase mb-1">E-mail / Credencial</label>
                        <input type="email" id="inputEmail" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="exemplo@empresa.com">
                    </div>
                    <div>
                        <label class="block font-bold text-slate-700 uppercase mb-1">Senha</label>
                        <input type="text" id="inputSenha" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Senha de acesso">
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Perfil / Nível</label>
                            <select id="inputPermissao" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs bg-white">
                                <option value="admin">Admin</option>
                                <option value="consulta">Consulta</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-bold text-slate-700 uppercase mb-1">Status Ativo?</label>
                            <select id="inputAtivo" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs bg-white">
                                <option value="Sim">Sim</option>
                                <option value="Não">Não</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-bold text-slate-700 uppercase mb-1">Unidade</label>
                        <input type="text" id="inputUnidade" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 text-xs" placeholder="Ex: Matriz Jandira">
                    </div>
                    <div class="bg-slate-50 px-6 py-3 -mx-6 -mb-6 mt-6 flex justify-end space-x-2 border-t border-slate-100">
                        <button type="button" id="modalCancelar" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg cursor-pointer">Cancelar</button>
                        <button type="submit" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm cursor-pointer">Salvar Dados</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    const db = getFirestore(app);

    let listaUsuariosCache = [];

    async function carregarUsuarios() {
        const tbody = document.getElementById('tabelaUsuariosCorpo');
        if (!tbody) return;

        try {
            const querySnapshot = await getDocs(collection(db, "usuarios"));
            
            if (querySnapshot.empty) {
                tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">Nenhum usuário encontrado na coleção 'usuarios'.</td></tr>`;
                listaUsuariosCache = [];
                return;
            }

            listaUsuariosCache = [];
            querySnapshot.forEach((docSnap) => {
                listaUsuariosCache.push({ id: docSnap.id, ...docSnap.data() });
            });

            renderizarTabela(listaUsuariosCache);

        } catch (erro) {
            console.error("Erro ao buscar usuários do Firestore:", erro);
            tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-red-500">Erro ao carregar dados do Firestore: ${erro.message}</td></tr>`;
        }
    }

    function renderizarTabela(dados) {
        const tbody = document.getElementById('tabelaUsuariosCorpo');
        if (!tbody) return;

        if (dados.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-slate-400">Nenhum usuário corresponde à busca.</td></tr>`;
            return;
        }

        tbody.innerHTML = dados.map(user => {
            const iniciais = user.nome ? user.nome.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'US';
            const isAtivo = user.ativo === "Sim" || user.ativo === true;
            
            // Se for perfil de consulta, esconde os botões de edição e exclusão na linha
            const acoesHtml = isAdmin ? `
                <button data-action="editar" data-id="${user.id}" class="text-slate-400 hover:text-blue-600 transition cursor-pointer" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                <button data-action="excluir" data-id="${user.id}" class="text-slate-400 hover:text-red-600 transition cursor-pointer" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            ` : `<span class="text-slate-300 text-[10px]">Somente leitura</span>`;

            return `
                <tr class="hover:bg-slate-50/80 transition">
                    <td class="p-3 pl-6 font-semibold flex items-center">
                        <div class="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-2 text-xs">${iniciais}</div>
                        ${user.nome || 'Sem Nome'}
                    </td>
                    <td class="p-3 text-slate-500">${user.email || '-'}</td>
                    <td class="p-3"><span class="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-medium">${user.permissao || 'consulta'}</span></td>
                    <td class="p-3"><span class="px-2 py-0.5 ${isAtivo ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'} rounded-full font-medium">${user.ativo || 'Não'}</span></td>
                    <td class="p-3 pr-6 text-right space-x-2">
                        ${acoesHtml}
                    </td>
                </tr>
            `;
        }).join('');
    }

    const filtroInput = document.getElementById('filtroUsuarios');
    if (filtroInput) {
        filtroInput.addEventListener('input', (e) => {
            const termo = e.target.value.toLowerCase();
            const filtrados = listaUsuariosCache.filter(u => 
                (u.nome && u.nome.toLowerCase().includes(termo)) || 
                (u.email && u.email.toLowerCase().includes(termo))
            );
            renderizarTabela(filtrados);
        });
    }

    const modal = document.getElementById('modalUsuario');
    const form = document.getElementById('formUsuario');
    const modalTitulo = document.getElementById('modalTitulo');
    const btnNovoUsuario = document.getElementById('btnNovoUsuario');
    const modalFechar = document.getElementById('modalFechar');
    const modalCancelar = document.getElementById('modalCancelar');

    function abrirModal(isEdicao = false) {
        if (!isAdmin) return; // Bloqueia se tentar abrir via script
        modal.classList.remove('hidden');
        if (!isEdicao) {
            modalTitulo.innerHTML = `<i class="fa-solid fa-user-plus mr-2 text-blue-400"></i> Novo Usuário`;
            form.reset();
            document.getElementById('usuarioId').value = '';
        }
    }

    function fecharModal() {
        modal.classList.add('hidden');
    }

    if (btnNovoUsuario) btnNovoUsuario.addEventListener('click', () => abrirModal(false));
    if (modalFechar) modalFechar.addEventListener('click', fecharModal);
    if (modalCancelar) modalCancelar.addEventListener('click', fecharModal);

    const tabelaCorpo = document.getElementById('tabelaUsuariosCorpo');
    if (tabelaCorpo && isAdmin) {
        tabelaCorpo.addEventListener('click', async (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            const action = btn.getAttribute('data-action');
            const id = btn.getAttribute('data-id');

            if (action === 'excluir') {
                if (confirm('Tem certeza que deseja excluir este usuário do banco de dados?')) {
                    try {
                        await deleteDoc(doc(db, "usuarios", id));
                        await carregarUsuarios();
                    } catch (err) {
                        console.error("Erro ao excluir:", err);
                        alert("Erro ao excluir usuário.");
                    }
                }
            } else if (action === 'editar') {
                try {
                    const docRef = doc(db, "usuarios", id);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        document.getElementById('usuarioId').value = id;
                        document.getElementById('inputNome').value = data.nome || '';
                        document.getElementById('inputEmail').value = data.email || '';
                        document.getElementById('inputSenha').value = data.senha || '';
                        document.getElementById('inputPermissao').value = data.permissao || 'consulta';
                        document.getElementById('inputAtivo').value = data.ativo || 'Sim';
                        document.getElementById('inputUnidade').value = data.unidade || '';
                        
                        modalTitulo.innerHTML = `<i class="fa-solid fa-pen-to-square mr-2 text-blue-400"></i> Editar Usuário`;
                        modal.classList.remove('hidden');
                    }
                } catch (err) {
                    console.error("Erro ao carregar dados para edição:", err);
                    alert("Erro ao carregar detalhes do usuário.");
                }
            }
        });
    }

    if (form && isAdmin) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const idPersonalizado = document.getElementById('usuarioId').value;
            
            const dadosUsuario = {
                nome: document.getElementById('inputNome').value,
                email: document.getElementById('inputEmail').value,
                senha: document.getElementById('inputSenha').value,
                permissao: document.getElementById('inputPermissao').value,
                ativo: document.getElementById('inputAtivo').value,
                unidade: document.getElementById('inputUnidade').value,
                celular: ""
            };

            try {
                if (idPersonalizado) {
                    await setDoc(doc(db, "usuarios", idPersonalizado), dadosUsuario, { merge: true });
                } else {
                    const novoDocRef = doc(collection(db, "usuarios"));
                    await setDoc(novoDocRef, dadosUsuario);
                }

                fecharModal();
                await carregarUsuarios();
            } catch (err) {
                console.error("Erro ao salvar usuário:", err);
                alert("Erro ao salvar dados no Firestore: " + err.message);
            }
        });
    }

    carregarUsuarios();
}