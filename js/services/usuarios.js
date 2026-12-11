// js/services/usuarios.js - Central de Acessos com Modal Otimizado em Grid Horizontal v2026.MASTER
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';
import { supabase } from '../supabase-config.js';

export async function renderUsuariosView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const nivelLogado = (uLogado.nivel || uLogado.permissao || '').toLowerCase();

    if (nivelLogado !== 'master') {
        container.innerHTML = `<div class="p-20 text-center text-red-500 font-bold uppercase tracking-widest">Acesso restrito ao Master.</div>`;
        return;
    }

    container.innerHTML = `
        <div class="space-y-6 animate-fadeIn">
            <!-- HEADER -->
            <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-slate-25 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 gap-6">
                <div>
                    <h3 class="text-xl font-bold text-slate-800 flex items-center">
                        <i class="fa-solid fa-users text-blue-600 mr-3 text-sm"></i> Controle de Acessos
                    </h3>
                    <p class="text-[9px] text-slate-400 font-semibold uppercase mt-1 tracking-widest">Gestão de Níveis e Permissões</p>
                </div>
                <button id="btnNovoUsuario" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-[10px] uppercase tracking-widest transition shadow-lg shadow-blue-100 cursor-pointer">
                    <i class="fa-solid fa-plus mr-2"></i> Novo Usuário
                </button>
            </div>

            <!-- TABELA COM PESQUISA E FILTRO -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                <div class="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4">
                    <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-4">Usuários do Sistema</span>
                    <div class="flex items-center gap-3 w-full sm:w-auto">
                        <div class="relative flex-1 sm:w-72">
                            <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-[10px]"></i>
                            <input type="text" id="filtroUsuarios" placeholder="Pesquisar por nome ou e-mail..." class="w-full pl-8 pr-4 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-600/5 outline-none font-semibold text-slate-600 transition-all">
                        </div>
                        <select id="filtroUnidadeUser" class="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-600 outline-none cursor-pointer">
                            <option value="">Todas as Unidades</option>
                        </select>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse" id="tableUsers">
                        <thead>
                            <tr class="bg-blue-600 text-white font-bold uppercase text-[8px] tracking-widest">
                                <th class="p-5 pl-10 border-b border-blue-700">Nome / E-mail</th>
                                <th class="p-5 text-center border-b border-blue-700">Nível</th>
                                <th class="p-5 text-center border-b border-blue-700">Unidades Permitidas</th>
                                <th class="p-5 pr-10 text-right border-b border-blue-700">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyUsers" class="divide-y divide-slate-100 text-slate-600 font-medium"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- MODAL OTIMIZADO EM GRID HORIZONTAL -->
        <div id="modalUser" class="hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn">
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700">
                    <h3 id="modalUserTitle" class="font-bold text-sm uppercase tracking-widest text-blue-400">Perfil</h3>
                    <button id="closeModalUser" class="text-slate-400 hover:text-white cursor-pointer"><i class="fa-solid fa-xmark text-lg"></i></button>
                </div>
                <form id="formUser" class="p-8 space-y-6 overflow-y-auto flex-1">
                    <input type="hidden" id="editUserId">

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">E-mail Corporativo</label>
                            <input type="email" id="editUserEmail" required class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Nome Completo</label>
                            <input type="text" id="editUserName" required class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Cargo</label>
                            <input type="text" id="editUserCargo" placeholder="Ex: Analista / Coordenador" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Setor</label>
                            <input type="text" id="editUserSetor" placeholder="Ex: Qualidade / Hemoterapia" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Senha (Opcional)</label>
                            <input type="password" id="editUserPass" placeholder="••••••" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none">
                            <p class="text-[8px] text-slate-400 mt-1 ml-1">* Mínimo 6 caracteres. Deixe vazio para manter a atual.</p>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Nível de Acesso</label>
                            <select id="editUserNivel" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800">
                                <option value="master">MASTER (Acesso Global)</option>
                                <option value="coordenador">COORDENADOR</option>
                                <option value="consulta">CONSULTA</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block text-[10px] font-bold text-[#00a4a6] uppercase mb-2 ml-1">Assinatura Digital (URL Imagem PNG)</label>
                        <input type="url" id="editUserAssinatura" placeholder="https://.../assinatura.png" class="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 outline-none placeholder:text-slate-300">
                        <p class="text-[8px] text-slate-400 mt-1 ml-1">* Imagem da assinatura para laudos oficiais de auditoria ANVISA.</p>
                    </div>

                    <!-- CAIXA DE MÚLTIPLAS UNIDADES E SETORES (CHECKBOXES EM GRID) -->
                    <div id="boxUnidadesContainer">
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Unidades e Setores Permitidos</label>
                        <div id="containerUnidadesCheck" class="bg-slate-50 p-6 rounded-3xl border border-slate-200 max-h-80 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
                            <!-- Checkboxes gerados via JS -->
                        </div>
                        <p class="text-[8px] text-slate-400 mt-2 ml-1">* Marque as unidades e os respectivos setores permitidos. Se o nível for MASTER, o acesso será automático para todas.</p>
                    </div>

                    <div class="flex justify-end gap-3 pt-6 border-t border-slate-100">
                        <button type="button" id="btnCancelUser" class="px-6 py-2.5 text-slate-400 font-bold uppercase text-[10px]">Sair</button>
                        <button type="submit" id="btnSalvarUser" class="px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl uppercase text-[10px] shadow-lg hover:bg-blue-700 transition">Gravar Perfil</button>
                    </div>
                </form>
            </div>
        </div>
    `;

    let cacheUsers = [];
    let cacheUnidades = [];

    const carregar = async () => {
        try {
            const [users, unidades] = await Promise.all([DataService.buscarTodosUsuarios(), DataService.buscarUnidades()]);
            cacheUsers = users; cacheUnidades = unidades;

            const selectFiltroUni = document.getElementById('filtroUnidadeUser');
            if (selectFiltroUni) {
                const atualVal = selectFiltroUni.value;
                selectFiltroUni.innerHTML = '<option value="">Todas as Unidades</option>' +
                    cacheUnidades.map(u => `<option value="${u.id}">${u.nome_unidade}</option>`).join('');
                selectFiltroUni.value = atualVal;
            }

            renderTabela();
        } catch (e) { console.error("Erro carga usuários:", e); }
    };

    async function renderCheckboxesUnidades(unidadesSelecionadasIds = [], setoresSelecionadosIds = []) {
        const box = document.getElementById('containerUnidadesCheck');
        if (!box) return;

        if (cacheUnidades.length === 0) {
            box.innerHTML = `<p class="text-xs text-slate-400 italic">Nenhuma unidade cadastrada.</p>`;
            return;
        }

        const setores = await DataService.buscarSetores() || [];

        box.innerHTML = cacheUnidades.map(u => {
            const checked = unidadesSelecionadasIds.includes(u.id);
            const setoresDaUnidade = setores.filter(s => s.unidade_id === u.id);

            let setoresHtml = '';
            if (setoresDaUnidade.length > 0) {
                setoresHtml = `
                    <div class="ml-6 mt-2 space-y-1.5 border-l-2 border-slate-100 pl-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        ${setoresDaUnidade.map(s => {
                            const sChecked = setoresSelecionadosIds.includes(s.id);
                            return `
                                <label class="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-slate-600 hover:text-blue-600 transition">
                                    <input type="checkbox" value="${s.id}" class="sector-check-item w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer" ${sChecked ? 'checked' : ''}>
                                    <span>${s.nome_setor}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                `;
            } else {
                setoresHtml = `<div class="ml-6 mt-1 text-[9px] text-slate-400 italic">Nenhum setor cadastrado nesta unidade.</div>`;
            }

            return `
                <div class="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3 shadow-2xs">
                    <label class="flex items-center gap-2.5 cursor-pointer text-xs font-black text-slate-800 hover:text-blue-600 transition">
                        <input type="checkbox" value="${u.id}" class="unit-check-item w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" ${checked ? 'checked' : ''}>
                        <span><i class="fa-solid fa-building mr-1.5 text-blue-600"></i>${u.nome_unidade}</span>
                    </label>
                    ${setoresHtml}
                </div>
            `;
        }).join('');
    }

    function renderTabela() {
        const tbody = document.getElementById('tbodyUsers');
        if (!tbody) return;

        const termoBusca = document.getElementById('filtroUsuarios')?.value.toLowerCase() || '';
        const unidadeFiltro = document.getElementById('filtroUnidadeUser')?.value || '';

        const usuariosFiltrados = cacheUsers.filter(user => {
            const nome = (user.nome || '').toLowerCase();
            const email = (user.email || '').toLowerCase();
            const matchBusca = nome.includes(termoBusca) || email.includes(termoBusca);

            if (!matchBusca) return false;

            if (unidadeFiltro) {
                const nivel = (user.nivel || 'consulta').toLowerCase();
                if (nivel === 'master') return true;

                const uIds = (user.unidades_ids && user.unidades_ids.length > 0)
                    ? user.unidades_ids
                    : (user.unidade_id ? [user.unidade_id] : []);

                if (!uIds.includes(unidadeFiltro)) return false;
            }

            return true;
        });

        if (usuariosFiltrados.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="p-10 text-center text-slate-400 italic">Nenhum usuário localizado.</td></tr>`;
            return;
        }

        tbody.innerHTML = usuariosFiltrados.map(user => {
            const nivel = (user.nivel || 'consulta').toLowerCase();
            const corNivel = nivel === 'master' ? 'bg-purple-50 text-purple-600' : (nivel === 'coordenador' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500');

            let textoUnidades = 'GLOBAL';
            if (nivel !== 'master') {
                const uIds = (user.unidades_ids && user.unidades_ids.length > 0)
                    ? user.unidades_ids
                    : (user.unidade_id ? [user.unidade_id] : []);

                const unis = cacheUnidades.filter(x => uIds.includes(x.id));
                if (unis.length > 0) {
                    textoUnidades = unis.map(u => u.nome_unidade).join(', ');
                } else {
                    textoUnidades = 'NENHUMA';
                }
            }

            return `
            <tr class="hover:bg-slate-50 transition bg-white">
                <td class="p-5 pl-10">
                    <p class="font-bold text-slate-800 text-sm">${user.nome || 'Usuário'}</p>
                    <p class="text-[10px] text-slate-400 font-semibold">${user.email}</p>
                </td>
                <td class="p-5 text-center">
                    <span class="px-3 py-1.5 ${corNivel} rounded-full font-bold text-[9px] uppercase tracking-widest border border-current opacity-80">${nivel}</span>
                </td>
                <td class="p-5 text-center">
                    <span class="text-[10px] font-bold text-slate-500 uppercase tracking-tighter max-w-[200px] truncate inline-block" title="${textoUnidades}">${textoUnidades}</span>
                </td>
                <td class="p-5 pr-10 text-right space-x-2">
                    <button class="btn-edit-user text-slate-300 hover:text-blue-600 p-2 cursor-pointer transition" data-id="${user.id}"><i class="fa-solid fa-sliders text-base"></i></button>
                    <button class="btn-del-user text-slate-200 hover:text-red-500 p-2 cursor-pointer transition" data-id="${user.id}"><i class="fa-solid fa-trash-can text-base"></i></button>
                </td>
            </tr>`
        }).join('');

        tbody.onclick = async (e) => {
            const btnEdit = e.target.closest('.btn-edit-user');
            const btnDel = e.target.closest('.btn-del-user');

            if (btnEdit) {
                const user = cacheUsers.find(x => x.id === btnEdit.dataset.id);
                if (user) {
                    document.getElementById('modalUserTitle').innerText = "Editar Usuário";
                    document.getElementById('editUserId').value = user.id;
                    document.getElementById('editUserEmail').value = user.email;
                    document.getElementById('editUserEmail').readOnly = true;
                    document.getElementById('editUserName').value = user.nome || '';
                    if (document.getElementById('editUserCargo')) document.getElementById('editUserCargo').value = user.cargo || '';
                    if (document.getElementById('editUserSetor')) document.getElementById('editUserSetor').value = user.setor || '';
                    document.getElementById('editUserPass').value = '';
                    if (document.getElementById('editUserAssinatura')) document.getElementById('editUserAssinatura').value = user.assinatura_url || '';

                    const nivel = (user.nivel || 'consulta').toLowerCase();
                    document.getElementById('editUserNivel').value = nivel;

                    const uIds = (user.unidades_ids && user.unidades_ids.length > 0)
                        ? user.unidades_ids
                        : (user.unidade_id ? [user.unidade_id] : []);

                    let sIds = user.setores_ids || [];
                    if (typeof sIds === 'string') {
                        try { sIds = JSON.parse(sIds); } catch (e) { sIds = []; }
                    }
                    if (!Array.isArray(sIds)) sIds = [];

                    await renderCheckboxesUnidades(uIds, sIds);
                    document.getElementById('modalUser').classList.remove('hidden');
                }
            }

            if (btnDel) {
                if (confirm("Remover este acesso?")) {
                    const { error } = await DataService.deletarUsuario(btnDel.dataset.id);
                    if (!error) { ToastComponent.show("Removido!", "success"); carregar(); }
                }
            }
        };
    }

    const inputBusca = document.getElementById('filtroUsuarios');
    if (inputBusca) inputBusca.oninput = renderTabela;

    const selectUniFiltro = document.getElementById('filtroUnidadeUser');
    if (selectUniFiltro) selectUniFiltro.onchange = renderTabela;

    document.getElementById('btnNovoUsuario').onclick = async () => {
        document.getElementById('formUser').reset();
        document.getElementById('modalUserTitle').innerText = "Adicionar Usuário";
        document.getElementById('editUserId').value = '';
        document.getElementById('editUserEmail').readOnly = false;
        await renderCheckboxesUnidades([], []);
        document.getElementById('modalUser').classList.remove('hidden');
    };

    document.getElementById('closeModalUser').onclick = () => document.getElementById('modalUser').classList.add('hidden');
    document.getElementById('btnCancelUser').onclick = () => document.getElementById('modalUser').classList.add('hidden');

    document.getElementById('formUser').onsubmit = async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnSalvarUser');
        btn.disabled = true; btn.innerHTML = "Processando...";

        const id = document.getElementById('editUserId').value;
        const newPass = document.getElementById('editUserPass').value;

        const unitCheckboxes = document.querySelectorAll('.unit-check-item:checked');
        const unidadesIdsSelecionadas = Array.from(unitCheckboxes).map(cb => cb.value);

        const sectorCheckboxes = document.querySelectorAll('.sector-check-item:checked');
        const setoresIdsSelecionados = Array.from(sectorCheckboxes).map(cb => cb.value);

        const payload = {
            email: document.getElementById('editUserEmail').value,
            nome: document.getElementById('editUserName').value,
            cargo: document.getElementById('editUserCargo')?.value || null,
            setor: document.getElementById('editUserSetor')?.value || null,
            nivel: document.getElementById('editUserNivel').value,
            unidades_ids: unidadesIdsSelecionadas,
            setores_ids: setoresIdsSelecionados,
            unidade_id: unidadesIdsSelecionadas[0] || null,
            assinatura_url: document.getElementById('editUserAssinatura')?.value || null
        };

        try {
            if (id) {
                await DataService.salvarUsuario({ id, ...payload });

                if (newPass && newPass.length >= 6) {
                    const { error: passError } = await supabase.rpc('atualizar_senha_mestre', {
                        p_user_id: id,
                        p_nova_senha: newPass
                    });
                    if (passError) throw passError;
                }
            } else {
                const senhaFinal = newPass || 'Mudar@123';
                const { data: res, error: rpcError } = await supabase.rpc('criar_usuario_mestre', {
                    p_email: payload.email,
                    p_password: senhaFinal,
                    p_nome: payload.nome
                });

                if (rpcError) throw rpcError;

                if (res && res.id) {
                    await DataService.salvarUsuario({ id: res.id, ...payload });
                }
            }

            ToastComponent.show("Usuário sincronizado com sucesso!", "success");
            document.getElementById('modalUser').classList.add('hidden');
            carregar();
        } catch (err) {
            console.error("Erro Gestão Usuários:", err);
            ToastComponent.show("Erro ao processar: " + (err.message || "Falha técnica"), "error");
        } finally {
            btn.disabled = false; btn.innerHTML = "Gravar Perfil";
        }
    };

    carregar();
}
