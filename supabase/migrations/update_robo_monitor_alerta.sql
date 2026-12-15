CREATE OR REPLACE FUNCTION public.robo_monitor_alerta()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_ativo BOOLEAN; v_range_min DECIMAL; v_range_max DECIMAL;
    v_cooldown INT; v_contatos_globais JSONB; v_eq_ativo BOOLEAN;
    v_eq_nome TEXT; v_eq_serie TEXT; v_eq_tipo TEXT; v_unidade TEXT; v_setor TEXT;
    v_last_alert BIGINT; v_emails_unidade TEXT; v_email_item TEXT; v_html_alerta TEXT; v_hora_sp TEXT;
    v_eq_unidade_id UUID; v_eq_setor_id UUID; v_ja_enviados TEXT[] := ARRAY[]::TEXT[];
BEGIN
    SELECT ativo, temp_min, temp_max, cooldown_minutos, contatos INTO v_ativo, v_range_min, v_range_max, v_cooldown, v_contatos_globais FROM public.config_alarmes WHERE id = 'configuracoes_gerais';
    IF v_ativo IS NOT TRUE THEN RETURN NEW; END IF;
    SELECT e.alarm_enabled, e.nome, e.numero_serie, e.tipo, u.nome_unidade, s.nome_setor, COALESCE(e.last_alert_at, 0), COALESCE(r.temp_min, v_range_min, 2.0), COALESCE(r.temp_max, v_range_max, 8.0), u.emails_notificacao, e.unidade_id, e.setor_id
    INTO v_eq_ativo, v_eq_nome, v_eq_serie, v_eq_tipo, v_unidade, v_setor, v_last_alert, v_range_min, v_range_max, v_emails_unidade, v_eq_unidade_id, v_eq_setor_id
    FROM public.equipamentos e
    LEFT JOIN public.ranges_equipamentos r ON (e.perfil_range_id = r.id OR e.tipo = r.nome_perfil)
    LEFT JOIN public.unidades u ON e.unidade_id = u.id
    LEFT JOIN public.setores s ON e.setor_id = s.id
    WHERE e.mac = NEW.mac;
    IF v_eq_ativo IS NOT TRUE THEN RETURN NEW; END IF;
    v_hora_sp := to_char(to_timestamp(NEW.ts / 1000) - interval '3 hours', 'DD/MM/YYYY HH24:MI:SS');
    IF (NEW.temp < v_range_min OR NEW.temp > v_range_max) AND (NEW.ts - v_last_alert > (COALESCE(v_cooldown, 60) * 60 * 1000)) THEN
        UPDATE public.equipamentos SET last_alert_at = NEW.ts WHERE mac = NEW.mac;
        v_html_alerta := '<div style="font-family: sans-serif; color: #1e293b; background-color: #ffffff; max-width: 600px; margin: 20px auto; border: 1px solid #e2e8f0; border-left: 8px solid #00a4a6; border-radius: 0 20px 20px 0; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); overflow: hidden;"><div style="padding: 40px;"><h2 style="margin: 0; font-size: 20px; font-weight: 900; color: #0f172a; text-transform: uppercase;">RELATÓRIO TÉCNICO</h2><p style="margin: 5px 0 0 0; font-size: 13px; color: #00a4a6; font-weight: 800;">4MALL SOLUTIONS</p><p style="margin: 2px 0 0 0; font-size: 12px; color: #64748b; font-weight: bold;">' || v_hora_sp || '</p><p style="font-size: 15px; line-height: 1.6; color: #475569;">O sistema identificou que o ativo <b>' || COALESCE(v_eq_nome, NEW.mac) || '</b> excedeu os limites operacionais estabelecidos.</p><table style="width: 100%; border-collapse: collapse;"><tr><td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Equipamento</td><td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">' || COALESCE(v_eq_tipo, 'N/I') || '</td></tr><tr><td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Nº de Série</td><td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">' || COALESCE(v_eq_serie, 'N/I') || '</td></tr><tr><td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Unidade / Setor</td><td style="padding: 8px 0; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right;">' || COALESCE(v_unidade, 'Geral') || ' / ' || COALESCE(v_setor, '--') || '</td></tr><tr><td style="padding: 8px 0; font-size: 12px; font-weight: 800; color: #475569; text-transform: uppercase;">Temperatura Atual</td><td style="padding: 8px 0; font-size: 26px; font-weight: 900; color: #ef4444; text-align: right;">' || ROUND(NEW.temp::numeric, 1) || '°C</td></tr><tr><td style="padding: 8px 0; font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Tolerância</td><td style="padding: 8px 0; font-size: 13px; font-weight: 800; color: #1e293b; text-align: right;">' || v_range_min || '°C à ' || v_range_max || '°C</td></tr></table><p style="font-size: 11px; color: #94a3b8; margin-top: 40px; text-align: center; font-style: italic;">4mall Solutions - Qualidade e Cadeia de Frio.</p></div></div>';
        IF v_contatos_globais IS NOT NULL AND jsonb_array_length(v_contatos_globais) > 0 THEN
            FOR v_email_item IN SELECT (jsonb_array_elements(v_contatos_globais)->>'email') LOOP
                IF v_email_item IS NOT NULL AND v_email_item != '' THEN
                    INSERT INTO public.fila_emails (para, assunto, conteudo_html) VALUES (v_email_item, '🚨 ALERTA TÉCNICO: ' || COALESCE(v_eq_nome, NEW.mac), v_html_alerta);
                    v_ja_enviados := array_append(v_ja_enviados, lower(trim(v_email_item)));
                END IF;
            END LOOP;
        END IF;
        IF v_emails_unidade IS NOT NULL AND v_emails_unidade != '' THEN
            FOR v_email_item IN SELECT unnest(string_to_array(v_emails_unidade, ',')) LOOP
                IF trim(v_email_item) != '' THEN
                    INSERT INTO public.fila_emails (para, assunto, conteudo_html) VALUES (trim(v_email_item), '🚨 ALERTA UNIDADE: ' || COALESCE(v_eq_nome, NEW.mac), v_html_alerta);
                    v_ja_enviados := array_append(v_ja_enviados, lower(trim(v_email_item)));
                END IF;
            END LOOP;
        END IF;
        -- Disparo Usuários da Unidade/Setor (Fonte 3, deduplicado contra global e unidade)
        FOR v_email_item IN
            SELECT DISTINCT lower(trim(u.email)) FROM public.usuarios u
            WHERE u.email IS NOT NULL AND trim(u.email) <> ''
              AND (lower(coalesce(u.nivel, '')) = 'master'
                   OR ((u.unidade_id = v_eq_unidade_id OR v_eq_unidade_id = ANY(u.unidades_ids))
                       AND (u.setores_ids IS NULL OR jsonb_array_length(u.setores_ids) = 0 OR v_eq_setor_id IS NULL OR u.setores_ids @> jsonb_build_array(v_eq_setor_id::text))))
        LOOP
            IF NOT (v_email_item = ANY(v_ja_enviados)) THEN
                INSERT INTO public.fila_emails (para, assunto, conteudo_html) VALUES (v_email_item, '🚨 ALERTA UNIDADE: ' || COALESCE(v_eq_nome, NEW.mac), v_html_alerta);
                v_ja_enviados := array_append(v_ja_enviados, v_email_item);
            END IF;
        END LOOP;
    END IF;
    RETURN NEW;
END; $function$;
