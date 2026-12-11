// supabase/functions/kkm-receiver/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  // O Gateway KKM não precisa de CORS, mas deixamos para debug
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { "Access-Control-Allow-Origin": "*" } })

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '' // Chave mestre interna e protegida
    )

    const body = await req.json()

    if (body.msg === 'advData' && Array.isArray(body.obj)) {
      // Ajuste de fuso horário São Paulo
      const tsMilissegundos = Date.now() - (3 * 60 * 60 * 1000);

      for (const item of body.obj) {
        // Filtra apenas sensores de Temp/Hum oficiais (Tipo 1)
        if (item.tipo === 1 || item.type === 1) {
          const mac = item.dmac.toUpperCase();
          const temp = item.temp;
          const hum = item.umidade || item.humidity || item.humidty || 0;
          const batt = item.vbatt || item.battery || 3000;
          const time = item.hora || item.time || new Date().toISOString();

          // AÇÃO 1: Alimenta o Dashboard em Realtime
          await supabase.from('historico').insert([{
            mac: mac,
            temp: temp,
            hum: hum,
            batt: batt,
            ts: tsMilissegundos
          }]);

          // AÇÃO 2: Salva na Auditoria (Sua Planilha)
          await supabase.from('leituras_tags').insert([{
            gateway_mac: body.gmac,
            device_mac: mac,
            adv_type: 1,
            temp: temp,
            humidity: hum,
            battery_mv: batt,
            rssi: item.rssi,
            sensor_timestamp: time
          }]);
        }
      }
    }

    // RESPOSTA 200 OK QUE O GATEWAY EXIGE PARA FICAR AZUL
    return new Response(JSON.stringify({ code: 0, msg: "ok" }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    })

  } catch (error) {
    console.error("Erro na Edge Function:", error.message);
    return new Response(JSON.stringify({ code: 0, msg: "ok", err: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 200, // Retornamos 200 para o Gateway não entrar em loop
    })
  }
})
