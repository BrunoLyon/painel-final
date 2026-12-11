// api/tracker-ct.js - Geração server-side do TRACKER CT (REQ00326) v2026.STRICT.FINAL
function escapeHtml(v) {
  if (v == null) return '';
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function safeUrl(u) {
  if (!u) return '';
  try { const x = new URL(u); return (x.protocol === 'http:' || x.protocol === 'https:') ? x.href : ''; } catch { return ''; }
}
function fmtDate(ts, opts) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...opts }).format(new Date(ts));
}
function fmtHour(ts) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ts));
}
function hourInTz(ts) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hour12: false }).format(new Date(ts)));
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) return res.status(500).json({ error: 'Variáveis de ambiente Supabase não configuradas' });

  const sbHeaders = {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };

  const { mac, mes, ano, h1, h2, h3, user_id, user_nome, user_cargo, user_setor, assinatura_url } = req.body || {};

  if (!mac || (!/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(mac) && mac.replace(/:/g, '').length !== 12)) {
    return res.status(400).json({ error: 'MAC inválido' });
  }

  const mesNum = Number(mes);
  const anoNum = Number(ano);
  const t1 = Number(h1), t2 = Number(h2), t3 = Number(h3);
  if (!mesNum || !anoNum) return res.status(400).json({ error: 'Parâmetros obrigatórios: mac, mes, ano' });
  if (mesNum < 1 || mesNum > 12) return res.status(400).json({ error: 'Mês inválido (1-12)' });
  if (anoNum < 2020) return res.status(400).json({ error: 'Ano inválido' });
  if ([t1, t2, t3].some(v => isNaN(v) || v < 0 || v > 23)) return res.status(400).json({ error: 'Turnos inválidos (0-23)' });
  if (!(t1 < t2 && t2 < t3)) return res.status(400).json({ error: 'Turnos devem ser T1 < T2 < T3' });

  const now = new Date();
  if (anoNum > now.getFullYear() || (anoNum === now.getFullYear() && mesNum > now.getMonth() + 1)) {
    return res.status(400).json({ error: 'Mês ainda não concluído' });
  }

  try {
    const eqRes = await fetch(`${SUPABASE_URL}/rest/v1/equipamentos?mac=eq.${encodeURIComponent(mac)}&select=*`, { headers: sbHeaders });
    if (!eqRes.ok) return res.status(502).json({ error: 'Falha ao consultar equipamento' });
    const eqArr = await eqRes.json();
    const eq = Array.isArray(eqArr) ? eqArr[0] : null;
    if (!eq) return res.status(404).json({ error: 'Equipamento não encontrado' });

    const dtInicio = new Date(anoNum, mesNum - 1, 1, 0, 0, 0).getTime();
    const dtFim = new Date(anoNum, mesNum, 0, 23, 59, 59, 999).getTime();
    const cols = 'mac,temp,hum,ts,justificativa,conferido,conferido_por,conferido_ts,justificativa_usuario';
    const histRes = await fetch(`${SUPABASE_URL}/rest/v1/historico?mac=eq.${encodeURIComponent(mac)}&ts=gte.${dtInicio}&ts=lte.${dtFim}&select=${cols}&limit=10000`, { headers: sbHeaders });
    if (!histRes.ok) return res.status(502).json({ error: 'Falha ao consultar histórico' });
    const historico = await histRes.json();

    let unidade = {};
    if (eq.unidade_id) {
      const uRes = await fetch(`${SUPABASE_URL}/rest/v1/unidades?id=eq.${eq.unidade_id}&select=*`, { headers: sbHeaders });
      if (uRes.ok) {
        const uArr = await uRes.json();
        unidade = Array.isArray(uArr) ? uArr[0] || {} : {};
      }
    }

    const mesAnoStr = `${String(mesNum).padStart(2, '0')}/${anoNum}`;
    const assRes = await fetch(`${SUPABASE_URL}/rest/v1/assinaturas_mensais?mac=eq.${encodeURIComponent(mac)}&mes_ano=eq.${encodeURIComponent(mesAnoStr)}&select=*`, { headers: sbHeaders });
    const assArr = assRes.ok ? await assRes.json() : [];
    const assinatura = Array.isArray(assArr) ? assArr[0] : null;

    const cfgMin = eq?.range_especifico?.temp_min;
    const cfgMax = eq?.range_especifico?.temp_max;
    let minSegura = Number(cfgMin);
    let maxSegura = Number(cfgMax);
    if (isNaN(minSegura)) minSegura = 15.0;
    if (isNaN(maxSegura)) maxSegura = 25.0;
    const minRef = Math.min(minSegura, maxSegura);
    const maxRef = Math.max(minSegura, maxSegura);

    const modelosSemUmidade = ['T SONDA', 'Padrão Sonda'];
    const temUmidade = !modelosSemUmidade.includes(eq.modelo);

    const diasNoMes = new Date(anoNum, mesNum, 0).getDate();
    const leiturasPorDia = {};
    for (let d = 1; d <= diasNoMes; d++) leiturasPorDia[d] = [];
    (historico || []).forEach(h => {
      const dt = new Date(Number(h.ts));
      const dia = dt.getDate();
      if (leiturasPorDia[dia]) leiturasPorDia[dia].push(h);
    });

    const obterSnapshot = (leiturasDia, horaAlvo, minHora, maxHora) => {
      if (!leiturasDia || !leiturasDia.length) return null;
      const doTurno = leiturasDia.filter(d => {
        const h = hourInTz(Number(d.ts));
        return h >= minHora && h <= maxHora;
      });
      if (!doTurno.length) return null;
      let melhor = doTurno[0], menor = Infinity;
      doTurno.forEach(p => {
        const dt = new Date(Number(p.ts));
        const target = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), horaAlvo, 0, 0).getTime();
        const diff = Math.abs(Number(p.ts) - target);
        if (diff < menor) { menor = diff; melhor = p; }
      });
      const temps = doTurno.map(p => Number(p.temp || 0));
      const hums = doTurno.map(p => Number(p.hum || 0));
      return {
        ponto: melhor,
        min: Math.min(...temps).toFixed(1),
        max: Math.max(...temps).toFixed(1),
        avgHum: temUmidade ? (hums.reduce((a, b) => a + b, 0) / hums.length).toFixed(0) + '%' : '--',
      };
    };

    const obterSnapshotPosAcao = (leiturasDia) => {
      if (!leiturasDia || leiturasDia.length === 0) return null;

      const pontoAcao = leiturasDia.find(d => {
        const just = String(d.justificativa || '').trim();
        const temJust = just && just !== '--' && just !== 'Sem justificativa' && just !== '—';
        const conferido = Boolean(d.conferido) || d.conferido === true || d.conferido === 1;
        const resp = d.justificativa_usuario || d.conferido_por || '';
        return (conferido || temJust) && resp && resp !== 'Operador' && resp !== '';
      });

      if (!pontoAcao) return null;

      const tsAcao = Number(pontoAcao.ts);
      const respAcao = pontoAcao.justificativa_usuario || pontoAcao.conferido_por;
      if (!respAcao || respAcao === 'Operador') return null;

      const targetTsPos = tsAcao + (60 * 60 * 1000);
      const leiturasApos = leiturasDia.filter(d => Number(d.ts) > tsAcao).sort((a, b) => Number(a.ts) - Number(b.ts));
      if (leiturasApos.length === 0) return null;

      let menorDiff = Infinity;
      let pontoPos = leiturasApos[0];
      leiturasApos.forEach(p => {
        const diff = Math.abs(Number(p.ts) - targetTsPos);
        if (diff < menorDiff) { menorDiff = diff; pontoPos = p; }
      });

      const tempPos = Number(pontoPos.temp);
      if (tempPos < minRef || tempPos > maxRef) return null;

      const horaStr = fmtHour(Number(pontoPos.ts));
      const atualStr = tempPos.toFixed(1);
      const temps = leiturasDia.map(p => Number(p.temp || 0));
      const minDia = temps.length > 0 ? Math.min(...temps).toFixed(1) : atualStr;
      const maxDia = temps.length > 0 ? Math.max(...temps).toFixed(1) : atualStr;

      return { hora: horaStr, atual: atualStr, min: minDia, max: maxDia, resp: respAcao };
    };

    const renderPosAcao = (snap) => {
      if (!snap) return '<td>--</td><td>--</td><td>--</td><td>--</td><td>--</td>';
      return `
        <td>${escapeHtml(snap.hora)}</td>
        <td><b>${escapeHtml(snap.atual)}°</b></td>
        <td>${escapeHtml(snap.min)}°</td>
        <td>${escapeHtml(snap.max)}°</td>
        <td style="font-size:6.5px;font-weight:bold;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(snap.resp)}</td>
      `;
    };

    const str1 = `${String(t1).padStart(2, '0')}:00`;
    const str2 = `${String(t2).padStart(2, '0')}:00`;
    const str3 = `${String(t3).padStart(2, '0')}:00`;

    let linhas = '';
    let ok1 = 0, des1 = 0, ok2 = 0, des2 = 0, ok3 = 0, des3 = 0;
    const obsLista = [];

    for (let day = 1; day <= diasNoMes; day++) {
      const leiturasDoDia = leiturasPorDia[day] || [];
      const snap1 = obterSnapshot(leiturasDoDia, t1, Math.max(0, t1 - 4), Math.min(23, t1 + 3));
      const snap2 = obterSnapshot(leiturasDoDia, t2, Math.max(0, t2 - 4), Math.min(23, t2 + 3));
      const snap3 = obterSnapshot(leiturasDoDia, t3, Math.max(0, t3 - 4), Math.min(23, t3 + 3));

      [snap1, snap2, snap3].forEach(snap => {
        if (snap?.ponto?.justificativa) {
          const just = String(snap.ponto.justificativa).trim();
          const codeMatch = just.match(/^AC-\d{2}/);
          const isAC08 = /^AC-08/.test(just);
          const display = isAC08 ? (just.length > 50 ? just.slice(0, 50) + '…' : just) : (codeMatch ? codeMatch[0] : (just.length > 50 ? just.slice(0, 50) + '…' : just));
          const respNome = snap.ponto.justificativa_usuario || snap.ponto.conferido_por || 'Operador';
          obsLista.push(`Dia ${day}: ${display} (${respNome})`);
        }
      });

      const renderShift = (snap, counters) => {
        if (!snap || !snap.ponto) {
          const n = temUmidade ? 7 : 6;
          return Array(n).fill('<td>--</td>').join('');
        }
        const p = snap.ponto;
        const horaStr = fmtHour(Number(p.ts));
        const atualStr = Number(p.temp).toFixed(1);
        const isDesvio = p.temp < minRef || p.temp > maxRef;
        if (isDesvio) counters.des++; else counters.ok++;
        const color = isDesvio ? 'color:#dc2626;font-weight:bold;' : 'color:#0f172a;';

        let justText = p.justificativa || '';
        let acCodeMatch = justText.match(/(AC-\d{2})/i);
        let displayStatus = acCodeMatch ? acCodeMatch[1].toUpperCase() : (justText ? 'AC-08' : 'DESVIO');

        const status = isDesvio ? `<span style="color:#dc2626;font-weight:bold;">${escapeHtml(displayStatus)}</span>` : `<span style="color:#059669;font-weight:bold;">CONFORME</span>`;
        const urTd = temUmidade ? `<td>${escapeHtml(snap.avgHum)}</td>` : '';
        const respStr = escapeHtml(p.conferido_por || p.justificativa_usuario || '--');
        return `
          <td>${escapeHtml(horaStr)}</td><td style="${color}"><b>${escapeHtml(atualStr)}°</b></td><td>${escapeHtml(snap.min)}°</td><td>${escapeHtml(snap.max)}°</td>${urTd}
          <td style="font-size:6.5px;font-weight:bold;text-transform:uppercase;">${respStr}</td>
          <td style="font-size:7.5px;font-weight:bold;text-align:center;">${status}</td>`;
      };

      const c1 = { ok: 0, des: 0 }, c2 = { ok: 0, des: 0 }, c3 = { ok: 0, des: 0 };
      const r1 = renderShift(snap1, c1), r2 = renderShift(snap2, c2), r3 = renderShift(snap3, c3);
      ok1 += c1.ok; des1 += c1.des; ok2 += c2.ok; des2 += c2.des; ok3 += c3.ok; des3 += c3.des;

      const snapPos = obterSnapshotPosAcao(leiturasDoDia);

      linhas += `<tr style="border-bottom:1px solid #cbd5e1;text-align:center;font-size:8px;">
        <td style="font-weight:bold;background:#f8fafc;border-right:1px solid #cbd5e1;padding:2px 1px;">${day}</td>${r1}${r2}${r3}${renderPosAcao(snapPos)}</tr>`;
    }

    const pct = (ok, des) => { const t = ok + des; return t ? ((ok / t) * 100).toFixed(1) + '%' : '--'; };

    const obsTextoFinal = obsLista.length > 0 ? obsLista.join(' | ') : 'Registros de telemetria digital automatizada monitorados em tempo real pela plataforma 4MALL.';
    const colSpanShift = temUmidade ? 7 : 6;
    const urThHeader = temUmidade ? `<th style="width:1.5%;background:#dbeafe;color:#1e3a8a;border:1px solid #000;">%U.R</th>` : '';

    const logoUrl = `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}/LOGO%20TOP%20BAR.png`;
    const safeAssUrl = safeUrl(assinatura_url);
    const safeAssImg = safeUrl(assinatura?.assinatura_url);

    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
    <title>TRACKER CT ${escapeHtml(mesAnoStr)}</title>
    <style>
      @page { size: A4 landscape; margin: 1.5mm; }
      body { font-family: Arial, sans-serif; color: #0f172a; margin:0; padding:0; background:white; -webkit-print-color-adjust: exact; }
      table.box-title { width:100%; border:2px solid #000; border-collapse:collapse; font-size:9px; margin-bottom:0; }
      table.box-title td { border-right:1px solid #000; padding:3px 6px; }
      table.box-meta { width:100%; border:2px solid #000; border-top:none; border-collapse:collapse; font-size:8px; margin-bottom:3px; }
      table.box-meta td { border:1px solid #000; padding:3px 5px; vertical-align:top; }
      table.req-table { table-layout:fixed; width:100%; border-collapse:collapse; border:2px solid #000; font-size:7px; }
      table.req-table th { border:1px solid #000; background:#e2e8f0; color:#000; padding:2px 1px; font-size:6px; text-transform:uppercase; }
      table.req-table td { border:1px solid #94a3b8; padding:1.5px 1px; overflow:hidden; }
      .obs-box { border:2px solid #000; border-top:none; padding:4px 6px; font-size:8px; }
      .legend-box { border:2px solid #000; border-top:none; padding:4px 6px; font-size:7.5px; line-height:1.2; }
      .sig-box { border:2px solid #000; border-top:none; padding:4px 8px; font-size:8px; display:flex; justify-content:space-between; align-items:flex-end; }
      .footer { font-size:8px; color:#475569; margin-top:4px; text-align:center; }
    </style></head><body>
    <table class="box-title"><tr>
      <td style="width:110px;text-align:center;vertical-align:middle;padding:6px;"><img src="${escapeHtml(logoUrl)}" style="max-height:38px;object-fit:contain;"></td>
      <td style="text-align:center;vertical-align:middle;font-weight:800;font-size:11.5px;text-transform:uppercase;padding:6px 10px;letter-spacing:0.5px;">REGISTRO MENSAL DE MONITORAMENTO CONTÍNUO DE TEMPERATURA E UMIDADE</td>
    </tr></table>
    <table class="box-meta"><tr>
      <td style="width:26%;"><b>Cliente / Unidade:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(unidade.nome_unidade || '---')}</span></td>
      <td style="width:16%;"><b>CNPJ:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(unidade.cnpj || '---')}</span></td>
      <td style="width:20%;"><b>Setor:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(eq.setor_nome || 'Geral')}</span></td>
      <td style="width:20%;"><b>Local:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(eq.local_instalacao || 'Não informado')}</span></td>
      <td style="width:18%;"><b>Tipo:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(eq.tipo || 'TERMÔMETRO')}</span></td>
    </tr><tr>
      <td><b>Etiqueta:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(eq.nome || 'AMBIENTE')}</span></td>
      <td><b>Nº Série:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(eq.numero_serie || mac)}</span></td>
      <td><b>Faixa:</b><br><span style="font-size:9px;font-weight:bold;">${minSegura.toFixed(1)}°C a ${maxSegura.toFixed(1)}°C</span></td>
      <td colspan="2"><b>Calibração:</b><br><span style="font-size:9px;font-weight:bold;">${escapeHtml(eq.data_venc_cal ? new Date(eq.data_venc_cal).toLocaleDateString('pt-BR') : mesAnoStr)}</span></td>
    </tr></table>
    <table class="req-table" style="margin-top:2px;"><thead>
      <tr style="background:#1e3a8a;color:#fff;">
        <th style="width:2.0%;background:#1e3a8a;color:#fff;border:1px solid #000;"># DIA</th>
        <th colspan="${colSpanShift}" style="width:23.5%;background:#1e3a8a;color:#fff;border:1px solid #000;">1º PERÍODO (${str1})</th>
        <th colspan="${colSpanShift}" style="width:23.5%;background:#1e3a8a;color:#fff;border:1px solid #000;">2º PERÍODO (${str2})</th>
        <th colspan="${colSpanShift}" style="width:23.5%;background:#1e3a8a;color://fff;border:1px solid #000;">3º PERÍODO (${str3})</th>
        <th colspan="5" style="width:23.5%;background:#1e3a8a;color:#fff;border:1px solid #000;">Leitura após ação corretiva</th>
      </tr>
      <tr style="background:#dbeafe;color:#1e3a8a;font-size:5.5px;font-weight:bold;">
        <th style="background:#dbeafe;color:#1e3a8a;border:1px solid #000;">DIA</th>
        <th style="width:1.8%;">HORA</th><th style="width:2.1%;">ATUAL</th><th style="width:1.8%;">MÍN.</th><th style="width:1.8%;">MÁX.</th>${urThHeader}<th style="width:6.0%;">RESP.</th><th style="width:8.5%;">STATUS</th>
        <th style="width:1.8%;">HORA</th><th style="width:2.1%;">ATUAL</th><th style="width:1.8%;">MÍN.</th><th style="width:1.8%;">MÁX.</th>${urThHeader}<th style="width:6.0%;">RESP.</th><th style="width:8.5%;">STATUS</th>
        <th style="width:1.8%;">HORA</th><th style="width:2.1%;">ATUAL</th><th style="width:1.8%;">MÍN.</th><th style="width:1.8%;">MÁX.</th>${urThHeader}<th style="width:6.0%;">RESP.</th><th style="width:8.5%;">STATUS</th>
        <th style="width:3.0%;">HORA</th><th style="width:3.5%;">ATUAL</th><th style="width:3.0%;">MÍN.</th><th style="width:3.0%;">MÁX.</th><th style="width:11.0%;">Responsável</th>
      </tr>
    </thead><tbody>${linhas}</tbody></table>
    <div class="legend-box">
      <b>LEGENDA DE JUSTIFICATIVAS:</b><br>
      <b>AC-01</b> Abertura Prolongada de Porta; <b>AC-02</b> Ciclo de Degelo Automático; <b>AC-03</b> Abastecimento / Carga de Insumos; <b>AC-04</b> Queda de Energia; <b>AC-05</b> Manutenção / Calibração; <b>AC-06</b> Oscilação Compressor; <b>AC-07</b> Acondicionamento Prévio; <b>AC-08</b> Outros (Descritivo).
    </div>
    <div class="obs-box">
      <b>REGISTRO DE OCORRÊNCIAS, AÇÕES CORRETIVAS E ANÁLISE CRÍTICA DO IMPACTO:</b><br>${escapeHtml(obsTextoFinal)}<br>
      <span style="font-size:7.5px;color:#0f172a;margin-top:2px;display:block;font-weight:500;">* <i>Avaliação de Impacto:</i> Todos os desvios de temperatura foram investigados quanto ao impacto em amostras, reagentes e kits. Ações corretivas aplicadas com verificação pós-ação.</span>
    </div>
    <div class="sig-box" style="display:flex;justify-content:space-between;border:2px solid #000;border-top:none;padding:4px 8px;font-size:8px;background:#fff;">
      <div style="width:48%;border-right:1px solid #cbd5e1;padding-right:10px;line-height:1.3;">
        <b>Responsável:</b> ${escapeHtml(user_nome || 'Não identificado')}<br>
        <b>Cargo:</b> ${escapeHtml(user_cargo || 'Não informado')}<br>
        <b>Setor:</b> ${escapeHtml(user_setor || 'Não informado')}<br>
        <b>Data:</b> ${escapeHtml(new Date().toLocaleDateString('pt-BR'))}<br>
        <div style="margin-top:8px;text-align:center;">
          ${safeAssUrl ? `<img src="${escapeHtml(safeAssUrl)}" style="max-height:30px;max-width:160px;object-fit:contain;margin:0 auto -4px auto;display:block;">` : '<div style="height:30px;"></div>'}
          <div style="border-top:1px solid #000;width:75%;margin:0 auto;padding-top:2px;font-weight:bold;text-transform:uppercase;font-size:7px;">Assinatura do Responsável</div>
        </div>
      </div>
      <div style="width:48%;padding-left:10px;line-height:1.3;">
        <b>Coordenador Técnico / Responsável:</b><br>
        ${assinatura ? `
          <b>Nome:</b> ${escapeHtml(assinatura.user_nome)}<br>
          <b>Cargo:</b> ${escapeHtml(assinatura.user_cargo || 'Coordenador')}<br>
          <b>Setor:</b> ${escapeHtml(assinatura.user_setor || '--')}<br>
          <b>Data da Validação:</b> ${escapeHtml(new Date(Number(assinatura.signed_at)).toLocaleDateString('pt-BR'))}<br>
          <div style="margin-top:8px;text-align:center;">
            <img src="${escapeHtml(safeAssImg)}" style="max-height:30px;max-width:160px;object-fit:contain;margin:0 auto -4px auto;dev:block;">
            <div style="border-top:1px solid #000;width:75%;margin:0 auto;padding-top:2px;font-weight:bold;text-transform:uppercase;font-size:7px;">Assinatura do Coordenador</div>
          </div>
        ` : `
          <div style="height:12px;"></div>
          <div style="margin-top:25px;text-align:center;">
            <div style="border-top:1px solid #000;width:75%;margin:0 auto;padding-top:2px;font-weight:bold;text-transform:uppercase;font-size:7px;">[Aguardando Assinatura do Coordenador]</div>
          </div>
        `}
      </div>
    </div>
    <div class="footer">Gerado em ${escapeHtml(new Date().toLocaleString('pt-BR'))} — Página 1</div>
    <script>window.addEventListener('load',()=>{setTimeout(()=>{window.print();},300);});</script>
    </body></html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(html);
