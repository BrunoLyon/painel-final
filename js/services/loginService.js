// js/services/loginService.js - Motor v2026.FINAL (Limpo + Supabase Auth)
import { supabase } from '../supabase-config.js';
import { DataService } from '../api.js';

export const LoginService = {
    async logar(email, senha) {
        // Reduzimos a pausa técnica de 3.5s para apenas 300ms (Apenas para garantir o Handshake em SP)
        await new Promise(res => setTimeout(res, 300));

        const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;

        let perfil = null;
        const res1 = await supabase
            .from('usuarios')
            .select('id, email, nome, nivel, unidade_id, unidades_ids, setores_ids, assinatura_url, cargo, setor, unidades(nome_unidade)')
            .eq('id', data.user.id)
            .maybeSingle();

        if (res1.error) {
            const res2 = await supabase
                .from('usuarios')
                .select('id, email, nome, nivel, unidade_id, unidades_ids, setores_ids, assinatura_url, unidades(nome_unidade)')
                .eq('id', data.user.id)
                .maybeSingle();
            if (res2.error) throw res2.error;
            perfil = res2.data;
        } else {
            perfil = res1.data;
        }

        const usuarioCompleto = {
            ...perfil,
            unidade_nome: perfil.unidades?.nome_unidade || null,
            token: data.session.access_token
        };
        localStorage.setItem('usuarioLogado', JSON.stringify(usuarioCompleto));

        // Reseta o cache de metadados para garantir que o novo usuário veja apenas seus dados
        DataService._unidades = null;
        DataService._setores = null;
        DataService._ranges = null;

        return usuarioCompleto;
    },

    async verificarSessao() {
        try {
            const { data: { session }, error } = await supabase.auth.getSession();

            if (error || !session) {
                console.warn("Sessão inválida ou expirada, limpando rastro...");
                this.deslogarSilencioso();
                return null;
            }

            // BUSCA PERFIL ATUALIZADO NO BANCO (Garante que edições de unidades_ids pelo Master entram na hora)
            let perfil = null;
            const res1 = await supabase
                .from('usuarios')
                .select('id, email, nome, nivel, unidade_id, unidades_ids, setores_ids, assinatura_url, cargo, setor, unidades(nome_unidade)')
                .eq('id', session.user.id)
                .maybeSingle();

            if (res1.error) {
                const res2 = await supabase
                    .from('usuarios')
                    .select('id, email, nome, nivel, unidade_id, unidades_ids, setores_ids, assinatura_url, unidades(nome_unidade)')
                    .eq('id', session.user.id)
                    .maybeSingle();
                perfil = res2.data;
            } else {
                perfil = res1.data;
            }

            if (perfil) {
                const usuarioCompleto = {
                    ...perfil,
                    unidade_nome: perfil.unidades?.nome_unidade || null,
                    token: session.access_token
                };
                localStorage.setItem('usuarioLogado', JSON.stringify(usuarioCompleto));
                return usuarioCompleto;
            }
            return null;
        } catch (e) {
            this.deslogarSilencioso();
            return null;
        }
    },

    async deslogarSilencioso() {
        try { await supabase.auth.signOut(); } catch(e) {}
        localStorage.removeItem('usuarioLogado');
        sessionStorage.removeItem('usuarioLogado');

        // Limpa o cache interno da API
        DataService._unidades = null;
        DataService._setores = null;
        DataService._ranges = null;

        // Limpa chaves específicas do Supabase que travam o login
        Object.keys(localStorage).forEach(key => {
            if (key.startsWith('sb-') || key.includes('supabase.auth.token')) {
                localStorage.removeItem(key);
            }
        });
    },

    async deslogar() {
        await this.deslogarSilencioso();
        window.location.hash = '';

        // Se deslogou do mobile, usa a tela de suporte do mobile.html
        if (window.location.href.includes('mobile')) {
            window.location.href = 'login.html?redirect=mobile.html';
        } else {
            // No PC, volta sempre para a tela oficial cinza clara (index.html)
            window.location.href = 'index.html';
        }
    }
};
