// js/services/pdfGenerator.js - Laudo de Auditoria Master v2026.ULTIMATE.FAST.PRINT
import { DataService } from '../api.js';
import { ToastComponent } from '../components/toastComponent.js';

export const PDFGenerator = {
    async gerarRelatorio(mac, dados, configAlarme, modo = 'imprimir') {
        if (!dados || dados.length === 0) {
            ToastComponent.show("Sem dados para gerar relatório", "warning");
            return;
        }

        ToastComponent.show(modo === 'salvar' ? "Baixando relatório..." : "Gerando impressão ultrarrápida...", "info");

        // BUSCA METADADOS DO EQUIPAMENTO
        const eq = await DataService.buscarEquipamento(mac);
        const unidade = eq?.unidade_id ? await DataService.buscarUnidade(eq.unidade_id) : {};
        const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
        const nomeResponsavel = uLogado.nome || 'Não identificado';

        // SANITIZAÇÃO DO NOME DO ARQUIVO (Remove acentos, ° e símbolos que causam 'Download não seguro' no Chrome)
        const sanitize = (str) => (str || 'relatorio').normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_.-]/g, "_").replace(/_+/g, "_");
        const dataSim = new Date().toLocaleDateString('pt-BR').replace(/\//g, '.');
        const nomeArquivoFinal = `${sanitize(eq?.tipo || 'Ativo')}_${sanitize(eq?.nome || 'Tag')}_${sanitize(eq?.numero_serie || 'SN')}_${dataSim}.pdf`;

        const minVal = Math.min(...dados.map(d => Number(d.temp || 0))).toFixed(1);
        const maxVal = Math.max(...dados.map(d => Number(d.temp || 0))).toFixed(1);
        const mediaVal = (dados.reduce((a, b) => a + Number(b.temp || 0), 0) / dados.length).toFixed(1);
        const minSegura = eq?.range_especifico ? Number(eq.range_especifico.temp_min) : (configAlarme ? configAlarme.temp_min : 2.0);
        const maxSegura = eq?.range_especifico ? Number(eq.range_especifico.temp_max) : (configAlarme ? configAlarme.temp_max : 8.0);

        const dataInicio = new Date(Number(dados[dados.length - 1].ts)).toLocaleString('pt-BR');
        const dataFim = new Date(Number(dados[0].ts)).toLocaleString('pt-BR');

        // MONTA AS LINHAS DA TABELA EM MEMÓRIA (ROTA/MOTORISTA REMOVIDOS COMPLETAMENTE DO PDF)
        const isFixo = eq?.modelo === 'Tag Fixa' || eq?.modelo === 'TAG FIXA' || eq?.modelo === 'T SONDA' || eq?.modelo === 'TH SONDA' || eq?.modelo === 'Padrão Sonda';
        const temUmidade = eq?.modelo !== 'T SONDA' && eq?.modelo !== 'Padrão Sonda';

        const cabecalhoTabelaPdfHtml = !temUmidade ? `
            <tr>
                <th style="width: 25%;">DATA / HORA</th>
                <th style="width: 15%;">TEMPERATURA</th>
                <th style="width: 15%;">STATUS</th>
                <th style="width: 25%;">JUSTIFICATIVA</th>
                <th style="width: 20%; text-align: right;">RESPONSÁVEL / DATA</th>
            </tr>
        ` : `
            <tr>
                <th style="width: 22%;">DATA / HORA</th>
                <th style="width: 14%;">TEMPERATURA</th>
                <th style="width: 14%;">UMIDADE</th>
                <th style="width: 12%;">STATUS</th>
                <th style="width: 20%;">JUSTIFICATIVA</th>
                <th style="width: 18%; text-align: right;">RESPONSÁVEL / DATA</th>
            </tr>
        `;

        const linhasTabelaHtml = dados.map((d, index) => {
            const isAlert = d.temp < minSegura || d.temp > maxSegura;
            let rawJust = d.justificativa || '';
            if (rawJust.length > 80) rawJust = rawJust.slice(0, 77) + '...';
            const justificativaTexto = rawJust || (isAlert ? 'Sem justificativa' : '--');

            const dtConfPdf = d.conferido_ts ? new Date(Number(d.conferido_ts)).toLocaleString('pt-BR') : '';
            const respUserTexto = d.conferido_por
                ? `${d.conferido_por}${dtConfPdf ? '<br><span style="font-size: 8px; color: #64748b;">' + dtConfPdf + '</span>' : ''}`
                : (d.justificativa_usuario || (isAlert ? '--' : '—'));

            if (!temUmidade) {
                return `
                    <tr style="border-bottom: 1px solid #e2e8f0; ${index % 2 === 0 ? '' : 'background-color: #f8fafc;'} page-break-inside: avoid;">
                        <td style="padding: 6px 8px; width: 25%; font-size: 10px;">${new Date(Number(d.ts)).toLocaleString('pt-BR')}</td>
                        <td style="padding: 6px 8px; width: 15%; font-size: 10px; font-weight: bold;">${Number(d.temp).toFixed(1)}°C</td>
                        <td style="padding: 6px 8px; width: 15%; font-size: 10px; font-weight: bold; color: ${isAlert ? '#dc2626' : '#059669'};">${isAlert ? 'DESVIO' : 'CONFORME'}</td>
                        <td style="padding: 6px 8px; width: 25%; font-size: 10px; font-weight: bold; color: #0f172a; word-break: break-word;">${justificativaTexto}</td>
                        <td style="padding: 6px 8px; width: 20%; font-size: 9px; font-weight: bold; color: #334155; text-align: right; text-transform: uppercase;">${respUserTexto}</td>
                    </tr>
                `;
            } else {
                return `
                    <tr style="border-bottom: 1px solid #e2e8f0; ${index % 2 === 0 ? '' : 'background-color: #f8fafc;'} page-break-inside: avoid;">
                        <td style="padding: 6px 8px; width: 22%; font-size: 10px;">${new Date(Number(d.ts)).toLocaleString('pt-BR')}</td>
                        <td style="padding: 6px 8px; width: 14%; font-size: 10px; font-weight: bold;">${Number(d.temp).toFixed(1)}°C</td>
                        <td style="padding: 6px 8px; width: 14%; font-size: 10px; font-weight: bold; color: #2563eb;">${Number(d.hum || 0).toFixed(1)}% HR</td>
                        <td style="padding: 6px 8px; width: 12%; font-size: 10px; font-weight: bold; color: ${isAlert ? '#dc2626' : '#059669'};">${isAlert ? 'DESVIO' : 'CONFORME'}</td>
                        <td style="padding: 6px 8px; width: 20%; font-size: 10px; font-weight: bold; color: #0f172a; word-break: break-word;">${justificativaTexto}</td>
                        <td style="padding: 6px 8px; width: 18%; font-size: 9px; font-weight: bold; color: #334155; text-align: right; text-transform: uppercase;">${respUserTexto}</td>
                    </tr>
                `;
            }
        }).join('');

        const logoAbsoluta = `${window.location.origin}/LOGO%20TOP%20BAR.png`;

        const relatorioHtmlCompleto = `
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>${nomeArquivoFinal}</title>
                <style>
                    @page { size: A4; margin: 12mm; }
                    body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: white; -webkit-print-color-adjust: exact; }
                    .header { padding-bottom: 15px; border-bottom: 2px solid #0f172a; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
                    .header img { height: 48px; object-fit: contain; }
                    .header-title { text-align: right; }
                    .header-title h1 { margin: 0; font-size: 16px; font-weight: 800; text-transform: uppercase; }
                    .header-title p { margin: 3px 0 0 0; font-size: 10px; color: #475569; }

                    h2 { font-size: 11px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin: 15px 0 8px 0; font-weight: 800; text-transform: uppercase; color: #0f172a; }
                    table.info-table { width: 100%; font-size: 10px; border-collapse: collapse; margin-bottom: 12px; }
                    table.info-table td { padding: 3px 0; }

                    .tolerancia-box { background: #f8fafc; padding: 10px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 15px; }
                    .tolerancia-grid { display: flex; text-align: center; margin-top: 5px; }
                    .tolerancia-item { flex: 1; }
                    .tolerancia-item p { margin: 0; }

                    table.data-table { width: 100%; border-collapse: collapse; font-size: 10px; margin-top: 5px; }
                    table.data-table thead tr { background-color: #e2e8f0; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; }
                    table.data-table th { padding: 8px; text-align: left; font-size: 9px; font-weight: 800; text-transform: uppercase; }

                    .signature-box { margin-top: 50px; display: flex; justify-content: space-around; page-break-inside: avoid; }
                    .signature-line { text-align: center; width: 250px; border-top: 1px solid #0f172a; padding-top: 10px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <img src="${logoAbsoluta}" alt="4MALL">
                    <div class="header-title">
                        <h1>Relatório de Monitoramento Térmico</h1>
                        <p><b>Período Inicial:</b> ${dataInicio}</p>
                        <p><b>Período Final:</b> ${dataFim}</p>
                    </div>
                </div>

                <h2>1- Dados do Solicitante</h2>
                <table class="info-table">
                    <tr><td style="width: 110px; font-weight: bold;">Nome/Unidade:</td><td>${unidade.nome_unidade || 'Geral'}</td></tr>
                    <tr><td style="font-weight: bold;">CNPJ:</td><td>${unidade.cnpj || '--'}</td></tr>
                    <tr><td style="font-weight: bold;">Localização:</td><td>${unidade.endereco || 'Endereço não cadastrado'}</td></tr>
                </table>

                <h2>2- Instrumento / Equipamento</h2>
                <table class="info-table">
                    <tr><td style="font-weight: bold; width: 110px;">Tipo:</td><td style="width: 200px;">${eq.tipo || 'N/I'}</td><td style="font-weight: bold; width: 80px;">Modelo:</td><td>${eq.modelo || '--'}</td></tr>
                    <tr><td style="font-weight: bold;">Identificação:</td><td>${eq.nome || mac}</td><td style="font-weight: bold;">Nº de Série:</td><td>${eq.numero_serie || '--'}</td></tr>
                    <tr><td style="font-weight: bold;">Local Instalação:</td><td style="color: #0f172a; font-weight: bold;">${eq.local_instalacao || '--'}</td><td style="font-weight: bold;">Certificado:</td><td>${eq.numero_certificado || '--'}</td></tr>
                    <tr><td style="font-weight: bold;">Validade Calibração:</td><td>${eq.data_venc_cal ? new Date(eq.data_venc_cal).toLocaleDateString('pt-BR') : '--'}</td><td></td><td></td></tr>
                </table>

                <h2>3- Padrões Utilizados</h2>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
                    ${[1,2,3].map(i => eq[`padrao_${i}_tipo`] ? `
                        <div style="font-size: 9px; border: 1px solid #e2e8f0; padding: 6px; border-radius: 4px; background: #f8fafc;">
                            <p style="margin: 0 0 3px 0; font-weight: bold; border-bottom: 1px solid #e2e8f0; text-transform: uppercase;">${eq[`padrao_${i}_tipo`]}</p>
                            <p style="margin: 1px 0;"><b>Certificado:</b> ${eq[`padrao_${i}_cert`] || '--'}</p>
                            <p style="margin: 1px 0;"><b>Validade:</b> ${eq[`padrao_${i}_venc`] ? new Date(eq[`padrao_${i}_venc`]).toLocaleDateString('pt-BR') : '--'}</p>
                        </div>` : '').join('')}
                </div>

                <div class="tolerancia-box">
                    <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; margin: 0 0 6px 0;">Tolerância de Temperatura (${minSegura.toFixed(1)}°C a ${maxSegura.toFixed(1)}°C)</p>
                    <div class="tolerancia-grid">
                        <div class="tolerancia-item"><p style="font-size:8px; color:#64748b; font-weight: bold;">MÍNIMA</p><p style="font-size:14px; font-weight:800;">${minVal}°C</p></div>
                        <div class="tolerancia-item"><p style="font-size:8px; color:#64748b; font-weight: bold;">MÁXIMA</p><p style="font-size:14px; font-weight:800; color:#dc2626;">${maxVal}°C</p></div>
                        <div class="tolerancia-item"><p style="font-size:8px; color:#64748b; font-weight: bold;">MÉDIA</p><p style="font-size:14px; font-weight:800;">${mediaVal}°C</p></div>
                    </div>
                </div>

                <h2>4- Registros de Telemetria</h2>
                <table class="data-table">
                    <thead>
                        ${cabecalhoTabelaPdfHtml}
                    </thead>
                    <tbody>
                        ${linhasTabelaHtml}
                    </tbody>
                </table>

                <div class="signature-box">
                    <div style="text-align: center; width: 250px; min-height: 80px; flex-direction: column; justify-content: flex-end; align-items: center;">
                        ${uLogado.assinatura_url ? `<img src="${uLogado.assinatura_url}" style="max-height: 50px; margin: 0 auto -8px auto; display: block; object-fit: contain; position: relative; z-index: 10;">` : '<div style="height: 45px;"></div>'}
                        <div style="width: 100%; border-top: 1px solid #0f172a; padding-top: 8px;">
                            <p style="margin:0; font-size: 10px; font-weight: bold; text-transform: uppercase;">Assinatura do Responsável</p>
                            <p style="margin:3px 0 0 0; font-size: 11px; font-weight: bold;">${nomeResponsavel}</p>
                            <p style="margin:1px 0 0 0; font-size: 8px; color: #64748b; text-transform: uppercase;">Responsável Técnico / Operacional</p>
                        </div>
                    </div>
                    <div style="text-align: center; width: 250px; min-height: 80px; flex-direction: column; justify-content: flex-end; align-items: center;">
                        <div style="height: 45px;"></div>
                        <div style="width: 100%; border-top: 1px solid #0f172a; padding-top: 8px;">
                            <p style="margin:0; font-size: 10px; font-weight: bold; text-transform: uppercase;">Carimbo da Unidade</p>
                        </div>
                    </div>
                </div>
                <script>
                    window.addEventListener('load', () => {
                        setTimeout(() => { window.print(); }, 300);
                    });
                </script>
            </body>
            </html>
        `;

        if (modo === 'imprimir') {
            // MODO IMPRESSÃO NATIVA ISOLADA (PROCESS THREAD INDEPENDENTE COM NOOPENER)
            const blob = new Blob([relatorioHtmlCompleto], { type: 'text/html;charset=utf-8;' });
            const blobUrl = URL.createObjectURL(blob);

            // 'noopener,noreferrer' FORÇA O CHROME A CRIAR UM PROCESSO ISOLADO NA MÁQUINA
            window.open(blobUrl, '_blank', 'noopener,noreferrer');
            ToastComponent.show("Impressão pronta em nova aba!", "success");
        } else {
            // MODO GERAR PDF (SALVAR ARQUIVO COM NOME SANITIZADO)
            const tempContainer = document.createElement('div');
            tempContainer.style.position = 'fixed';
            tempContainer.style.top = '0';
            tempContainer.style.left = '-9999px';
            tempContainer.style.width = '800px';
            tempContainer.style.background = 'white';
            tempContainer.innerHTML = relatorioHtmlCompleto;
            document.body.appendChild(tempContainer);

            try {
                const canvas = await html2canvas(tempContainer, { scale: 1.2, backgroundColor: '#ffffff' });
                const { jsPDF } = window.jspdf;
                const pdf = new jsPDF('p', 'mm', 'a4');
                const cW = 190;
                const sliceH = (297 * canvas.width) / cW;

                let y = 0;
                while (y < canvas.height) {
                    const currentSliceH = Math.min(canvas.height - y, sliceH);
                    const tCanvas = document.createElement('canvas');
                    tCanvas.width = canvas.width;
                    tCanvas.height = currentSliceH;
                    tCanvas.getContext('2d').drawImage(canvas, 0, y, canvas.width, currentSliceH, 0, 0, canvas.width, currentSliceH);

                    if (y > 0) pdf.addPage();
                    pdf.addImage(tCanvas.toDataURL('image/png'), 'PNG', 10, 10, cW, (currentSliceH * cW) / canvas.width);
                    y += currentSliceH;
                }

                pdf.setProperties({ title: nomeArquivoFinal });
                pdf.save(nomeArquivoFinal);
                ToastComponent.show("Relatório PDF baixado!", "success");
            } catch (err) {
                console.error(err);
                ToastComponent.show("Erro ao gerar PDF", "error");
            } finally {
                if (tempContainer.parentNode) document.body.removeChild(tempContainer);
            }
        }
    },

    async gerarPdfGrafico(elementId, nomeArquivo) {
        ToastComponent.show("Processando análise...", "info");
        const element = document.getElementById(elementId);
        if (!element) return;

        try {
            const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, backgroundColor: '#f8fafc', ignoreElements: (n) => n.classList?.contains('btn-periodo') || n.id?.includes('btnExportar') || n.id?.includes('btnGerar') });
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('p', 'mm', 'a4');
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 5, 5, 200, (canvas.height * 200) / canvas.width);

            const sanitize = (str) => (str || 'analise').normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_.-]/g, "_").replace(/_+/g, "_");
            pdf.save(`${sanitize(nomeArquivo)}.pdf`);
            ToastComponent.show("Pronto!", "success");
        } catch (err) {
            console.error(err);
            ToastComponent.show("Erro no gráfico", "error");
        }
    },

    // =========================================================================
    // NOVO FORMULÁRIO OFICIAL CLIENTE DASA (SQDASA / REQ00326)
    // =========================================================================
    async gerarRelatorioREQ00326(mac, dados, configAlarme, mesAnoStr, horaiosTurnos = { h1: 7, h2: 15, h3: 23, str1: '07:00', str2: '15:00', str3: '23:00' }, existingWindow = null) {
        try {
            if (!dados) dados = [];
            if (dados.length === 0) {
                ToastComponent.show(`Gerando formulário para ${mesAnoStr} (Nenhum histórico no período)`, "info");
            } else {
                ToastComponent.show("Gerando laudo oficial TRACKER CT...", "info");
            }

        const eq = await DataService.buscarEquipamento(mac);
        const unidade = eq?.unidade_id ? await DataService.buscarUnidade(eq.unidade_id) : {};
        const uLogado = JSON.parse(localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado') || '{}');
        const nomeResponsavel = uLogado.nome || 'Não identificado';
        const logoAbsoluta = `${window.location.origin}/LOGO%20TOP%20BAR.png`;

        const minSegura = eq?.range_especifico ? Number(eq.range_especifico.temp_min) : (configAlarme ? configAlarme.temp_min : 15.0);
        const maxSegura = eq?.range_especifico ? Number(eq.range_especifico.temp_max) : (configAlarme ? configAlarme.temp_max : 25.0);
        const temUmidade = eq?.modelo !== 'T SONDA' && eq?.modelo !== 'Padrão Sonda';

        // Horários dos turnos configurados no Modal (Padrão 07h, 15h, 23h)
        const tH1 = horaiosTurnos?.h1 ?? 7;
        const tH2 = horaiosTurnos?.h2 ?? 15;
        const tH3 = horaiosTurnos?.h3 ?? 23;

        const str1 = horaiosTurnos?.str1 || '07:00';
        const str2 = horaiosTurnos?.str2 || '15:00';
        const str3 = horaiosTurnos?.str3 || '23:00';

        // Data da calibração formatada
        const dataCalibracaoStr = eq?.data_venc_cal ? new Date(eq.data_venc_cal).toLocaleDateString('pt-BR') : '--';

        // BUSCA O HISTÓRICO MENSAL COMPLETO DE 30/31 DIAS NO SUPABASE
        const [mesSelect, anoSelect] = mesAnoStr.split('/').map(Number);
        const anoNum = anoSelect || new Date().getFullYear();
        const mesNum = mesSelect || (new Date().getMonth() + 1);

        const dtInicioMes = new Date(anoNum, mesNum - 1, 1, 0, 0, 0).getTime();
        const dtFimMes = new Date(anoNum, mesNum, 0, 23, 59, 59).getTime();

        const dadosMesCompleto = await DataService.buscarHistoricoPeriodo(mac, dtInicioMes, dtFimMes);
        const dadosUso = (dadosMesCompleto && dadosMesCompleto.length > 0) ? dadosMesCompleto : dados;
        const assinaturaMensal = await DataService.buscarAssinaturaMensal(mac, mesAnoStr);

        // Mapeia leituras por dia do mês (1 a 31) com suporte robusto a fuso horário (local e UTC)
        const leiturasPorDia = {};
        for (let day = 1; day <= 31; day++) {
            leiturasPorDia[day] = [];
        }

        dadosUso.forEach(d => {
            const dt = new Date(Number(d.ts));
            const diaLocal = dt.getDate();
            const diaUtc = dt.getUTCDate();

            if (leiturasPorDia[diaLocal]) {
                leiturasPorDia[diaLocal].push(d);
            } else if (leiturasPorDia[diaUtc]) {
                leiturasPorDia[diaUtc].push(d);
            }
        });

        // ALGORITMO MASTER ISOLADO: Cada turno avalia a janela de horário e possui fallback inteligente
        const obterSnapshotTurno = (leiturasDia, horaAlvo, minHora, maxHora) => {
            if (!leiturasDia || leiturasDia.length === 0) return null;

            // Tenta filtrar na janela estrita do turno
            const sorted = [...leiturasDia].sort((a, b) => Number(a.ts) - Number(b.ts));
            const baseTs = Number(sorted[0].ts);
            const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(baseTs));
            const [y, m, d] = fmt.split('-').map(Number);
            const baseDay = new Date(y, m - 1, d);
            const minTs = baseDay.getTime() + minHora * 3600000;
            let maxTs;
            if (minHora <= maxHora) {
                maxTs = baseDay.getTime() + (maxHora + 1) * 3600000 - 1;
            } else {
                maxTs = baseDay.getTime() + (24 + maxHora + 1) * 3600000 - 1;
            }
            let leiturasDoTurno = sorted.filter(d => {
                const ts = Number(d.ts);
                return ts >= minTs && ts <= maxTs;
            });

            // FALLBACK ROBUSTO: Se nenhuma leitura caiu na janela estrita, retorna null (sem leitura no turno)
            if (leiturasDoTurno.length === 0) {
                return null;
            }

            let melhorPonto = leiturasDoTurno[0];
            let menorDiff = Infinity;

            leiturasDoTurno.forEach(p => {
                const dt = new Date(Number(p.ts));
                const targetTs = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), horaAlvo, 0, 0).getTime();
                const diff = Math.abs(Number(p.ts) - targetTs);
                if (diff < menorDiff) {
                    menorDiff = diff;
                    melhorPonto = p;
                }
            });

            const temps = leiturasDoTurno.map(p => Number(p.temp || 0));
            const hums = leiturasDoTurno.map(p => Number(p.hum || 0));

            return {
                ponto: melhorPonto,
                min: Math.min(...temps).toFixed(1),
                max: Math.max(...temps).toFixed(1),
                avgHum: temUmidade ? (hums.reduce((a,b)=>a+b,0)/hums.length).toFixed(0) + '%' : '--'
            };
        };

        const obterSnapshotPosAcao = (leiturasDia, minSegura, maxSegura, snapT1, snapT2, snapT3) => {
            if (!leiturasDia || leiturasDia.length === 0) return null;

            // Procura qualquer leitura no dia que possua conferência ou justificativa válida E um responsável nomeado
            const turnosHoras = [snapT1, snapT2, snapT3].map(s => s?.ponto ? new Date(Number(s.ponto.ts)).getHours() : null).filter(h => h != null);
            const dentroJanela = (ts) => turnosHoras.length === 0 ? true : turnosHoras.some(th => Math.abs(new Date(Number(ts)).getHours() - th) <= 2);
            const leiturasNaJanela = leiturasDia.filter(d => dentroJanela(d.ts));
            if (!leiturasNaJanela.length) return null;

            // Validar minSegura/maxSegura
            let minRef = Number(minSegura);
            let maxRef = Number(maxSegura);
            if (isNaN(minRef) || minRef === 0) minRef = 15.0;
            if (isNaN(maxRef) || maxRef === 0) maxRef = 25.0;

            const temDesvio = leiturasNaJanela.some(d => { const t = Number(d.temp); return !isNaN(t) && (t < minRef || t > maxRef); });
            if (!temDesvio) return null;

            const candidatos = leiturasNaJanela.filter(d => {
                const t = Number(d.temp);
                const isDesvio = !isNaN(t) && (t < minRef || t > maxRef);
                if (!isDesvio) return false;
                const just = String(d.justificativa || '').trim();
                const temJust = just && just !== '--' && just !== 'Sem justificativa' && just !== '—';
                const conferido = Boolean(d.conferido) || d.conferido === true || d.conferido === 1;
                const resp = (d.justificativa_usuario || d.conferido_por || '').trim();
                return (conferido || temJust) && resp && resp !== '' && resp !== 'Operador';
            });
            // Priorizar candidatos com justificativa válida (AC-xx), senão primeiro com apontamento; mais recente
            const comJust = candidatos.filter(d => {
                const just = String(d.justificativa || '').trim();
                return /^AC-\d{2}/.test(just);
            });
            const pool = comJust.length ? comJust : candidatos;
            const pontoAcao = pool.length ? pool.reduce((a, b) => Number(a.ts) > Number(b.ts) ? a : b) : null;

            if (!pontoAcao) return null;

            const tsAcao = Number(pontoAcao.ts);
            const just = String(pontoAcao.justificativa || '').trim();
            const temJust = /^AC-\d{2}/.test(just);
            let respAcao = '';
            if (temJust) {
                respAcao = (pontoAcao.justificativa_usuario || '').trim();
            }
            if (!respAcao || respAcao === 'Operador') {
                const conf = (pontoAcao.conferido_por || '').trim();
                if (conf && conf !== 'Operador') respAcao = conf;
            }
            if (!respAcao || respAcao === 'Operador') respAcao = 'Operador';

            // Alvo: 1 hora depois da ação (60 minutos = 3600000 ms)
            const targetTsPos = tsAcao + (240 * 60 * 1000);
            const leiturasApos = leiturasDia.filter(d => Number(d.ts) > tsAcao && Number(d.ts) <= tsAcao + (240 * 60 * 1000)).sort((a, b) => Number(a.ts) - Number(b.ts));

            if (leiturasApos.length === 0) return null;

            const pontoPos = leiturasApos.find(p => { const t = Number(p.temp); return !isNaN(t) && t >= minSegura && t <= maxSegura; });
            if (!pontoPos) return null;

            const tempPos = Number(pontoPos.temp);

            // REGRA: Só preenche se a temperatura pós-ação estiver dentro da faixa segura (estabilizada)
            if (tempPos < minSegura || tempPos > maxSegura) {
                return null;
            }

            const dt = new Date(Number(pontoPos.ts));
            const horaStr = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const atualStr = tempPos.toFixed(1);

            const temps = leiturasDia.map(p => Number(p.temp || 0));
            const minDia = temps.length > 0 ? Math.min(...temps).toFixed(1) : atualStr;
            const maxDia = temps.length > 0 ? Math.max(...temps).toFixed(1) : atualStr;

            return {
                ponto: pontoPos,
                hora: horaStr,
                atual: atualStr,
                min: minDia,
                max: maxDia,
                resp: respAcao
            };
        };

        const renderPosAcao = (snap) => {
            if (!snap) return '<td>--</td><td>--</td><td>--</td><td>--</td><td>--</td>';
            return `
                <td>${snap.hora}</td>
                <td><b>${snap.atual}°</b></td>
                <td>${snap.min}°</td>
                <td>${snap.max}°</td>
                <td style="font-size: 6.5px; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${snap.resp}</td>
            `;
        };

        const obsLista = [];

        // Monta as 31 linhas da tabela DASA
        let linhasTabelaReq = '';
        for (let day = 1; day <= 31; day++) {
            const leiturasDoDia = leiturasPorDia[day] || [];

            // SNAPSHOTS DOS 3 TURNOS DINÂMICOS CONFIGURADOS NO MODAL:
            const snapT1 = obterSnapshotTurno(leiturasDoDia, tH1, tH1, (tH1 + 3) % 24);
            const snapT2 = obterSnapshotTurno(leiturasDoDia, tH2, tH2, (tH2 + 3) % 24);
            const snapT3 = obterSnapshotTurno(leiturasDoDia, tH3, tH3, (tH3 + 3) % 24);

            // REGRA MASTER: Coleta para a caixa de Observações SOMENTE as justificativas dos turnos EXIBIDOS na REQ
            [snapT1, snapT2, snapT3].forEach(snap => {
                if (snap?.ponto?.justificativa) {
                    const just = String(snap.ponto.justificativa).trim();
                    const codeMatch = just.match(/^AC-\d{2}/);
                    const isAC08 = /^AC-08/.test(just);
                    const display = isAC08
                      ? (just.length > 50 ? just.slice(0,50) + '…' : just)
                      : (codeMatch ? codeMatch[0] : (just.length > 50 ? just.slice(0,50) + '…' : just));
                    const respNome = snap.ponto.justificativa_usuario || snap.ponto.conferido_por || 'Operador';
                    obsLista.push(`Dia ${day}: ${display} (${respNome})`);
                }
            });

            const renderShift = (snap) => {
                if (!snap || !snap.ponto) {
                    const numCols = temUmidade ? 7 : 6;
                    return Array(numCols).fill('<td>--</td>').join('');
                }
                const p = snap.ponto;
                const dt = new Date(Number(p.ts));
                const horaStr = dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const atualStr = Number(p.temp).toFixed(1);

                // Exibe o NOME DO USUÁRIO responsável COMPLETO sem quebra
                const respStr = p.conferido_por || p.justificativa_usuario || '--';

                // STATUS / AUDITORIA: EXibe o código AC (ex: AC-01, AC-02) conforme a legenda
                const isTempDesvio = p.temp < minSegura || p.temp > maxSegura;
                const colorStyle = isTempDesvio ? 'color: #dc2626; font-weight: bold;' : 'color: #0f172a;';

                let justText = p.justificativa || '';
                let acCodeMatch = justText.match(/(AC-\d{2})/i);
                let displayStatus = acCodeMatch ? acCodeMatch[1].toUpperCase() : (justText ? 'AC-08' : 'DESVIO');

                const statusAuditoriaHtml = isTempDesvio
                    ? `<span style="color: #dc2626; font-weight: bold; white-space: normal; line-height: 1.15; display: inline-block;" title="${justText}">${displayStatus}</span>`
                    : `<span style="color: #059669; font-weight: bold;">CONFORME</span>`;

                const urTd = temUmidade ? `<td>${snap.avgHum}</td>` : '';

                return `
                    <td>${horaStr}</td>
                    <td style="${colorStyle}"><b>${atualStr}°</b></td>
                    <td>${snap.min}°</td>
                    <td>${snap.max}°</td>
                    ${urTd}
                    <td style="font-size: 6.5px; font-weight: bold; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${respStr}</td>
                    <td style="font-size: 7.5px; font-weight: bold; text-align: center;">${statusAuditoriaHtml}</td>
                `;
            };

            const snapPos = obterSnapshotPosAcao(leiturasDoDia, minSegura, maxSegura, snapT1, snapT2, snapT3);

            linhasTabelaReq += `
                <tr style="border-bottom: 1px solid #cbd5e1; text-align: center; font-size: 8px;">
                    <td style="font-weight: bold; background: #f8fafc; border-right: 1px solid #cbd5e1; padding: 2px 1px;">${day}</td>
                    ${renderShift(snapT1)}
                    ${renderShift(snapT2)}
                    ${renderShift(snapT3)}
                    ${renderPosAcao(snapPos)}
                </tr>
            `;
        }

        const obsTextoFinal = obsLista.length > 0
            ? obsLista.join(' | ')
            : 'Registros de telemetria digital automatizada monitorados em tempo real pela plataforma 4MALL.';

        const colSpanShift = temUmidade ? 7 : 6;
        const urThHeader = temUmidade ? `<th style="width: 1.5%; background: #dbeafe; color: #1e3a8a; border: 1px solid #000000;">%U.R</th>` : '';
        const respWidth = temUmidade ? '8.5%' : '10.5%';
        const statusWidth = temUmidade ? '15.5%' : '17.0%';

        const reqHtmlCompleto = `
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
                <meta charset="UTF-8">
                <title>RELATORIO MENSAL ${String(eq?.nome || 'Equipamento').replace(/[^a-zA-Z0-9 ]/g, '')} ${mesAnoStr.replace(/[^a-zA-Z0-9]/g, '_')}</title>
                <style>
                    @page { size: A4 landscape; margin: 1.5mm; }
                    body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; background: white; -webkit-print-color-adjust: exact; }

                    table.box-title { width: 100%; border: 2px solid #000000; border-collapse: collapse; font-size: 9px; margin-bottom: 0px; }
                    table.box-title td { border-right: 1px solid #000000; padding: 3px 6px; }

                    table.box-meta { width: 100%; border: 2px solid #000000; border-top: none; border-collapse: collapse; font-size: 8px; margin-bottom: 3px; background: #ffffff; }
                    table.box-meta td { border: 1px solid #000000; padding: 3px 5px; vertical-align: top; }

                    table.req-table { table-layout: fixed; width: 100%; border-collapse: collapse; border: 2px solid #000000; font-size: 7px; }
                    table.req-table th { border: 1px solid #000000; padding: 2px 1px; font-size: 6px; text-transform: uppercase; overflow: hidden; white-space: nowrap; }
                    table.req-table td { border: 1px solid #94a3b8; padding: 1.5px 1px; overflow: hidden; }

                    .obs-box { border: 2px solid #000000; border-top: none; padding: 4px 6px; font-size: 8px; background: #ffffff; color: #0f172a; }
                    .legend-box { border: 2px solid #000000; border-top: none; padding: 4px 6px; font-size: 7.5px; background: #ffffff; color: #0f172a; line-height: 1.2; }
                    .sig-box { border: 2px solid #000000; border-top: none; padding: 4px 8px; font-size: 8px; display: flex; justify-content: space-between; align-items: flex-end; }
                </style>
            </head>
            <body>
                <!-- QUADRO DE TÍTULO PRINCIPAL -->
                <table class="box-title">
                    <tr>
                        <td style="width: 110px; text-align: center; vertical-align: middle; background: #ffffff; padding: 6px;">
                            <img src="${logoAbsoluta}" style="max-height: 38px; object-fit: contain;">
                        </td>
                        <td style="text-align: center; vertical-align: middle; font-weight: 800; font-size: 11.5px; text-transform: uppercase; padding: 6px 10px; color: #000000; letter-spacing: 0.5px;">
                            REGISTRO MENSAL DE MONITORAMENTO CONTÍNUO DE TEMPERATURA E UMIDADE
                        </td>
                    </tr>
                </table>

                <!-- QUADRO DE METADADOS / DADOS TÉCNICOS E DO CLIENTE (ABAIXO DO PRINCIPAL) -->
                <table class="box-meta">
                    <tr>
                        <td style="width: 26%;"><b>Cliente / Unidade:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${unidade.nome_unidade || 'SALOMÃO ZOPPI IBIRAPUERA'}</span></td>
                        <td style="width: 16%;"><b>CNPJ:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${unidade.cnpj || '---'}</span></td>
                        <td style="width: 20%;"><b>Setor de Operação:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${eq.setor_nome || 'Geral'}</span></td>
                        <td style="width: 20%;"><b>Local de Instalação:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${eq.local_instalacao || 'Não informado'}</span></td>
                        <td style="width: 18%;"><b>Tipo de Ativo:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${eq.tipo || 'TERMÔMETRO'}</span></td>
                    </tr>
                    <tr>
                        <td><b>Etiqueta:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${eq.nome || 'AMBIENTE'}</span></td>
                        <td><b>Nº de Série:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${eq.numero_serie || mac}</span></td>
                        <td><b>Faixa (Range):</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${minSegura.toFixed(1)}°C a ${maxSegura.toFixed(1)}°C</span></td>
                        <td colspan="2"><b>Calibração:</b><br><span style="font-size: 9px; font-weight: bold; color: #000000;">${dataCalibracaoStr !== '--' ? dataCalibracaoStr : mesAnoStr}</span></td>
                    </tr>
                </table>

                <table class="req-table" style="margin-top: 4px;">
                <table class="req-table" style="margin-top: 4px;">
                    <thead>
                        <tr style="background: #1e3a8a; color: #ffffff;">
                            <th style="width: 2.0%; background: #1e3a8a; color: #ffffff; border: 1px solid #000000;"># DIA</th>
                            <th colspan="${colSpanShift}" style="width: 24.5%; background: #1e3a8a; color: #ffffff; border: 1px solid #000000;">1º PERÍODO (${str1})</th>
                            <th colspan="${colSpanShift}" style="width: 24.5%; background: #1e3a8a; color: #ffffff; border: 1px solid #000000;">2º PERÍODO (${str2})</th>
                            <th colspan="${colSpanShift}" style="width: 24.5%; background: #1e3a8a; color: #ffffff; border: 1px solid #000000;">3º PERÍODO (${str3})</th>
                            <th colspan="5" style="width: 23.5%; background: #1e3a8a; color: #ffffff; border: 1px solid #000000;">Leitura após ação corretiva</th>
                        </tr>
                        <tr style="background: #dbeafe; color: #1e3a8a; font-size: 5.5px; font-weight: bold;">
                            <th style="background: #dbeafe; color: #1e3a8a; border: 1px solid #000000;">DIA</th>
                            <!-- Período 1 -->
                            <th style="width: 1.8%;">HORA</th><th style="width: 2.1%;">ATUAL</th><th style="width: 1.8%;">MÍN.</th><th style="width: 1.8%;">MÁX.</th>${urThHeader}<th style="width: 6.0%;">RESP.</th><th style="width: 8.5%;">STATUS</th>
                            <!-- Período 2 -->
                            <th style="width: 1.8%;">HORA</th><th style="width: 2.1%;">ATUAL</th><th style="width: 1.8%;">MÍN.</th><th style="width: 1.8%;">MÁX.</th>${urThHeader}<th style="width: 6.0%;">RESP.</th><th style="width: 8.5%;">STATUS</th>
                            <!-- Período 3 -->
                            <th style="width: 1.8%;">HORA</th><th style="width: 2.1%;">ATUAL</th><th style="width: 1.8%;">MÍN.</th><th style="width: 1.8%;">MÁX.</th>${urThHeader}<th style="width: 6.0%;">RESP.</th><th style="width: 8.5%;">STATUS</th>
                            <!-- Pós-Ação -->
                            <th style="width: 3.0%;">HORA</th><th style="width: 3.5%;">ATUAL</th><th style="width: 3.0%;">MÍN.</th><th style="width: 3.0%;">MÁX.</th><th style="width: 11.0%;">Responsável</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${linhasTabelaReq}
                    </tbody>
                </table>

                <div class="legend-box">
                    <b>LEGENDA DE AÇÕES CORRETIVAS (AC):</b><br>
                    <b>AC-01</b> Abertura Prolongada de Porta; <b>AC-02</b> Ciclo de Degelo Automático; <b>AC-03</b> Abastecimento / Carga de Insumos; <b>AC-04</b> Queda de Energia; <b>AC-05</b> Manutenção / Calibração; <b>AC-06</b> Oscilação Compressor; <b>AC-07</b> Acondicionamento Prévio; <b>AC-08</b> Outros (Descritivo).
                </div>

                <div class="obs-box">
                    <b>REGISTRO DE OCORRÊNCIAS, AÇÕES CORRETIVAS E ANÁLISE CRÍTICA DO IMPACTO:</b><br>
                    ${obsTextoFinal}<br>
                    <span style="font-size: 8px; color: #0f172a; margin-top: 3px; display: block; font-weight: 500;">
                        * <i>Avaliação de Impacto:</i> Todos os desvios de temperatura foram investigados quanto ao impacto em amostras, reagentes e kits. Ações corretivas aplicadas com verificação pós-ação.
                    </span>
                </div>

                <div class="sig-box" style="display: flex; justify-content: space-between; border: 2px solid #000000; border-top: none; padding: 6px 8px; font-size: 8px; background: #ffffff;">
                    <div style="width: 48%; border-right: 1px solid #cbd5e1; padding-right: 12px; line-height: 1.3;">
                        <b>Responsável:</b> ${nomeResponsavel}<br>
                        <b>Cargo:</b> ${uLogado.cargo || 'Não informado'}<br>
                        <b>Setor:</b> ${uLogado.setor || 'Não informado'}<br>
                        <b>Data:</b> ${new Date().toLocaleDateString('pt-BR')}<br>
                        <div style="margin-top: 10px; text-align: center;">
                            ${uLogado.assinatura_url ? `<img src="${uLogado.assinatura_url}" style="max-height: 20px; max-width: 180px; object-fit: contain; margin: 0 auto -6px auto; display: block;">` : '<div style="height: 35px;"></div>'}
                            <div style="border-top: 1px solid #000000; width: 75%; margin: 0 auto; padding-top: 3px; font-weight: bold; text-transform: uppercase; font-size: 7.5px;">Assinatura do Responsável</div>
                        </div>
                    </div>
                    <div style="width: 48%; padding-left: 12px; line-height: 1.3;">
                        <b>Coordenador Técnico / Responsável:</b><br>
                        ${assinaturaMensal ? `
                            <b>Nome:</b> ${assinaturaMensal.user_nome}<br>
                            <b>Cargo:</b> ${assinaturaMensal.user_cargo || 'Coordenador'}<br>
                            <b>Setor:</b> ${assinaturaMensal.user_setor || '--'}<br>
                            <b>Data da Validação:</b> ${new Date(Number(assinaturaMensal.signed_at)).toLocaleDateString('pt-BR')}<br>
                            <div style="margin-top: 10px; text-align: center;">
                                <img src="${assinaturaMensal.assinatura_url}" style="max-height: 20px; max-width: 180px; object-fit: contain; margin: 0 auto -6px auto; display: block;">
                                <div style="border-top: 1px solid #000000; width: 75%; margin: 0 auto; padding-top: 3px; font-weight: bold; text-transform: uppercase; font-size: 7.5px;">Assinatura do Coordenador</div>
                            </div>
                        ` : `
                            <div style="height: 12px;"></div>
                            <div style="margin-top: 30px; text-align: center;">
                                <div style="border-top: 1px solid #000000; width: 75%; margin: 0 auto; padding-top: 3px; font-weight: bold; text-transform: uppercase; font-size: 7.5px;">[Aguardando Assinatura do Coordenador]</div>
                            </div>
                        `}
                    </div>
                </div>

                <script>
                    window.addEventListener('load', () => {
                        setTimeout(() => { window.print(); }, 300);
                    });
                </script>
            </body>
            </html>
        `;

        const blob = new Blob([reqHtmlCompleto], { type: 'text/html;charset=utf-8;' });
        const blobUrl = URL.createObjectURL(blob);

        if (existingWindow && !existingWindow.closed) {
            existingWindow.location.href = blobUrl;
        } else {
            window.open(blobUrl, '_blank', 'noopener,noreferrer');
        }
        ToastComponent.show("Formulário TRACKER CT impresso!", "success");
        } catch (err) {
            console.error("CRITICAL ERROR IN gerarRelatorioREQ00326:", err);
            ToastComponent.show("Erro ao gerar relatório TRACKER CT", "error");
            if (existingWindow && !existingWindow.closed) {
                existingWindow.document.open();
                existingWindow.document.write(`<html><head><title>Erro</title></head><body style="font-family: Arial; padding: 20px; color: #dc2626;"><h3>Erro ao gerar relatório TRACKER CT:</h3><pre>${err.message}\n${err.stack}</pre></body></html>`);
                existingWindow.document.close();
            }
        }
    }
};
