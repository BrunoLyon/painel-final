// js/components/userProfileModal.js - Modal de Perfil do Usuário e Assinatura Digital v2026.FIXED
import { DataService } from '../api.js';
import { ToastComponent } from './toastComponent.js';

export function renderUserProfileModal() {
    const existing = document.getElementById('modalUserProfileWrapper');
    if (existing) existing.remove();

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const nivelLogado = (uLogado.nivel || uLogado.permissao || '').toLowerCase();
    const isMaster = nivelLogado === 'master';

    const nivelAcessoHtml = isMaster ? `
        <div>
            <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nível de Acesso</label>
            <div class="px-4 py-2.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-xl font-black text-xs uppercase tracking-widest text-center">
                ${(uLogado.nivel || 'CONSULTA').toUpperCase()}
            </div>
        </div>
    ` : '';

    const cargoSetorHtml = isMaster ? `
        <div class="grid grid-cols-2 gap-4">
            <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cargo</label>
                <input type="text" id="profCargoUser" value="${uLogado.cargo || ''}" placeholder="Ex: Analista / Coordenador" class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-[#00a4a6]/20">
            </div>
            <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Setor</label>
                <input type="text" id="profSetorUser" value="${uLogado.setor || ''}" placeholder="Ex: Qualidade / Laboratório" class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-[#00a4a6]/20">
            </div>
        </div>
    ` : `
        <div class="grid grid-cols-2 gap-4">
            <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cargo</label>
                <input type="text" value="${uLogado.cargo || 'Não informado'}" readonly class="w-full px-4 py-2.5 bg-slate-100/80 border border-slate-200 rounded-xl font-bold text-slate-500 text-xs outline-none cursor-not-allowed">
            </div>
            <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Setor</label>
                <input type="text" value="${uLogado.setor || 'Não informado'}" readonly class="w-full px-4 py-2.5 bg-slate-100/80 border border-slate-200 rounded-xl font-bold text-slate-500 text-xs outline-none cursor-not-allowed">
            </div>
        </div>
    `;

    const wrapper = document.createElement('div');
    wrapper.id = 'modalUserProfileWrapper';
    wrapper.innerHTML = `
        <div id="modalUserProfile" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div class="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">

                <!-- CABEÇALHO -->
                <div class="bg-slate-800 text-white px-8 py-5 flex justify-between items-center border-b border-slate-700 shrink-0">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 bg-[#00a4a6] text-white rounded-2xl flex items-center justify-center font-black text-lg shadow">
                            <i class="fa-solid fa-user-pen"></i>
                        </div>
                        <div>
                            <h3 class="font-bold text-sm text-slate-100 uppercase tracking-wider">Meu Perfil & Assinatura</h3>
                            <p class="text-[9px] text-emerald-400 font-bold uppercase tracking-widest mt-0.5">Credenciais de Auditoria ANVISA</p>
                        </div>
                    </div>
                    <button id="closeUserProfileModal" class="text-slate-400 hover:text-white transition cursor-pointer p-1">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>

                <!-- CORPO ROLÁVEL -->
                <div class="p-8 space-y-6 overflow-y-auto flex-1">

                    <!-- DADOS PESSOAIS -->
                    <div class="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nome Completo</label>
                                <input type="text" id="profNomeUser" value="${uLogado.nome || ''}" class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-[#00a4a6]/20">
                            </div>
                            <div>
                                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Telefone / WhatsApp</label>
                                <input type="text" id="profTelefoneUser" value="${uLogado.telefone || ''}" placeholder="(11) 9xxxx-xxxx" class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:ring-2 focus:ring-[#00a4a6]/20">
                            </div>
                        </div>

                        <div>
                            <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">E-mail Corporativo</label>
                            <input type="email" value="${uLogado.email || ''}" readonly class="w-full px-4 py-2.5 bg-slate-100/80 border border-slate-200 rounded-xl font-bold text-slate-500 text-xs outline-none cursor-not-allowed">
                        </div>

                        ${nivelAcessoHtml}

                        ${cargoSetorHtml}

                        <div>
                            <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Unidade(s) com Acesso</label>
                            <p class="text-xs font-bold text-slate-700 bg-white p-3 rounded-xl border border-slate-200 uppercase">${uLogado.unidade_nome || 'Acesso Global / Multi-Unidades'}</p>
                        </div>
                    </div>

                    <!-- ASSINATURA DIGITAL -->
                    <div class="space-y-4">
                        <div class="flex justify-between items-center">
                            <label class="block text-[10px] font-bold text-[#00a4a6] uppercase tracking-wider">Assinatura Digital para Laudos</label>
                            <div class="flex gap-2 text-[9px] font-bold">
                                <button type="button" id="tabDrawSig" class="px-3 py-1 bg-[#00a4a6] text-white rounded-lg transition shadow-sm">✍️ Desenhar</button>
                                <button type="button" id="tabUploadSig" class="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition">📁 Upload PNG</button>
                            </div>
                        </div>

                        <!-- PAINEL A: CANVAS DESENHO -->
                        <div id="boxDrawSig" class="space-y-2 relative">
                            <!-- BLOQUEIO DE SEGURANÇA -->
                            <div id="overlayCanvasLock" class="${uLogado.assinatura_url ? '' : 'hidden'} absolute inset-0 bg-slate-100/95 backdrop-blur-[2px] rounded-2xl z-10 flex flex-col items-center justify-center p-4 text-center space-y-2 border border-slate-200">
                                <div class="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center text-lg shadow-sm">
                                    <i class="fa-solid fa-lock"></i>
                                </div>
                                <p class="text-xs font-bold text-slate-800">Assinatura gravada com sucesso!</p>
                                <p class="text-[9px] font-semibold text-slate-500 max-w-[260px]">Para liberar a edição e desenhar uma nova versão, clique abaixo em <span class="text-[#00a4a6] font-bold">"Substituir Assinatura"</span>.</p>
                            </div>

                            <div class="relative bg-white border-2 border-dashed border-slate-300 rounded-2xl p-1 shadow-inner">
                                <canvas id="canvasSignature" class="w-full h-40 cursor-crosshair touch-none bg-white rounded-xl"></canvas>
                                <p class="absolute bottom-2 right-3 text-[8px] font-bold text-slate-300 uppercase pointer-events-none">Desenhe sua assinatura acima</p>
                            </div>
                            <div class="flex justify-between items-center">
                                <button type="button" id="btnClearCanvas" class="text-[9px] font-bold text-red-500 hover:text-red-700 cursor-pointer flex items-center gap-1">
                                    <i class="fa-solid fa-eraser"></i> Limpar Desenho
                                </button>
                                <span class="text-[8px] text-slate-400 italic">Sua assinatura sairá impressa nos relatórios PDF.</span>
                            </div>
                        </div>

                        <!-- PAINEL B: UPLOAD PNG -->
                        <div id="boxUploadSig" class="hidden space-y-2">
                            <div class="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-2">
                                <i class="fa-solid fa-cloud-arrow-up text-2xl text-[#00a4a6]"></i>
                                <p class="text-xs font-bold text-slate-700">Selecione uma imagem da sua assinatura (PNG Transparente)</p>
                                <input type="file" id="inputSigFile" accept="image/png,image/jpeg" class="hidden">
                                <button type="button" onclick="document.getElementById('inputSigFile').click()" class="px-4 py-2 bg-white text-slate-700 font-bold border border-slate-200 rounded-xl text-xs hover:bg-slate-100 transition shadow-sm cursor-pointer">
                                    Escolher Arquivo...
                                </button>
                            </div>
                        </div>

                        <!-- PRÉ-VISUALIZAÇÃO -->
                        <div class="pt-2 border-t border-slate-100">
                            <div class="flex justify-between items-center mb-2">
                                <p class="text-[9px] font-bold text-slate-400 uppercase">Assinatura Gravada Atual:</p>
                                <button type="button" id="btnEditSig" class="${uLogado.assinatura_url ? '' : 'hidden'} text-[9px] font-bold text-[#00a4a6] hover:text-[#008a8c] cursor-pointer flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 transition shadow-sm">
                                    <i class="fa-solid fa-pen-to-square"></i> Substituir Assinatura
                                </button>
                            </div>
                            <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-center min-h-[70px]">
                                <img id="imgSigPreview" src="${uLogado.assinatura_url || ''}" alt="Sem assinatura cadastrada" class="${uLogado.assinatura_url ? '' : 'hidden'} max-h-14 object-contain">
                                <p id="textSigEmpty" class="${uLogado.assinatura_url ? 'hidden' : ''} text-xs text-slate-400 italic font-semibold">Nenhuma assinatura cadastrada até o momento.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- RODAPÉ DE AÇÕES -->
                <div class="bg-slate-50 px-8 py-5 flex justify-end gap-3 border-t border-slate-200 shrink-0">
                    <button type="button" id="btnCancelProfile" class="px-6 py-2.5 text-slate-500 font-bold uppercase text-[10px] cursor-pointer">Cancelar</button>
                    <button type="button" id="btnSaveProfile" class="px-8 py-2.5 bg-[#00a4a6] hover:bg-[#008a8c] text-white font-black rounded-xl uppercase text-[10px] shadow-lg shadow-emerald-100 transition cursor-pointer flex items-center gap-2">
                        <i class="fa-solid fa-floppy-disk"></i> Salvar Perfil & Assinatura
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(wrapper);
    atrelarEventosProfileModal(uLogado);
}

function atrelarEventosProfileModal(uLogado) {
    const modalWrapper = document.getElementById('modalUserProfileWrapper');
    const closeBtn = document.getElementById('closeUserProfileModal');
    const cancelBtn = document.getElementById('btnCancelProfile');
    const saveBtn = document.getElementById('btnSaveProfile');

    const tabDraw = document.getElementById('tabDrawSig');
    const tabUpload = document.getElementById('tabUploadSig');
    const boxDraw = document.getElementById('boxDrawSig');
    const boxUpload = document.getElementById('boxUploadSig');

    const canvas = document.getElementById('canvasSignature');
    const clearBtn = document.getElementById('btnClearCanvas');
    const fileInput = document.getElementById('inputSigFile');
    const imgPreview = document.getElementById('imgSigPreview');
    const textEmpty = document.getElementById('textSigEmpty');
    const btnEditSig = document.getElementById('btnEditSig');

    let currentSignatureDataUrl = uLogado.assinatura_url || null;
    const nivelLogado = (uLogado.nivel || uLogado.permissao || '').toLowerCase();
    const isMaster = nivelLogado === 'master';

    const fechar = () => modalWrapper.remove();
    if (closeBtn) closeBtn.onclick = fechar;
    if (cancelBtn) cancelBtn.onclick = fechar;

    // MÁSCARA TELEFONE
    const telInput = document.getElementById('profTelefoneUser');
    if (telInput) {
        telInput.oninput = (e) => {
            let v = e.target.value.replace(/\D/g, '');
            if (v.length > 11) v = v.slice(0, 11);
            if (v.length > 10) e.target.value = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
            else if (v.length > 6) e.target.value = `(${v.slice(0,2)}) ${v.slice(2,6)}-${v.slice(6)}`;
            else if (v.length > 2) e.target.value = `(${v.slice(0,2)}) ${v.slice(2)}`;
            else if (v.length > 0) e.target.value = `(${v}`;
            else e.target.value = '';
        };
    }

    // NAVEGAÇÃO DE TABS
    if (tabDraw && tabUpload) {
        tabDraw.onclick = () => {
            tabDraw.className = "px-3 py-1 bg-[#00a4a6] text-white rounded-lg transition shadow-sm";
            tabUpload.className = "px-3 py-1 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition";
            boxDraw.classList.remove('hidden');
            boxUpload.classList.add('hidden');
        };

        tabUpload.onclick = () => {
            tabUpload.className = "px-3 py-1 bg-[#00a4a6] text-white rounded-lg transition shadow-sm";
            tabDraw.className = "px-3 py-1 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition";
            boxUpload.classList.remove('hidden');
            boxDraw.classList.add('hidden');
        };
    }

    let ajustarTamanhoCanvas = () => {};

    // LÓGICA DO CANVAS DE ASSINATURA
    if (canvas) {
        const ctx = canvas.getContext('2d');

        ajustarTamanhoCanvas = () => {
            const rect = canvas.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                canvas.width = rect.width;
                canvas.height = rect.height;
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
            }
        };

        setTimeout(ajustarTamanhoCanvas, 100);

        let isDrawing = false;
        let hasDrawn = false;

        const getPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        };

        const startDraw = (e) => {
            isDrawing = true;
            hasDrawn = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
        };

        const draw = (e) => {
            if (!isDrawing) return;
            if (e.cancelable) e.preventDefault();
            const pos = getPos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        };

        const stopDraw = () => {
            if (isDrawing) {
                isDrawing = false;
                if (hasDrawn) {
                    currentSignatureDataUrl = canvas.toDataURL('image/png');
                    imgPreview.src = currentSignatureDataUrl;
                    imgPreview.classList.remove('hidden');
                    textEmpty.classList.add('hidden');
                    if (btnEditSig) btnEditSig.classList.remove('hidden');
                }
            }
        };

        canvas.addEventListener('mousedown', startDraw);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDraw);
        canvas.addEventListener('mouseleave', stopDraw);

        canvas.addEventListener('touchstart', startDraw);
        canvas.addEventListener('touchmove', draw);
        canvas.addEventListener('touchend', stopDraw);

        if (tabDraw) {
            const originalTabClick = tabDraw.onclick;
            tabDraw.onclick = () => {
                if (originalTabClick) originalTabClick();
                setTimeout(ajustarTamanhoCanvas, 50);
            };
        }

        if (clearBtn) {
            clearBtn.onclick = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                hasDrawn = false;
                if (!uLogado.assinatura_url) {
                    currentSignatureDataUrl = null;
                    imgPreview.classList.add('hidden');
                    textEmpty.classList.add('hidden'); // Ajustado para n sumir errado
                }
            };
        }
    }

    // BOTAO DE SUBSTITUIR / EDITAR ASSINATURA EXISTENTE
    if (btnEditSig) {
        btnEditSig.onclick = () => {
            currentSignatureDataUrl = null;
            const overlayLock = document.getElementById('overlayCanvasLock');
            if (overlayLock) overlayLock.classList.add('hidden');

            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                setTimeout(ajustarTamanhoCanvas, 50);
            }
            imgPreview.src = '';
            imgPreview.classList.add('hidden');
            textEmpty.classList.remove('hidden');
            btnEditSig.classList.add('hidden');
            ToastComponent.show("Quadro liberado! Desenhe sua nova assinatura acima.", "info");
        };
    }

    // UPLOAD DE IMAGEM PNG
    if (fileInput) {
        fileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    currentSignatureDataUrl = event.target.result;
                    imgPreview.src = currentSignatureDataUrl;
                    imgPreview.classList.remove('hidden');
                    textEmpty.classList.add('hidden');
                    if (btnEditSig) btnEditSig.classList.remove('hidden');
                    ToastComponent.show("Imagem da assinatura carregada!", "info");
                };
                reader.readAsDataURL(file);
            }
        };
    }

    // BOTÃO SALVAR
    if (saveBtn) {
        saveBtn.onclick = async () => {
            const novoNome = document.getElementById('profNomeUser').value.trim();
            const novoTel = document.getElementById('profTelefoneUser').value.trim();

            if (!novoNome) {
                ToastComponent.show("O Nome Completo não pode ficar em branco", "warning");
                return;
            }

            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Gravando...';

            try {
                const payload = {
                    nome: novoNome,
                    telefone: novoTel || null,
                    cargo: isMaster ? (document.getElementById('profCargoUser')?.value.trim() || null) : uLogado.cargo,
                    setor: isMaster ? (document.getElementById('profSetorUser')?.value.trim() || null) : uLogado.setor,
                    assinatura_url: currentSignatureDataUrl || null
                };

                const { error } = await DataService.salvarPerfilProprio(uLogado.id, payload);

                if (!error) {
                    const usuarioAtualizado = { ...uLogado, ...payload };
                    localStorage.setItem('usuarioLogado', JSON.stringify(usuarioAtualizado));
                    sessionStorage.setItem('usuarioLogado', JSON.stringify(usuarioAtualizado));

                    const nameDisp = document.getElementById('userNameDisplay');
                    if (nameDisp) nameDisp.innerText = novoNome;

                    ToastComponent.show("Perfil e Assinatura Digital salvos com sucesso!", "success");
                    fechar();
                } else {
                    ToastComponent.show("Erro ao salvar perfil no banco.", "error");
                }
            } catch (err) {
                console.error(err);
                ToastComponent.show("Erro de conexão.", "error");
            } finally {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Perfil & Assinatura';
            }
        };
    }
}
