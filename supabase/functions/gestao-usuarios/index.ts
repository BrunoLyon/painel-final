import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req) => {
  // Responde imediatamente a requisições de pré-venda (Preflight)
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const { action, userData } = await req.json()

    // --- AÇÃO: CRIAR USUÁRIO ---
    if (action === 'create') {
      const { data: authUser, error: authError } = await supabaseClient.auth.admin.createUser({
        email: userData.email,
        password: userData.password || 'Mudar@123',
        email_confirm: true
      })

      let finalUserId = authUser?.user?.id;

      if (authError) {
        if (authError.message.includes("already registered") || authError.status === 422) {
          const { data: { users } } = await supabaseClient.auth.admin.listUsers();
          const existing = users.find(u => u.email === userData.email);
          if (existing) finalUserId = existing.id;
          else throw authError;
        } else {
          throw authError;
        }
      }

      const { error: dbError } = await supabaseClient
        .from('usuarios')
        .upsert({
          id: finalUserId,
          email: userData.email,
          nome: userData.nome,
          nivel: userData.nivel,
          unidade_id: (userData.unidade_id && userData.unidade_id !== "") ? userData.unidade_id : null
        }, { onConflict: 'id' })

      if (dbError) throw dbError
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      })
    }

    // --- AÇÃO: ATUALIZAR SENHA ---
    if (action === 'update-password') {
      if (!userData.userId || !userData.newPassword) {
        throw new Error("ID do usuário ou senha não informados.");
      }

      const { error: authError } = await supabaseClient.auth.admin.updateUserById(
        userData.userId,
        { password: userData.newPassword }
      )

      if (authError) throw authError

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      })
    }

    throw new Error("Ação inválida ou não suportada.");

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
