-- ============================================================
-- ROLLBACK PRODUÇÃO: robo_monitor_alerta()
-- Execute no SQL Editor do Supabase para reverter.
-- ============================================================

CREATE OR REPLACE FUNCTION public.robo_monitor_alerta()
RETURNS trigger AS $$
DECLARE
    v_eq RECORD;
    v_config RECORD;
    v_range RECORD;
    v_unidade RECORD;
    v_min_efetivo NUMERIC;
    v_max_efetivo NUMERIC;
    v_fora_do_limite BOOLEAN := FALSE;
    v_cooldown_ms BIGINT;
    v_ultimo_alerta BIGINT;
    v_lista_emails TEXT[] := ARRAY[]::TEXT[];
    v_email_item TEXT;
    v_data_hora_fmt TEXT;
    v_html_content TEXT;
BEGIN
    SELECT * INTO v_eq FROM public.equipamentos WHERE UPPER(mac) = UPPER(NEW.mac) LIMIT 1;
    IF NOT FOUND OR v_eq.alarm_enabled = FALSE THEN
        RETURN NEW;
    END IF;

    SELECT * INTO v_config FROM public.config_alarmes LIMIT 1;
    IF NOT FOUND OR v_config.ativo = FALSE THEN
        RETURN NEW;
    END IF;

    SELECT * INTO v_range FROM public.ranges_equipamentos WHERE UPPER(nome_perfil) = UPPER(v_eq.tipo) LIMIT 1;
    IF FOUND THEN
        v_min_efetivo := v_range.temp_min::NUMERIC;
        v_max_efetivo := v_range.temp_max::NUMERIC;
    ELSE
        v_min_efetivo := v_config.temp_min::NUMERIC;
        v_max_efetivo := v_config.temp_max::NUMERIC;
    END IF;

    IF NEW.temp < LEAST(v_min_efetivo, v_max_efetivo) OR NEW.temp > GREATEST(v_min_efetivo, v_max_efetivo) THEN
        v_fora_do_limite := TRUE;
    END IF;

    IF NOT v_fora_do_limite THEN
        RETURN NEW;
    END IF;

    v_cooldown_ms := COALESCE(v_config.cooldown_minutos, 60) * 60 * 1000;
    v_ultimo_alerta := COALESCE(v_eq.last_alert_at, 0);

    IF (NEW.ts - v_ultimo_alerta) <= v_cooldown_ms THEN
        RETURN NEW;
    END IF;

    UPDATE public.equipamentos SET last_alert_at = NEW.ts WHERE id = v_eq.id;

    -- Fonte 1: Contatos Globais
    IF v_config.contatos IS NOT NULL THEN
        FOR v_email_item IN
            SELECT LOWER(TRIM(elem->>'email'))
            FROM jsonb_array_elements(v_config.contatos) AS elem
        LOOP
            IF v_email_item LIKE '%@%' AND NOT (v_email_item = ANY(v_lista_emails)) THEN
                v_lista_emails := array_append(v_lista_emails, v_email_item);
            END IF;
        END LOOP;
    END IF;

    -- Fonte 2: E-mails Notificação da Unidade
    IF v_eq.unidade_id IS NOT NULL THEN
        SELECT * INTO v_unidade FROM public.unidades WHERE id = v_eq.unidade_id;
        IF FOUND AND v_unidade.emails_notificacao IS NOT NULL AND v_unidade.emails_notificacao <> '' THEN
            FOR v_email_item IN SELECT unnest(string_to_array(v_unidade.emails_notificacao, ',')) LOOP
                v_email_item := LOWER(TRIM(v_email_item));
                IF v_email_item LIKE '%@%' AND NOT (v_email_item = ANY(v_lista_emails)) THEN
                    v_lista_emails := array_append(v_lista_emails, v_email_item);
                END IF;
            END LOOP;
        END IF;
    END IF;

    IF array_length(v_lista_emails, 1) IS NULL THEN
        RETURN NEW;
    END IF;

    v_data_hora_fmt := TO_CHAR(TO_TIMESTAMP(NEW.ts / 1000) AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI:SS');

    v_html_content := '<div style="font-family: Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #cbd5e1; border-left: 8px solid #00a4a6; border-radius: 12px; padding: 24px;">'
        || '<h2 style="color: #0f172a; margin-top: 0;">🚨 ALERTA TÉCNICO DE TEMPERATURA</h2>'
        || '<p>O sistema de monitoramento identificou um desvio de temperatura no ativo <b>' || COALESCE(v_eq.nome, v_eq.mac) || '</b>.</p>'
        || '<table style="width: 100%; border-collapse: collapse; margin: 16px 0;">'
        || '<tr><td style="padding: 6px; font-weight: bold;">Ativo:</td><td style="padding: 6px;">' || COALESCE(v_eq.nome, '--') || '</td></tr>'
        || '<tr><td style="padding: 6px; font-weight: bold;">MAC:</td><td style="padding: 6px;">' || v_eq.mac || '</td></tr>'
        || '<tr><td style="padding: 6px; font-weight: bold;">Temperatura Registrada:</td><td style="padding: 6px; color: #ef4444; font-weight: bold; font-size: 16px;">' || ROUND(NEW.temp::numeric, 1) || ' °C</td></tr>'
        || '<tr><td style="padding: 6px; font-weight: bold;">Faixa de Tolerância:</td><td style="padding: 6px;">' || ROUND(v_min_efetivo, 1) || ' °C a ' || ROUND(v_max_efetivo, 1) || ' °C</td></tr>'
        || '<tr><td style="padding: 6px; font-weight: bold;">Data/Hora:</td><td style="padding: 6px;">' || v_data_hora_fmt || '</td></tr>'
        || '</table>'
        || '<p style="font-size: 11px; color: #64748b; text-align: center;">4MALL SOLUTIONS - Gestão de Qualidade e Cadeia de Frio</p>'
        || '</div>';

    FOREACH v_email_item IN ARRAY v_lista_emails LOOP
        INSERT INTO public.fila_emails (para, assunto, conteudo_html)
        VALUES (
            v_email_item,
            '🚨 ALERTA TÉCNICO: ' || COALESCE(v_eq.nome, v_eq.mac) || ' em desvio (' || ROUND(NEW.temp::numeric, 1) || '°C)',
            v_html_content
        );
    END LOOP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
