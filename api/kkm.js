// api/kkm.js - Ponte de Alta Performance (Gateway -> Vercel -> Supabase)
export default async function handler(req, res) {
  // Responde OK para qualquer teste do Gateway (Aperto de mão azul)
  if (req.method === 'GET' || req.method === 'OPTIONS') {
    return res.status(200).json({ code: 0, msg: "ok", mode: "bridge_active" });
  }

  const body = req.body;
  console.log("📥 Recebido via Vercel:", body?.msg);

  try {
    // Empurra o dado para a Edge Function de SP (que já está configurada)
    const response = await fetch('https://zxyghzzyoisatlcjonoc.supabase.co/functions/v1/kkm-receiver', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    // Responde ao Gateway exatamente o que ele quer ouvir
    return res.status(200).json({ code: 0, msg: "ok" });
  } catch (error) {
    // Mesmo no erro, respondemos 200 para o Gateway não ficar vermelho
    return res.status(200).json({ code: 0, msg: "bridge_error", err: error.message });
  }
}
