// js/services/suporteService.js - Central de Suporte e Manuais v2026.FINAL
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

export async function renderSuporteView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
    const isMaster = (uLogado.nivel || '').toLowerCase() === 'master';

    container.innerHTML = `
        <div class="space-y-8 animate-fadeIn text-slate-700">
            <!-- SEÇÃO CONTATO -->
            <div class="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-8 md:p-12">
                <div class="flex items-center gap-4 mb-10 border-b border-slate-50 pb-6">
                    <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl shadow-sm">
                        <i class="fa-solid fa-headset"></i>
                    </div>
                    <div>
                        <h3 class="text-2xl font-bold text-slate-800 tracking-tight">Informações de Contato</h3>
                        <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Canais de Atendimento Oficial 4mall</p>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    <div class="space-y-2">
                        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Horário de atendimento</p>
                        <p class="text-sm font-bold text-slate-700 leading-tight">Segunda à Sexta<br><span class="text-[11px] font-medium text-slate-500">(exceto feriados e emenda)</span></p>
                    </div>

                    <div class="space-y-2">
                        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Telefone</p>
                        <a href="tel:+5511966831331" class="text-lg font-bold text-blue-600 hover:underline">+55 11 96683-1331</a>
                    </div>

                    <div class="space-y-2">
                        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">E-mail</p>
                        <a href="mailto:suporte@4mallsolutions.com.br" class="text-sm font-bold text-slate-700 hover:text-blue-600 transition">suporte@4mallsolutions.com.br</a>
                    </div>

                    <div class="space-y-2">
                        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">WhatsApp</p>
                        <a href="https://wa.me/5511966831331" target="_blank" class="flex items-center gap-2 text-emerald-600 font-bold hover:scale-105 transition origin-left">
                            <i class="fa-brands fa-whatsapp text-xl"></i> +55 11 96683-1331
                        </a>
                    </div>
                </div>
            </div>

            <!-- SEÇÃO MANUAIS -->
            <div class="bg-slate-25 rounded-[2.5rem] shadow-sm border border-slate-100 p-8 md:p-12">
                <div class="flex items-center gap-4 mb-10 border-b border-slate-100 pb-6">
                    <div class="w-12 h-12 bg-white text-slate-800 rounded-2xl flex items-center justify-center text-xl shadow-sm border border-slate-100">
                        <i class="fa-solid fa-book-open"></i>
                    </div>
                    <div>
                        <h3 class="text-2xl font-bold text-slate-800 tracking-tight">Manuais de Instrução</h3>
                        <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Acesso rápido aos documentos técnicos</p>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <!-- MANUAL MS4PRO -->
                    <div class="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between h-48">
                        <div>
                            <p class="text-[9px] font-bold text-blue-600 uppercase tracking-widest mb-2">Hardware</p>
                            <h4 class="text-lg font-bold text-slate-800 leading-tight">MS4Pro Manual</h4>
                        </div>
                        <div class="flex items-center justify-between">
                            <a id="linkManualMS4" href="#" target="_blank" class="text-xs font-bold text-slate-400 pointer-events-none opacity-50 flex items-center gap-2">
                                <i class="fa-solid fa-file-pdf"></i> Clique aqui para abrir
                            </a>
                            <div class="${isMaster ? '' : 'hidden'}">
                                <input type="file" id="uploadMS4" class="hidden" accept=".pdf">
                                <button onclick="document.getElementById('uploadMS4').click()" class="w-8 h-8 bg-slate-50 text-slate-400 rounded-xl border border-slate-100 hover:text-blue-600 hover:border-blue-200 transition"><i class="fa-solid fa-upload text-xs"></i></button>
                            </div>
                        </div>
                    </div>

                    <!-- MANUAL APK -->
                    <div class="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between h-48">
                        <div>
                            <p class="text-[9px] font-bold text-blue-600 uppercase tracking-widest mb-2">Mobile</p>
                            <h4 class="text-lg font-bold text-slate-800 leading-tight">4Mall Conect Apk manual</h4>
                        </div>
                        <div class="flex items-center justify-between">
                            <a id="linkManualApk" href="#" target="_blank" class="text-xs font-bold text-slate-400 pointer-events-none opacity-50 flex items-center gap-2">
                                <i class="fa-solid fa-file-pdf"></i> Clique aqui para abrir
                            </a>
                            <div class="${isMaster ? '' : 'hidden'}">
                                <input type="file" id="uploadApk" class="hidden" accept=".pdf">
                                <button onclick="document.getElementById('uploadApk').click()" class="w-8 h-8 bg-slate-50 text-slate-400 rounded-xl border border-slate-100 hover:text-blue-600 hover:border-blue-200 transition"><i class="fa-solid fa-upload text-xs"></i></button>
                            </div>
                        </div>
                    </div>

                    <!-- MANUAL SITE -->
                    <div class="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between h-48">
                        <div>
                            <p class="text-[9px] font-bold text-blue-600 uppercase tracking-widest mb-2">Plataforma</p>
                            <h4 class="text-lg font-bold text-slate-800 leading-tight">Site de Monitoramento Manual</h4>
                        </div>
                        <div class="flex items-center justify-between">
                            <a id="linkManualSite" href="#" target="_blank" class="text-xs font-bold text-slate-400 pointer-events-none opacity-50 flex items-center gap-2">
                                <i class="fa-solid fa-file-pdf"></i> Clique aqui para abrir
                            </a>
                            <div class="${isMaster ? '' : 'hidden'}">
                                <input type="file" id="uploadSite" class="hidden" accept=".pdf">
                                <button onclick="document.getElementById('uploadSite').click()" class="w-8 h-8 bg-slate-50 text-slate-400 rounded-xl border border-slate-100 hover:text-blue-600 hover:border-blue-200 transition"><i class="fa-solid fa-upload text-xs"></i></button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- SEÇÃO DOWNLOADS APK -->
            <div class="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-8 md:p-12">
                <div class="flex items-center gap-4 mb-10 border-b border-slate-50 pb-6">
                    <div class="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-xl shadow-sm">
                        <i class="fa-solid fa-cloud-arrow-down"></i>
                    </div>
                    <div>
                        <h3 class="text-2xl font-bold text-slate-800 tracking-tight">Downloads de Aplicativos</h3>
                        <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Versões oficiais para dispositivos Android</p>
                    </div>
                </div>

                <div class="flex flex-col md:flex-row items-center justify-between gap-8 bg-slate-50/50 p-8 rounded-[2rem] border border-slate-100/80">
                    <div class="flex items-center gap-6">
                        <div class="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-3xl text-emerald-500 shadow-sm border border-slate-100">
                            <i class="fa-solid fa-circle-arrow-down"></i>
                        </div>
                        <div>
                            <h4 class="text-lg font-black text-slate-800">4mall Conect Apk</h4>
                        </div>
                    </div>
                    <a href="https://zxyghzzyoisatlcjonoc.supabase.co/storage/v1/object/public/downloads/Gateway_4Mall_V3.5_.apk" download class="w-full md:w-auto px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-emerald-100 transition-all flex items-center justify-center gap-3">
                        <i class="fa-solid fa-download"></i> Baixar Agora
                    </a>
                </div>
            </div>
        </div>
    `;

    async function loadManuais() {
        const config = await DataService.buscarSuporteConfig();
        if (config) {
            atualizarLink('linkManualMS4', config.url_ms4);
            atualizarLink('linkManualApk', config.url_apk);
            atualizarLink('linkManualSite', config.url_site);
        }
    }

    function atualizarLink(id, url) {
        const el = document.getElementById(id);
        if (el && url) {
            el.href = url;
            el.classList.remove('text-slate-400', 'pointer-events-none', 'opacity-50');
            el.classList.add('text-blue-600', 'hover:text-blue-700');
        }
    }

    async function handleUpload(file, key) {
        if (!file) return;
        ToastComponent.show("Enviando manual...", "info");
        try {
            // Usamos um MAC fictício 'SUPORTE' para o upload
            const publicUrl = await DataService.uploadArquivo('SUPORTE', file, 'MANUAL');
            const configAtual = await DataService.buscarSuporteConfig() || {};
            await DataService.salvarSuporteConfig({ ...configAtual, [key]: publicUrl });
            ToastComponent.show("Manual atualizado!", "success");
            loadManuais();
        } catch (e) {
            console.error(e);
            ToastComponent.show("Erro ao enviar arquivo", "error");
        }
    }

    if (isMaster) {
        document.getElementById('uploadMS4').onchange = (e) => handleUpload(e.target.files[0], 'url_ms4');
        document.getElementById('uploadApk').onchange = (e) => handleUpload(e.target.files[0], 'url_apk');
        document.getElementById('uploadSite').onchange = (e) => handleUpload(e.target.files[0], 'url_site');
    }

    loadManuais();
}
