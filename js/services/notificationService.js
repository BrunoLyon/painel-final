// js/services/notificationService.js - Motor Inteligente de Alertas Corporativos com Restrição Granular por Unidade e Setor v2026.PRO
import { DataService } from '../api.js';
import { supabase } from '../supabase-config.js';

export const NotificationService = {
    VERSION: '2.1.0', // Versão atual do motor de alertas granulares

    async processarLeitura(dado) {
        if (!dado.mac) return;
        const macNorm = String(dado.mac).toUpperCase();

        // 1. Busca configs globais e a Tag com seu range
        const [config, eq] = await Promise.all([
            DataService.buscarConfigAlarmes(),
            DataService.buscarEquipamento(macNorm)
        ]);

        if (!config || !config.ativo) return;
        if (!eq || eq.alarm_enabled === false) return;

        const temp = Number(dado.temp);

        // Normalização do timestamp da leitura para garantir sincronia horária
        let tsLeitura = Number(dado.ts || Date.now());
        if (tsLeitura > 0 && tsLeitura < 10000000000) tsLeitura *= 1000;

        // Prioridade para o range específico do equipamento (com min/max matemáticos isolados)
        const r1 = eq.range_especifico ? Number(eq.range_especifico.temp_min) : Number(config.temp_min);
        const r2 = eq.range_especifico ? Number(eq.range_especifico.temp_max) : Number(config.temp_max);
        const minEfetivo = Math.min(r1, r2);
        const maxEfetivo = Math.max(r1, r2);

        const foraDoLimite = temp < minEfetivo || temp > maxEfetivo;

        if (foraDoLimite) {
            const agora = Date.now();
            const cooldownMs = (config.cooldown_minutos || 60) * 60 * 1000;
            const ultimoAlerta = Number(eq.last_alert_at || 0);

            if (agora - ultimoAlerta > cooldownMs) {
                console.log(`🚨 Desvio detectado na Tag ${macNorm}: ${temp}°C. Disparando alertas...`);

                // Atualiza trava de cooldown
                await supabase.from('equipamentos').update({ last_alert_at: agora }).eq('mac', macNorm);

                // --- LÓGICA DE DESTINATÁRIOS SEGMENTADOS POR UNIDADE E SETOR ---
                let listaEmails = [];

                // 1. Adiciona os contatos Globais (Master)
                if (config.contatos) {
                    config.contatos.forEach(c => { if(c.email) listaEmails.push(c.email); });
                }

                // 2. Adiciona os e-mails específicos da Unidade da Tag (Geral da Unidade)
                if (eq.unidade_id) {
                    const uni = await DataService.buscarUnidade(eq.unidade_id);
                    if (uni && uni.emails_notificacao) {
                        const extras = uni.emails_notificacao.split(',').map(e => e.trim());
                        listaEmails = [...new Set([...listaEmails, ...extras])];
                    }
                }

                // 3. Adiciona operadores/coordenadores que possuem permissão específica para esta Unidade E Setor
                try {
                    const { data: usuariosReg } = await supabase.from('usuarios').select('email, nivel, unidade_id, unidades_ids, setores_ids');
                    if (usuariosReg) {
                        usuariosReg.forEach(u => {
                            const nivel = (u.nivel || '').toLowerCase();
                            if (nivel === 'master') {
                                if (u.email) listaEmails.push(u.email);
                                return;
                            }

                            // Reaproveita a lógica do DataService para parse JSON, inclusão da unidade primária e normalização de String
                            const uIds = DataService._getUnidadesPermitidas(u);
                            const sIds = DataService._getSetoresPermitidos(u);

                            if (uIds && eq.unidade_id != null) {
                                const eqUnidadeStr = String(eq.unidade_id);
                                const temUnidade = uIds.includes(eqUnidadeStr);

                                if (temUnidade) {
                                    // Se não tem setores restritos (null ou vazio), o usuário recebe alertas de todos os setores daquela unidade
                                    if (!sIds || sIds.length === 0 || eq.setor_id == null) {
                                        if (u.email) listaEmails.push(u.email);
                                    } else if (eq.setor_id != null) {
                                        const eqSetorStr = String(eq.setor_id);
                                        if (sIds.includes(eqSetorStr)) {
                                            if (u.email) listaEmails.push(u.email);
                                        }
                                    }
                                }
                            }
                        });
                    }
                } catch (err) {
                    console.error("Erro ao buscar usuários para notificação granular:", err);
                }

                // Remove duplicatas e e-mails inválidos
                listaEmails = [...new Set(listaEmails.map(e => e.trim()).filter(Boolean))];

                this.enviarAlertaFormatado(eq, temp, minEfetivo, maxEfetivo, listaEmails, tsLeitura);
            } else {
                console.log(`⏳ Tag ${macNorm} em desvio, mas aguardando cooldown de reenvio.`);
            }
        }
    },

    async enviarAlertaFormatado(eq, temp, min, max, listaEmails, ts) {
        if (!listaEmails || listaEmails.length === 0) return;

        const dataHoraLeitura = new Date(ts).toLocaleString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });

        // Template: Variação 03 - Minimalista Industrial (Customizado)
        const htmlMinimalista = `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b; background-color: #ffffff; max-width: 600px; margin: 20px auto; border: 1px solid #e2e8f0; border-left: 8px solid #00a4a6; border-radius: 0 20px 20px 0; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); overflow: hidden;">
                <div style="padding: 40px;">
                    <div style="margin-bottom: 40px; display: table; width: 100%;">
                        <div style="display: table-cell; vertical-align: top;">
                            <h2 style="margin: 0; font-size: 20px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 1px;">RELATÓRIO TÉCNICO</h2>
                            <p style="margin: 5px 0 0 0; font-size: 13px; color: #00a4a6; font-weight: 800; letter-spacing: 0.5px;">4MALL SOLUTIONS</p>
                        </div>
                        <div style="display: table-cell; vertical-align: top; text-align: right;">
                            <p style="margin: 0; font-size: 11px; color: #94a3b8; font-weight: 600;">Ref. Ocorrência</p>
                            <p style="margin: 2px 0 0 0; font-size: 12px; color: #64748b; font-weight: bold;">${dataHoraLeitura}</p>
                        </div>
                    </div>

                    <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 30px;">
                        O sistema de monitoramento identificou que o ativo <b>${eq.nome || 'Tag ' + eq.mac.slice(-4)}</b> excedeu os limites de temperatura operacional estabelecidos.
                    </p>

                    <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 16px; padding: 30px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Tipo de Equipamento</td>
                                <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${eq.tipo || 'N/I'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Etiqueta (Nome)</td>
                                <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${eq.nome || '--'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Número de Série</td>
                                <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${eq.numero_serie || 'N/I'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Hardware ID (MAC)</td>
                                <td style="padding: 8px 0; font-size: 13px; font-weight: 600; color: #64748b; text-align: right; font-family: monospace;">${eq.mac}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Unidade</td>
                                <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${eq.unidade_nome || 'Não informada'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Setor de Operação</td>
                                <td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">${eq.setor_nome || 'Geral'}</td>
                            </tr>
                            <tr style="border-top: 1px solid #e2e8f0;">
                                <td style="padding: 20px 0 10px 0; font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase;">Temperatura Registrada</td>
                                <td style="padding: 20px 0 10px 0; font-size: 26px; font-weight: 900; color: #ef4444; text-align: right;">${temp.toFixed(1)}°C</td>
                            </tr>
                            <tr>
                                <td style="padding: 0 0 10px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Faixa de Tolerância</td>
                                <td style="padding: 0 0 10px 0; font-size: 13px; font-weight: 800; color: #1e293b; text-align: right;">${min.toFixed(1)}°C à ${max.toFixed(1)}°C</td>
                            </tr>
                        </table>
                    </div>

                    <p style="font-size: 11px; color: #94a3b8; margin-top: 40px; text-align: center; font-style: italic;">
                        4mall Solutions - Gestão de Qualidade e Cadeia de Frio.
                    </p>
                </div>
            </div>
        `;

        for (const email of listaEmails) {
            if (email && email.includes('@')) {
                await supabase.from('fila_emails').insert([{
                    para: email.trim(),
                    assunto: `🚨 ALERTA TÉCNICO [V2]: ${eq.nome || eq.mac} em desvio (${temp.toFixed(1)}°C)`,
                    conteudo_html: htmlMinimalista
                }]);
            }
        }
    }
};
