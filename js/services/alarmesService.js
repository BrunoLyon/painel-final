// Arquivo: js/services/alarmesService.js
import { db } from '../firebase-config.js';
import { dbLeituras } from '../firebase-leituras-config.js';
import { collection, getDocs, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

let intervaloMonitoramento = null;

export async function renderAlarmesView(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (intervaloMonitoramento) {
        clearInterval(intervaloMonitoramento);
        intervaloMonitoramento = null;
    }

    const CONFIG_DOC_ID = 'configuracoes_gerais';

    container.innerHTML = `
        <div class="space-y-6">
            <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
                <div class="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-200 gap-4">
                    <div>
                        <h3 class="text-lg font-bold text-slate-800 flex items-center">
                            <i class="fa-solid fa-gear text-blue-600 mr-2"></i> Configurações e Automação de Alertas
                        </h3>
                        <p class="text-xs text-slate-500 mt-0.5">Sincronizado na nuvem: contatos, limites, cooldown anti-spam e silenciamentos.</p>
                    </div>
                    
                    <div class="flex items-center space-x-3 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
                        <span class="text-xs font-bold text-slate-700 uppercase">Sistema de Alarme:</span>
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" id="toggleAlarmeGeral" class="sr-only peer" checked>
                            <div class="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                        <span id="statusAlarmeGeralTexto" class="text-xs font-bold text-emerald-600">Ativo</span>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                    <div class="space-y-4 md:col-span-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wide">Adicionar Contato (Máx. 5)</h4>
                        <div>
                            <label class="block text-xs font-medium text-slate-600 mb-1">E-mail para Notificações</label>
                            <input type="email" id="inputEmailDestino" placeholder="ex: cliente@empresa.com" class="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-slate-600 mb-1">WhatsApp (com DDD)</label>
                            <input type="text" id="inputWhatsappDestino" placeholder="ex: 11999999999" class="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                        </div>
                        <button id="btnAdicionarContato" class="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-sm">
                            <i class="fa-solid fa-plus mr-1"></i> Adicionar à Lista
                        </button>

                        <div class="mt-4 pt-3 border-t border-slate-200">
                            <span class="text-[11px] font-bold text-slate-500 uppercase">Destinatários Cadastrados:</span>
                            <div id="containerListaContatos" class="space-y-2 mt-2">
                                <p class="text-[11px] text-slate-400 italic">Carregando contatos...</p>
                            </div>
                        </div>
                    </div>

                    <div class="space-y-6 md:col-span-2 md:pl-2">
                        <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                            <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wide">Limites de Temperatura e Controle Anti-Spam</h4>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 mb-1">Temp Mínima (°C)</label>
                                    <input type="number" step="0.1" id="inputTempMinima" value="2.0" class="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 mb-1">Temp Máxima (°C)</label>
                                    <input type="number" step="0.1" id="inputTempMaxima" value="8.0" class="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-slate-600 mb-1">Intervalo Anti-Spam (Min)</label>
                                    <input type="number" id="inputCooldownMinutos" value="60" class="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500">
                                </div>
                            </div>
                            <div class="flex justify-end pt-1">
                                <button id="btnSalvarLimites" class="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs transition cursor-pointer shadow-sm">
                                    <i class="fa-solid fa-floppy-disk mr-1"></i> Salvar Regras e Cooldown
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div class="p-6 border-b border-slate-200 flex justify-between items-center">
                    <div>
                        <h3 class="text-lg font-bold text-slate-800 flex items-center">
                            <i class="fa-solid fa-bell text-blue-600 mr-2"></i> Log de Eventos e Disparos
                        </h3>
                        <p class="text-xs text-slate-500 mt-0.5">Gerenciamento em tempo real com automação baseada no cooldown.</p>
                    </div>
                    <button id="btnAtualizarAlarmes" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer">
                        <i class="fa-solid fa-rotate-right mr-1"></i> Atualizar
                    </button>
                </div>

                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-100/70 text-slate-600 uppercase font-semibold border-b border-slate-200">
                                <th class="p-3.5 pl-6">Status / Severidade</th>
                                <th class="p-3.5">Equipamento / MAC</th>
                                <th class="p-3.5">Unidade / Setor</th>
                                <th class="p-3.5">Descrição do Evento</th>
                                <th class="p-3.5">Cooldown / Envio</th>
                                <th class="p-3.5 pr-6 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="tabelaAlarmesCorpo" class="divide-y divide-slate-200 text-slate-700">
                            <tr><td colspan="6" class="p-6 text-center text-slate-400 italic">Carregando dados...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    let configAtual = {
        ativo: true,
        contatos: [],
        tempMin: 2.0,
        tempMax: 8.0,
        cooldownMinutos: 60,
        silenciados: {},
        ultimosDisparos: {}
    };

    // Função tratada para evitar erro de CORS do Resend direto no Browser
    async function dispararEmailDireto(destinatarioEmail, assunto, corpoMensagem) {
        if (!destinatarioEmail || destinatarioEmail === 'Não informado') return;

        try {
            // Utilizando proxy CORS gratuito público temporário para testes locais ou rota app
            const resposta = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent('https://api.resend.com/emails'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer re_VZxHA2L6_HKEMsWQR1aZZdiApFoaNV3yA'
                },
                body: JSON.stringify({
                    from: 'Painel Dasa <onboarding@resend.dev>',
                    to: [destinatarioEmail],
                    subject: assunto,
                    html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                        <h2 style="color: #dc2626;">🚨 Alerta Crítico - Sistema Dasa</h2>
                        <p>${corpoMensagem}</p>
                    </div>`
                })
            });

            if (resposta.ok) {
                console.log(`E-mail enviado com sucesso para: ${destinatarioEmail}`);
            } else {
                console.error(`Erro retornado pela API ao enviar e-mail.`);
            }
        } catch (error) {
            console.error("Falha de rede ao tentar disparar e-mail:", error);
        }
    }

    async function processarDisparos(descricaoEvento, macEquipamento) {
        if (!configAtual.contatos || configAtual.contatos.length === 0) return;

        const assunto = `🚨 Alerta Crítico - Dasa (${macEquipamento})`;
        const mensagemTexto = `O equipamento/MAC <b>${macEquipamento}</b> registrou uma ocorrência crítica:<br><br><b>${descricaoEvento}</b><br><br>Horário: ${new Date().toLocaleString()}`;

        for (const contato of configAtual.contatos) {
            if (contato.email && contato.email !== 'Não informado') {
                await dispararEmailDireto(contato.email, assunto, mensagemTexto);
            }
        }
    }

    async function carregarConfiguracoesDoBanco() {
        try {
            const docRef = doc(db, "alarmes_config", CONFIG_DOC_ID);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                configAtual = docSnap.data();
                
                const toggleGeral = document.getElementById('toggleAlarmeGeral');
                if (toggleGeral) toggleGeral.checked = configAtual.ativo ?? true;
                atualizarTextoMaster(configAtual.ativo ?? true);

                document.getElementById('inputTempMinima').value = configAtual.tempMin ?? 2.0;
                document.getElementById('inputTempMaxima').value = configAtual.tempMax ?? 8.0;
                document.getElementById('inputCooldownMinutos').value = configAtual.cooldownMinutos ?? 60;

                if (!configAtual.contatos) configAtual.contatos = [];
                if (!configAtual.silenciados) configAtual.silenciados = {};
                if (!configAtual.ultimosDisparos) configAtual.ultimosDisparos = {};
            }
            renderizarListaContatos();
            await carregarAlarmesDoFirebase();
            iniciarIntervaloAutomatico();
        } catch (error) {
            console.error("Erro ao carregar configurações:", error);
        }
    }

    async function salvarConfiguracoesNoBanco() {
        try {
            await setDoc(doc(db, "alarmes_config", CONFIG_DOC_ID), configAtual, { merge: true });
        } catch (error) {
            console.error("Erro ao salvar no banco:", error);
        }
    }

    function atualizarTextoMaster(ativo) {
        const txt = document.getElementById('statusAlarmeGeralTexto');
        if (txt) {
            txt.textContent = ativo ? 'Ativo' : 'Desativado';
            txt.className = ativo ? 'text-xs font-bold text-emerald-600' : 'text-xs font-bold text-slate-400';
        }
    }

    document.getElementById('toggleAlarmeGeral')?.addEventListener('change', async (e) => {
        configAtual.ativo = e.target.checked;
        atualizarTextoMaster(configAtual.ativo);
        await salvarConfiguracoesNoBanco();
    });

    function renderizarListaContatos() {
        const containerLista = document.getElementById('containerListaContatos');
        if (!containerLista) return;

        if (!configAtual.contatos || configAtual.contatos.length === 0) {
            containerLista.innerHTML = `<p class="text-[11px] text-slate-400 italic">Nenhum contato adicionado.</p>`;
            return;
        }

        containerLista.innerHTML = configAtual.contatos.map((c, index) => `
            <div class="flex items-center justify-between bg-white p-2 rounded border border-slate-200 text-xs shadow-xs">
                <div class="truncate mr-2">
                    <p class="font-bold text-slate-700 truncate">${c.email}</p>
                    <p class="text-[10px] text-slate-500">WA: ${c.whatsapp}</p>
                </div>
                <button data-index="${index}" class="btn-remover-contato text-red-500 hover:text-red-700 p-1 cursor-pointer" title="Remover">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join('');

        document.querySelectorAll('.btn-remover-contato').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const idx = e.currentTarget.getAttribute('data-index');
                configAtual.contatos.splice(idx, 1);
                await salvarConfiguracoesNoBanco();
                renderizarListaContatos();
            });
        });
    }

    document.getElementById('btnAdicionarContato')?.addEventListener('click', async () => {
        const emailInput = document.getElementById('inputEmailDestino');
        const whatsappInput = document.getElementById('inputWhatsappDestino');
        
        const email = emailInput.value.trim();
        const whatsapp = whatsappInput.value.trim();

        if (!email && !whatsapp) {
            alert('Preencha pelo menos o e-mail ou o WhatsApp.');
            return;
        }

        if (configAtual.contatos.length >= 5) {
            alert('O limite máximo é de 5 contatos.');
            return;
        }

        configAtual.contatos.push({ email: email || 'Não informado', whatsapp: whatsapp || 'Não informado' });
        await salvarConfiguracoesNoBanco();

        emailInput.value = '';
        whatsappInput.value = '';
        renderizarListaContatos();
    });

    document.getElementById('btnSalvarLimites')?.addEventListener('click', async () => {
        configAtual.tempMin = parseFloat(document.getElementById('inputTempMinima').value);
        configAtual.tempMax = parseFloat(document.getElementById('inputTempMaxima').value);
        configAtual.cooldownMinutos = parseInt(document.getElementById('inputCooldownMinutos').value) || 60;
        await salvarConfiguracoesNoBanco();
        alert('Regras de temperatura e intervalo salvos com sucesso!');
        carregarAlarmesDoFirebase();
    });

    async function carregarAlarmesDoFirebase() {
        const tbody = document.getElementById('tabelaAlarmesCorpo');
        if (!tbody) return;

        try {
            const querySnapshot = await getDocs(collection(dbLeituras, "leituras"));
            let registros = [];
            querySnapshot.forEach((doc) => {
                registros.push({ id: doc.id, ...doc.data() });
            });

            tbody.innerHTML = '';
            let contadorAlarmes = 0;

            const tempMin = configAtual.tempMin ?? 2.0;
            const tempMax = configAtual.tempMax ?? 8.0;
            const cooldownMs = (configAtual.cooldownMinutos ?? 60) * 60 * 1000;
            const agora = Date.now();

            let houveDisparoParaSalvar = false;

            registros.forEach(eq => {
                const mac = eq.mac || eq.codigo || eq.id || 'MAC Indefinido';
                const unidade = eq.unidade || eq.nomeUnidade || 'Unidade Geral';
                const setor = eq.setor || eq.local || 'Setor Geral';
                const temperatura = parseFloat(eq.temperatura ?? eq.temp ?? 0);

                const foraDoLimite = temperatura > tempMax || temperatura < tempMin;

                if (configAtual.ativo && foraDoLimite) {
                    const estaSilenciado = configAtual.silenciados[mac] === true;
                    contadorAlarmes++;

                    let desc = temperatura > tempMax 
                        ? `Temperatura acima do máximo (${temperatura}°C > ${tempMax}°C)` 
                        : `Temperatura abaixo do mínimo (${temperatura}°C < ${tempMin}°C)`;

                    const ultimoEnvio = configAtual.ultimosDisparos[mac] || 0;
                    const podeDisparar = !estaSilenciado && (agora - ultimoEnvio > cooldownMs);

                    if (podeDisparar && configAtual.contatos.length > 0) {
                        configAtual.ultimosDisparos[mac] = agora;
                        houveDisparoParaSalvar = true;
                        processarDisparos(desc, mac);
                    }

                    const tempoRestanteMin = Math.max(0, Math.ceil((cooldownMs - (agora - ultimoEnvio)) / 60000));
                    const statusCooldownTexto = estaSilenciado ? 'Silenciado' : (tempoRestanteMin > 0 ? `Cooldown (${tempoRestanteMin}m)` : 'Pronto');

                    const statusHtml = estaSilenciado 
                        ? `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">Silenciado</span>`
                        : `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Crítico</span>`;

                    const btnHtml = estaSilenciado
                        ? `<button data-mac="${mac}" class="btn-silenciar px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-md font-semibold transition cursor-pointer ml-auto">Ativar</button>`
                        : `<button data-mac="${mac}" class="btn-silenciar px-2.5 py-1 bg-blue-50 text-blue-600 rounded-md font-semibold transition cursor-pointer ml-auto">Silenciar</button>`;

                    tbody.innerHTML += `
                        <tr class="hover:bg-slate-50 transition ${estaSilenciado ? 'opacity-60 bg-slate-50/40' : ''}">
                            <td class="p-3.5 pl-6">${statusHtml}</td>
                            <td class="p-3.5 font-medium text-slate-900">${mac}</td>
                            <td class="p-3.5 text-slate-600">${unidade} / ${setor}</td>
                            <td class="p-3.5 text-slate-600">${desc}</td>
                            <td class="p-3.5 text-slate-500 text-[11px]">${statusCooldownTexto}</td>
                            <td class="p-3.5 pr-6 text-right">${btnHtml}</td>
                        </tr>
                    `;
                }
            });

            if (houveDisparoParaSalvar) {
                await salvarConfiguracoesNoBanco();
            }

            if (contadorAlarmes === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-slate-400 italic">Nenhum alarme crítico detectado. Sensores normais.</td></tr>`;
            }

            document.querySelectorAll('.btn-silenciar').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const macAlvo = e.currentTarget.getAttribute('data-mac');
                    configAtual.silenciados[macAlvo] = !configAtual.silenciados[macAlvo];
                    await salvarConfiguracoesNoBanco();
                    carregarAlarmesDoFirebase();
                });
            });

        } catch (error) {
            console.error("Erro ao buscar dados:", error);
            tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center text-red-500 italic">Erro ao carregar dados das tags.</td></tr>`;
        }
    }

    function iniciarIntervaloAutomatico() {
        if (intervaloMonitoramento) clearInterval(intervaloMonitoramento);
        intervaloMonitoramento = setInterval(() => {
            carregarAlarmesDoFirebase();
        }, 30000);
    }

    document.getElementById('btnAtualizarAlarmes')?.addEventListener('click', () => {
        carregarConfiguracoesDoBanco();
    });

    await carregarConfiguracoesDoBanco();
}