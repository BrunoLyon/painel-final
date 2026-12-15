// js/api.js - Motor Master v2026.FINAL (Comunicação de Alta Fidelidade)
import { supabase } from './supabase-config.js';

export const DataService = {
    _getUser() {
        const u = localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado');
        return u ? JSON.parse(u) : null;
    },

    // Função de apoio para lidar com o erro de relógio adiantado (JWT future)
    async _limparSessaoSeErro(error) {
        if (error && (error.code === 'PGRST303' || error.message?.includes('issued at future'))) {
            console.warn("⚠️ Detectado erro de sincronia de tempo. Tentando compensar...");
            // Se o erro persistir, o sistema vai avisar o usuário via main.js
        }
    },

    // Cache de memória para reduzir chamadas ao banco
    _unidades: null,
    _setores: null,
    _ranges: null,

    _getUnidadesPermitidas(user) {
        if (!user) return null;
        let ids = user.unidades_ids;

        if (typeof ids === 'string') {
            try {
                const parsed = JSON.parse(ids);
                if (Array.isArray(parsed)) ids = parsed;
            } catch (e) {
                ids = ids.replace(/[{}"\s]/g, '').split(',').filter(Boolean);
            }
        }

        let listaFinal = [];
        if (Array.isArray(ids) && ids.length > 0) {
            listaFinal = ids.map(String);
        }

        // Garante a inclusão da unidade_id primária se ela existir
        if (user.unidade_id) {
            const uIdStr = String(user.unidade_id);
            if (!listaFinal.includes(uIdStr)) {
                listaFinal.push(uIdStr);
            }
        }

        return listaFinal.length > 0 ? listaFinal : null;
    },

    _getSetoresPermitidos(user) {
        if (!user) return null;
        let sIds = user.setores_ids;

        if (typeof sIds === 'string') {
            try {
                const parsed = JSON.parse(sIds);
                if (Array.isArray(parsed)) sIds = parsed;
            } catch (e) {
                sIds = sIds.replace(/[{}"\s]/g, '').split(',').filter(Boolean);
            }
        }

        if (Array.isArray(sIds) && sIds.length > 0) {
            return sIds.map(String);
        }
        return null;
    },

    async buscarPainelCompleto() {
        try {
            const user = this._getUser();
            const unidadesPermitidas = this._getUnidadesPermitidas(user);
            const setoresPermitidos = this._getSetoresPermitidos(user);

            let query = supabase.from('equipamentos').select('*');
            if (user && user.nivel !== 'master') {
                if (unidadesPermitidas) {
                    query = query.in('unidade_id', unidadesPermitidas);
                }
                if (setoresPermitidos && setoresPermitidos.length > 0) {
                    query = query.in('setor_id', setoresPermitidos);
                }
            }
            const { data: eqs, error } = await query.order('mac');
            if (error) throw error;

            // Carrega metadados apenas uma vez por sessão de uso
            if (!this._unidades) this._unidades = await this.buscarUnidades();
            if (!this._setores) this._setores = await this.buscarSetores();
            if (!this._ranges) this._ranges = await this.buscarRanges();

            const unidades = this._unidades;
            const setores = this._setores;
            const ranges = this._ranges;

            return eqs.map(eq => {
                const uni = unidades.find(u => u.id === eq.unidade_id);
                const set = setores.find(s => s.id === eq.setor_id);
                const eqTipoNorm = String(eq.tipo || '').trim().toUpperCase();
                const rangeObj = ranges.find(r => String(r.nome_perfil || '').trim().toUpperCase() === eqTipoNorm);

                let tsFinal = Number(eq.last_ts || 0);
                if (tsFinal > 0 && tsFinal < 10000000000) tsFinal *= 1000;

                return {
                    ...eq,
                    ts: tsFinal,
                    temp: eq.last_temp,
                    hum: eq.last_hum,
                    batt: eq.last_batt ?? 0,
                    lat: eq.last_lat ?? eq.lat,
                    lng: eq.last_lng ?? eq.lng,
                    unidade_nome: uni?.nome_unidade || 'Sem Unidade',
                    setor_nome: set?.nome_setor || eq.setor || 'Geral',
                    nome_exibicao: eq.nome || `Tag ${String(eq.mac).slice(-4)}`,
                    range_especifico: rangeObj
                };
            });
        } catch (e) { console.error("Erro busca painel:", e); return []; }
    },

    async buscarUnidades() {
        const user = this._getUser();
        const unidadesPermitidas = this._getUnidadesPermitidas(user);
        let query = supabase.from('unidades').select('*').order('nome_unidade');
        if (user && user.nivel !== 'master' && unidadesPermitidas) {
            query = query.in('id', unidadesPermitidas);
        }
        const { data } = await query;
        this._unidades = data || [];
        return this._unidades;
    },

    async buscarSetores() {
        const user = this._getUser();
        const unidadesPermitidas = this._getUnidadesPermitidas(user);
        let query = supabase.from('setores').select('*').order('nome_setor');
        if (user && user.nivel !== 'master' && unidadesPermitidas) {
            query = query.in('unidade_id', unidadesPermitidas);
        }
        const { data } = await query;
        this._setores = data || [];
        return this._setores;
    },

    async buscarRanges() {
        if (this._ranges) return this._ranges;
        const { data } = await supabase.from('ranges_equipamentos').select('*').order('nome_perfil');
        this._ranges = data || [];
        return this._ranges;
    },

    async buscarUnidade(id) {
        const { data } = await supabase.from('unidades').select('*').eq('id', id).maybeSingle();
        return data || {};
    },

    async buscarEquipamento(mac) {
        const { data: eq } = await supabase.from('equipamentos').select('*, unidades(nome_unidade), setores(nome_setor)').eq('mac', mac).maybeSingle();
        if (!eq) return null;
        const ranges = await this.buscarRanges();
        const eqTipoNorm = String(eq.tipo || '').trim().toUpperCase();
        const rangeObj = ranges.find(r => String(r.nome_perfil || '').trim().toUpperCase() === eqTipoNorm);
        return { ...eq, unidade_nome: eq.unidades?.nome_unidade, setor_nome: eq.setores?.nome_setor, range_especifico: rangeObj };
    },

    async salvarConfig(mac, dados) {
        // Se a config incluir uma nova data de calibração, nós precisamos limpar a providência pendente.
        // Como não temos a data anterior aqui com facilidade, a responsabilidade de setar null fica na camada de UI ou assumimos que se mandou data_venc_cal, foi um update de certificado.

        // Trata os campos que podem ser limpados explicitamente enviando null
        const cleanData = Object.fromEntries(
            Object.entries(dados).filter(([_, v]) => v !== "" && v !== undefined)
        );

        return await supabase.from('equipamentos').update(cleanData).eq('mac', mac);
    },

    async salvarMassa(macs, dados) {
        const cleanData = Object.fromEntries(Object.entries(dados).filter(([_, v]) => v !== "" && v !== undefined && v !== null));
        if (Object.keys(cleanData).length === 0) return { error: { message: "Nenhum dado para atualizar" } };
        return await supabase.from('equipamentos').update(cleanData).in('mac', macs);
    },

    async salvarMassaPorTipo(tipoAntigo, novosDados) {
        return await supabase.from('equipamentos').update(novosDados).eq('tipo', tipoAntigo);
    },

    async uploadArquivo(mac, file, prefixo = 'cal') {
        const nomeOriginal = file.name.replace(/\s+/g, '_');
        const fileName = `${prefixo}_${nomeOriginal}`;
        const { error } = await supabase.storage.from('calibracoes').upload(fileName, file, { upsert: true });
        if (error) throw error;
        const { data: { publicUrl } } = supabase.storage.from('calibracoes').getPublicUrl(fileName);
        return publicUrl;
    },

    async buscarTodosUsuarios() {
        const { data, error } = await supabase.from('usuarios').select('id, email, nome, nivel, unidade_id, unidades_ids, setores_ids, assinatura_url, cargo, setor').order('nome');
        if (error) {
            const { data: fallbackData } = await supabase.from('usuarios').select('id, email, nome, nivel, unidade_id, unidades_ids, setores_ids, assinatura_url').order('nome');
            return fallbackData || [];
        }
        return data || [];
    },

    async salvarUsuario(dados) {
        const { id, ...payload } = dados;
        const cleanData = {
            email: payload.email,
            nome: payload.nome,
            nivel: String(payload.nivel).toLowerCase(),
            unidade_id: payload.unidade_id || (payload.unidades_ids && payload.unidades_ids[0] ? payload.unidades_ids[0] : null),
            unidades_ids: payload.unidades_ids || [],
            setores_ids: payload.setores_ids || [],
            assinatura_url: payload.assinatura_url || null,
            cargo: payload.cargo || null,
            setor: payload.setor || null
        };
        let res;
        if (id) {
            res = await supabase.from('usuarios').update(cleanData).eq('id', id);
        } else {
            res = await supabase.from('usuarios').insert([cleanData]);
        }
        if (res.error) {
            console.error("❌ Erro ao salvar usuário no Supabase:", res.error);
            throw res.error;
        }
        return res;
    },

    async deletarUsuario(id) {
        return await supabase.from('usuarios').delete().eq('id', id);
    },

    async salvarUnidade(dados) {
        const { id, ...resto } = dados;
        const cleanData = Object.fromEntries(Object.entries(resto).filter(([_, v]) => v !== "" && v !== null));
        if (id) return await supabase.from('unidades').update(cleanData).eq('id', id);
        return await supabase.from('unidades').insert([cleanData]);
    },

    async deletarUnidade(id) {
        return await supabase.from('unidades').delete().eq('id', id);
    },

    async salvarSetor(dados) {
        const { id, ...resto } = dados;
        if (id) return await supabase.from('setores').update(resto).eq('id', id);
        return await supabase.from('setores').insert([resto]);
    },

    async deletarSetor(id) {
        return await supabase.from('setores').delete().eq('id', id);
    },

    async salvarRange(dados) {
        if (dados.id) return await supabase.from('ranges_equipamentos').update(dados).eq('id', dados.id);
        return await supabase.from('ranges_equipamentos').upsert(dados, { onConflict: 'nome_perfil' });
    },

    async deletarRange(id) {
        return await supabase.from('ranges_equipamentos').delete().eq('id', id);
    },

    async criarEquipamentoManual(dados) {
        return await supabase.from('equipamentos').insert([dados]);
    },

    // ASSINATURA MENSAL DE COORDENADOR (PADRÃO CAP)
    async buscarAssinaturaMensal(mac, mesAno) {
        const { data, error } = await supabase
            .from('assinaturas_mensais')
            .select('*')
            .eq('mac', mac)
            .eq('mes_ano', mesAno)
            .maybeSingle();
        return data || null;
    },

    async salvarAssinaturaMensal(dados) {
        const { data, error } = await supabase
            .from('assinaturas_mensais')
            .upsert([dados], { onConflict: 'mac,mes_ano' });
        if (error) {
            console.error("❌ Erro ao salvar assinatura mensal:", error);
            throw error;
        }
        return data;
    },

    async setAlarmStatus(mac, status) { return await supabase.from('equipamentos').update({ alarm_enabled: status }).eq('mac', mac); },
    async buscarConfigAlarmes() { const { data } = await supabase.from('config_alarmes').select('*').eq('id', 'configuracoes_gerais').maybeSingle(); return data; },
    async salvarConfigAlarmes(dados) { return await supabase.from('config_alarmes').upsert({ id: 'configuracoes_gerais', ...dados }); },

    // GESTÃO DE GATEWAYS KKM
    async buscarTodosGateways() {
        const user = this._getUser();
        const unidadesPermitidas = this._getUnidadesPermitidas(user);
        let query = supabase.from('gateways_kkm').select('*, unidades(nome_unidade)');

        // FILTRO DE SEGURANÇA: Se não for Master, vê apenas os gateways de suas unidades permitidas
        if (user && user.nivel !== 'master' && unidadesPermitidas) {
            query = query.in('unidade_id', unidadesPermitidas);
        }

        const { data } = await query.order('gmac');
        return data || [];
    },
    async salvarGateway(gmac, dados) {
        return await supabase.from('gateways_kkm').update(dados).eq('gmac', gmac);
    },
    async setGatewayAlarmStatus(gmac, status) {
        return await supabase.from('gateways_kkm').update({ alarm_enabled: status }).eq('gmac', gmac);
    },

    async buscarSuporteConfig() { const { data } = await supabase.from('config_suporte').select('*').eq('id', 'suporte_geral').maybeSingle(); return data; },
    async salvarSuporteConfig(dados) { return await supabase.from('config_suporte').upsert({ id: 'suporte_geral', ...dados }); },

    // ASSISTENTE DE SUPORTE E CHAMADOS
    async enviarChamadoSuporte(dados) {
        const html = `
            <div style="font-family: Arial, sans-serif; color: #1e293b; border-left: 6px solid #00a4a6; padding: 25px; background: #f8fafc; border-radius: 8px;">
                <h2 style="color: #0f172a; margin-top: 0; font-size: 18px;">🎫 NOVO CHAMADO DE SUPORTE - 4MALL</h2>
                <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;">
                <p style="margin: 6px 0; font-size: 13px;"><b>Solicitante (Nome):</b> ${dados.nome}</p>
                <p style="margin: 6px 0; font-size: 13px;"><b>Telefone / Whats para Retorno:</b> <a href="https://wa.me/55${(dados.telefone || '').replace(/\D/g, '')}" style="color: #00a4a6; font-weight: bold; text-decoration: none;">${dados.telefone}</a></p>
                <p style="margin: 6px 0; font-size: 13px;"><b>E-mail da Conta:</b> ${dados.email}</p>
                <p style="margin: 6px 0; font-size: 13px;"><b>Nível de Acesso:</b> ${dados.nivel}</p>
                <p style="margin: 6px 0; font-size: 13px;"><b>Unidade Ref:</b> ${dados.unidade}</p>
                <p style="margin: 6px 0; font-size: 13px;"><b>Categoria:</b> ${dados.categoria}</p>
                ${dados.equipamento ? `<p style="margin: 6px 0; font-size: 13px;"><b>Equipamento Ref:</b> ${dados.equipamento}</p>` : ''}

                <div style="margin-top: 15px; padding: 15px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px;">
                    <p style="margin: 0; font-size: 12px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 5px;">Detalhamento do Chamado:</p>
                    <p style="margin: 0; font-size: 13px; color: #334155; white-space: pre-wrap;">${dados.mensagem}</p>
                </div>
                <p style="font-size: 10px; color: #94a3b8; margin-top: 20px;">Enviado automaticamente via Mallo Assistente 4MALL Solutions</p>
            </div>
        `;

        return await supabase.from('fila_emails').insert([{
            para: 'chamados@4mallsolutions.com.br',
            assunto: `🎫 [CHAMADO] ${dados.categoria} - ${dados.unidade}`,
            conteudo_html: html
        }]);
    },

    // JUSTIFICATIVA DE DESVIOS (AUDITORIA + RESPONSÁVEL)
    async salvarJustificativaHistorico(id, justificativa, usuarioNome) {
        const { data, error } = await supabase.from('historico').update({
            justificativa,
            justificativa_usuario: usuarioNome
        }).eq('id', id);
        if (error) { console.error('Erro ao salvar justificativa:', error); throw error; }
        return data;
    },

    // PERFIL PRÓPRIO E ASSINATURA DIGITAL DO USUÁRIO
    async salvarPerfilProprio(userId, dados) {
        return await supabase.from('usuarios').update(dados).eq('id', userId);
    },

    // CHECK E CONFERÊNCIA DE ALERTAS (AUDITORIA ANVISA)
    async salvarConferenciaHistorico(id, conferido, usuarioNome) {
        return await supabase.from('historico').update({
            conferido: Boolean(conferido),
            conferido_por: conferido ? usuarioNome : null,
            conferido_ts: conferido ? Date.now() : null
        }).eq('id', id);
    },

    async buscarHistoricoPeriodo(mac, startTs, endTs) {
        if (!mac) return [];
        const macClean = String(mac).trim();
        const macUpper = macClean.toUpperCase();
        const macLower = macClean.toLowerCase();

        let allData = [];
        let from = 0;
        const pageSize = 1000;
        let fetchMore = true;

        while (fetchMore) {
            const { data, error } = await supabase
                .from('historico')
                .select('*')
                .or(`mac.eq.${macUpper},mac.eq.${macClean},mac.eq.${macLower}`)
                .gte('ts', startTs)
                .lte('ts', endTs)
                .order('ts', { ascending: true })
                .range(from, from + pageSize - 1);

            if (error) {
                console.error("Erro buscarHistoricoPeriodo paginado:", error);
                break;
            }

            if (data && data.length > 0) {
                allData = allData.concat(data);
                if (data.length < pageSize) {
                    fetchMore = false;
                } else {
                    from += pageSize;
                }
            } else {
                fetchMore = false;
            }
        }

        return allData.sort((a, b) => Number(b.ts) - Number(a.ts));
    },
    async buscarHistorico24h(mac) { const ontem = Date.now() - (24 * 60 * 60 * 1000); return this.buscarHistoricoPeriodo(mac, ontem, Date.now()); },

    ouvirTudo(callback) {
        // Criamos um ID único para cada componente que quiser ouvir o banco
        // Isso evita o erro "cannot add callbacks after subscribe"
        const channelId = `ch-${Math.random().toString(36).substring(7)}`;
        const channel = supabase.channel(channelId);

        console.log(`📡 Sintonizando rádio única (${channelId}) em São Paulo...`);

        return channel
            .on('postgres_changes', { event: '*', schema: 'public', table: 'historico' }, p => {
                console.log("📥 [HISTÓRICO] Sinal:", p.new?.mac, p.new?.temp);
                callback({ type: 'DATA', data: p.new });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'equipamentos' }, p => {
                console.log("📥 [EQUIPAMENTO] Atualização:", p.new?.nome);
                callback({ type: 'CONFIG', data: p.new });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'gateways_kkm' }, p => {
                console.log("📥 [GATEWAY] Sincronia de infraestrutura...");
                callback({ type: 'GATEWAY_CHANGE', data: p.new });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'config_alarmes' }, p => {
                callback({ type: 'CONFIG_ALARMES', data: p.new });
            })
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') console.log(`✅ Rádio ${channelId} conectada!`);
            });
    }
};
