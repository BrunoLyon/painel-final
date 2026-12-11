// js/services/assistantService.js - Assistente Nativo 4MALL v2026.FINAL
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

let userCache = null;
let eqsCache = [];
let eqSelecionadoValor = null;

export function initAssistantWidget(user) {
    userCache = user;

    // Remove widget antigo se já existir
    const existing = document.getElementById('assistantWidgetWrapper');
    if (existing) existing.remove();

    const wrapper = document.createElement('div');
    wrapper.id = 'assistantWidgetWrapper';
    wrapper.innerHTML = `
        <!-- BOTÃO FLUTUANTE -->
        <button id="btnOpenAssistant" class="fixed bottom-6 right-6 z-40 bg-[#00a4a6] hover:bg-[#008a8c] text-white px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-3 active:scale-95 transition-all cursor-pointer border-2 border-white/20">
            <div class="relative flex h-3 w-3">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-400"></span>
            </div>
            <img src="./mallo.png" alt="Mallo" class="w-8 h-8 rounded-full object-cover border border-white/40 shadow-sm" onerror="this.onerror=null; this.src='./LOGO TOP BAR.png';">
            <span class="text-xs font-black uppercase tracking-wider hidden sm:inline">Mallo Assistente</span>
        </button>

        <!-- CAIXA DO ASSISTENTE (DRAWER/MODAL) -->
        <div id="drawerAssistant" class="hidden fixed bottom-24 right-6 z-50 bg-white w-96 max-w-[calc(100vw-3rem)] rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden animate-slideUp">

            <!-- CABEÇALHO -->
            <div class="bg-slate-800 text-white p-6 flex justify-between items-center border-b border-slate-700">
                <div class="flex items-center gap-3">
                    <img src="./mallo.png" alt="Mallo" class="w-11 h-11 rounded-2xl object-cover border-2 border-[#00a4a6] shadow-md bg-white" onerror="this.onerror=null; this.src='./LOGO TOP BAR.png';">
                    <div>
                        <h4 class="font-black text-sm text-slate-100 leading-tight">Mallo Assistente 4MALL</h4>
                        <p class="text-[9px] font-bold text-emerald-400 uppercase tracking-widest mt-0.5">Disponível agora</p>
                    </div>
                </div>
                <button id="btnCloseAssistant" class="text-slate-400 hover:text-white transition cursor-pointer p-1">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>

            <!-- CORPO DAS OPÇÕES (ETAPA 1) -->
            <div id="stepCategories" class="p-6 space-y-4">
                <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p class="text-xs font-bold text-slate-800">Olá, <span class="text-[#00a4a6]">${user?.nome || 'Usuário'}</span>!</p>
                    <p class="text-[10px] text-slate-500 font-medium mt-1">Como nosso suporte pode te ajudar hoje?</p>
                </div>

                <div class="space-y-2">
                    <button class="btn-category w-full p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl text-left transition flex items-center justify-between group cursor-pointer" data-cat="Equipamento com Defeito">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center"><i class="fa-solid fa-triangle-exclamation text-xs"></i></div>
                            <div>
                                <p class="text-xs font-black text-slate-800">Equipamento com Problema</p>
                                <p class="text-[9px] text-slate-400 font-semibold">Sensor travado, sem leitura, etc.</p>
                            </div>
                        </div>
                        <i class="fa-solid fa-chevron-right text-xs text-slate-300 group-hover:translate-x-1 transition-transform"></i>
                    </button>

                    <button class="btn-category w-full p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl text-left transition flex items-center justify-between group cursor-pointer" data-cat="Solicitação de Acesso / Unidade">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><i class="fa-solid fa-key text-xs"></i></div>
                            <div>
                                <p class="text-xs font-black text-slate-800">Solicitar Acesso / Unidade</p>
                                <p class="text-[9px] text-slate-400 font-semibold">Novo usuário ou nova unidade</p>
                            </div>
                        </div>
                        <i class="fa-solid fa-chevron-right text-xs text-slate-300 group-hover:translate-x-1 transition-transform"></i>
                    </button>

                    <button class="btn-category w-full p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl text-left transition flex items-center justify-between group cursor-pointer" data-cat="Suporte Geral e Dúvidas">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><i class="fa-solid fa-circle-question text-xs"></i></div>
                            <div>
                                <p class="text-xs font-black text-slate-800">Dúvidas ou Suporte Geral</p>
                                <p class="text-[9px] text-slate-400 font-semibold">Ajuda no uso da plataforma</p>
                            </div>
                        </div>
                        <i class="fa-solid fa-chevron-right text-xs text-slate-300 group-hover:translate-x-1 transition-transform"></i>
                    </button>
                </div>
            </div>

            <!-- FORMULÁRIO DE ABERTURA (ETAPA 2) -->
            <div id="stepForm" class="hidden p-6 space-y-4">
                <div class="flex items-center gap-2 mb-2">
                    <button id="btnBackCategory" class="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer flex items-center gap-1">
                        <i class="fa-solid fa-arrow-left"></i> Voltar
                    </button>
                    <span class="text-slate-300">|</span>
                    <span id="selectedCategoryTitle" class="text-[10px] font-black text-[#00a4a6] uppercase tracking-wider truncate">--</span>
                </div>

                <!-- SELETOR CUSTOMIZADO DENTRO DO CARD (COM SCROLL VERTICAL LIMPO) -->
                <div id="boxEquipamentoSelect" class="hidden">
                    <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Selecione o Equipamento</label>
                    <div id="customEqListContainer" class="max-h-48 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 border-slate-200 shadow-inner">
                        <!-- Itens gerados via JS -->
                    </div>
                </div>

                <div>
                    <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Detalhamento do Chamado</label>
                    <textarea id="astMensagem" required placeholder="Descreva o problema ou a solicitação..." class="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 h-20 resize-none outline-none focus:ring-2 focus:ring-[#00a4a6]/20"></textarea>
                </div>

                <!-- CAMPOS OBRIGATÓRIOS DE CONTATO -->
                <div class="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Seu Nome <span class="text-red-500">*</span></label>
                        <input type="text" id="astNomeContato" required placeholder="Nome de quem solicita" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-[#00a4a6]/20">
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Telefone / Whats <span class="text-red-500">*</span></label>
                        <input type="text" id="astTelefoneContato" required placeholder="(11) 9xxxx-xxxx" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-[#00a4a6]/20">
                    </div>
                </div>

                <button id="btnEnviarChamado" class="w-full py-3.5 bg-[#00a4a6] hover:bg-[#008a8c] text-white font-black rounded-2xl uppercase text-[10px] tracking-widest shadow-lg shadow-emerald-100 transition cursor-pointer flex items-center justify-center gap-2">
                    <span>Enviar Chamado</span>
                    <i class="fa-solid fa-paper-plane text-xs"></i>
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(wrapper);
    atrelarEventosAssistant();
}

let categoriaSelecionada = '';

function atrelarEventosAssistant() {
    const btnOpen = document.getElementById('btnOpenAssistant');
    const btnClose = document.getElementById('btnCloseAssistant');
    const drawer = document.getElementById('drawerAssistant');
    const step1 = document.getElementById('stepCategories');
    const step2 = document.getElementById('stepForm');
    const btnBack = document.getElementById('btnBackCategory');
    const btnEnviar = document.getElementById('btnEnviarChamado');

    if (!btnOpen || !drawer) return;

    btnOpen.onclick = async () => {
        const isHidden = drawer.classList.contains('hidden');
        if (isHidden) {
            drawer.classList.remove('hidden');
            eqsCache = await DataService.buscarPainelCompleto();
            popularEquipamentosCustomList();
        } else {
            drawer.classList.add('hidden');
        }
    };

    btnClose.onclick = () => drawer.classList.add('hidden');

    // MÁSCARA E TRAVA ANTI-LETRAS NO TELEFONE
    const inputTel = document.getElementById('astTelefoneContato');
    if (inputTel) {
        inputTel.oninput = (e) => {
            let v = e.target.value.replace(/\D/g, ''); // Remove tudo que não for número
            if (v.length > 11) v = v.slice(0, 11);

            // Aplica formatação automática (11) 91234-5678
            if (v.length > 10) {
                e.target.value = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
            } else if (v.length > 6) {
                e.target.value = `(${v.slice(0,2)}) ${v.slice(2,6)}-${v.slice(6)}`;
            } else if (v.length > 2) {
                e.target.value = `(${v.slice(0,2)}) ${v.slice(2)}`;
            } else if (v.length > 0) {
                e.target.value = `(${v}`;
            } else {
                e.target.value = '';
            }
        };
    }

    document.querySelectorAll('.btn-category').forEach(btn => {
        btn.onclick = () => {
            categoriaSelecionada = btn.dataset.cat;
            document.getElementById('selectedCategoryTitle').innerText = categoriaSelecionada;

            // Preenche o nome do usuário se estiver vazio
            const inputNome = document.getElementById('astNomeContato');
            if (inputNome && !inputNome.value) {
                inputNome.value = userCache?.nome || '';
            }

            const boxEq = document.getElementById('boxEquipamentoSelect');
            if (categoriaSelecionada === 'Equipamento com Defeito') {
                boxEq.classList.remove('hidden');
            } else {
                boxEq.classList.add('hidden');
            }

            step1.classList.add('hidden');
            step2.classList.remove('hidden');
        };
    });

    btnBack.onclick = () => {
        step2.classList.add('hidden');
        step1.classList.remove('hidden');
    };

    btnEnviar.onclick = async () => {
        const msg = document.getElementById('astMensagem').value.trim();
        const nomeContato = document.getElementById('astNomeContato')?.value.trim();
        const telefoneContato = document.getElementById('astTelefoneContato')?.value.trim();
        const boxEq = document.getElementById('boxEquipamentoSelect');
        const precisaEq = !boxEq.classList.contains('hidden');

        if (precisaEq && !eqSelecionadoValor) {
            ToastComponent.show("Por favor, selecione um equipamento da lista.", "warning");
            return;
        }

        if (!msg) {
            ToastComponent.show("Por favor, descreva o seu chamado.", "warning");
            return;
        }

        // VALIDAÇÃO OBRIGATÓRIA DE CONTATO COM TRAVA DE TELEFONE
        const apenasNumerosTel = (telefoneContato || '').replace(/\D/g, '');
        if (!nomeContato || apenasNumerosTel.length < 10) {
            ToastComponent.show("Informe um Nome e Telefone válido com DDD (mínimo 10 dígitos)!", "error");
            return;
        }

        btnEnviar.disabled = true;
        btnEnviar.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Enviando...';

        try {
            const payload = {
                nome: nomeContato,
                telefone: telefoneContato,
                email: userCache?.email || 'N/A',
                nivel: (userCache?.nivel || 'consulta').toUpperCase(),
                unidade: userCache?.unidade_nome || 'Acesso Global',
                categoria: categoriaSelecionada,
                equipamento: precisaEq ? eqSelecionadoValor : null,
                mensagem: msg
            };

            const { error } = await DataService.enviarChamadoSuporte(payload);

            if (!error) {
                ToastComponent.show("Chamado enviado com sucesso! Nossa equipe entrará em contato.", "success");
                document.getElementById('astMensagem').value = '';
                document.getElementById('astTelefoneContato').value = '';
                eqSelecionadoValor = null;
                step2.classList.add('hidden');
                step1.classList.remove('hidden');
                drawer.classList.add('hidden');
            } else {
                ToastComponent.show("Erro ao enviar chamado. Tente novamente.", "error");
            }
        } catch (err) {
            console.error(err);
            ToastComponent.show("Falha de conexão.", "error");
        } finally {
            btnEnviar.disabled = false;
            btnEnviar.innerHTML = '<span>Enviar Chamado</span><i class="fa-solid fa-paper-plane text-xs"></i>';
        }
    };
}

function popularEquipamentosCustomList() {
    const list = document.getElementById('customEqListContainer');
    if (!list) return;

    eqSelecionadoValor = null;

    if (eqsCache.length === 0) {
        list.innerHTML = '<p class="p-4 text-center text-xs text-slate-400 italic">Nenhum equipamento localizado</p>';
        return;
    }

    const unidadesUnicas = [...new Set(eqsCache.map(e => e.unidade_nome || 'Geral'))].sort();
    let html = '';

    unidadesUnicas.forEach(uniNome => {
        const eqsDaUni = eqsCache.filter(e => (e.unidade_nome || 'Geral') === uniNome);
        html += `<div class="text-[9px] font-black text-[#00a4a6] uppercase tracking-widest pt-1 px-1 mb-1 border-b border-slate-200 pb-1">🏢 ${uniNome}</div>`;

        eqsDaUni.forEach(e => {
            const valorEnvioCompleto = `${e.tipo || 'ATIVO'} - ${e.nome_exibicao} (MAC: ${e.mac} | SÉRIE: ${e.numero_serie || 'N/I'} | MODELO: ${e.modelo || 'N/I'} | UNIDADE: ${uniNome})`;

            html += `
                <div class="eq-card-option p-3 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-all flex items-center justify-between group" data-value="${valorEnvioCompleto}">
                    <div class="min-w-0 flex-1 pr-2">
                        <p class="font-black text-xs text-slate-800 truncate">${e.nome_exibicao}</p>
                        <p class="text-[9px] font-bold text-slate-400 uppercase truncate mt-0.5">${e.tipo || 'ATIVO'} • ${e.modelo || 'N/I'} • SN: ${e.numero_serie || 'N/I'}</p>
                    </div>
                    <i class="fa-solid fa-circle-check text-slate-200 text-sm check-icon group-hover:text-[#00a4a6] transition-colors"></i>
                </div>
            `;
        });
    });

    list.innerHTML = html;

    // Adiciona evento de seleção aos cards customizados
    document.querySelectorAll('.eq-card-option').forEach(card => {
        card.onclick = () => {
            document.querySelectorAll('.eq-card-option').forEach(c => {
                c.classList.remove('border-[#00a4a6]', 'bg-brand-50/40', 'ring-2', 'ring-[#00a4a6]/20');
                const icon = c.querySelector('.check-icon');
                if (icon) icon.className = 'fa-solid fa-circle-check text-slate-200 text-sm check-icon';
            });

            card.classList.add('border-[#00a4a6]', 'bg-brand-50/40', 'ring-2', 'ring-[#00a4a6]/20');
            const icon = card.querySelector('.check-icon');
            if (icon) icon.className = 'fa-solid fa-circle-check text-[#00a4a6] text-sm check-icon';

            eqSelecionadoValor = card.dataset.value;
        };
    });
}
