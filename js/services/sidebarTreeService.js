// js/services/sidebarTreeService.js - Sidebar com Filtro de Permissão v2026.FINAL
import { DataService } from '../api.js';
import { supabase } from '../supabase-config.js';

let sidebarChannel = null;
let heartbeat = null;
const expandedFolders = new Set(); // Mantém o estado das pastas abertas entre renderizações

export async function initSidebarTree() {
    const container = document.getElementById('treeViewContainer');
    if (!container) return;

    if (sidebarChannel) { supabase.removeChannel(sidebarChannel); sidebarChannel = null; }
    if (heartbeat) clearInterval(heartbeat);

    const render = async () => {
        try {
            const uStr = localStorage.getItem('usuarioLogado') || sessionStorage.getItem('usuarioLogado');
            const user = uStr ? JSON.parse(uStr) : null;
            const nivel = (user?.nivel || '').toLowerCase();

            const [unidades, tags] = await Promise.all([
                DataService.buscarUnidades(),
                DataService.buscarPainelCompleto()
            ]);

            container.innerHTML = '';
            const agora = Date.now();
            const LIMITE = 16 * 60 * 1000; // Padronizado com os 16 min do Dashboard

            unidades.forEach(uni => {
                const tagsDaUni = tags.filter(t => t.unidade_id === uni.id);
                container.appendChild(criarPasta(uni.nome_unidade, tagsDaUni, agora, LIMITE));
            });

            // Se for Master, mostra as tags avulsas (Sem Unidade)
            if (nivel === 'master') {
                const avulsos = tags.filter(t => !t.unidade_id);
                if (avulsos.length > 0) {
                    container.appendChild(criarPasta('Não Categorizados', avulsos, agora, LIMITE, true));
                }
            }
        } catch (e) { console.error("Erro render sidebar:", e); }
    };

    await render();

    sidebarChannel = DataService.ouvirTudo((payload) => {
        // Se houver qualquer mudança em Equipamentos, Unidades ou Setores, recarrega a árvore
        if (payload.type === 'CONFIG' || payload.type === 'UNIT' || payload.type === 'SECTOR') {
            render();
        }
    });

    heartbeat = setInterval(render, 30000);
}

function criarPasta(nome, tags, agora, limite, isGray = false) {
    const div = document.createElement('div');
    div.className = "mb-1";

    const isExpanded = expandedFolders.has(nome);

    div.innerHTML = `
        <div class="flex items-center justify-between p-2 hover:bg-slate-100 rounded-lg cursor-pointer transition group folder-header">
            <div class="flex items-center space-x-2">
                <i class="fa-solid fa-chevron-right text-[8px] text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''} chevron-icon"></i>
                <i class="fa-solid fa-hospital ${isGray ? 'text-slate-300' : 'text-blue-500'} text-[10px]"></i>
                <span class="text-[11px] font-black text-slate-600 uppercase tracking-tighter">${nome}</span>
            </div>
            <span class="text-[9px] bg-slate-200 text-black px-1.5 py-0.5 rounded font-black">${tags.length}</span>
        </div>
        <div class="ml-4 pl-3 border-l border-slate-100 mt-1 space-y-0.5 folder-content ${isExpanded ? '' : 'hidden'}">
            ${tags.map(t => {
                const isOnline = t.ts > 0 && (agora - t.ts <= limite);
                return `
                <div class="text-[10px] text-slate-500 hover:text-blue-600 cursor-pointer py-1 flex items-center gap-2 transition tag-link" data-mac="${t.mac}">
                    <div class="w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-red-400'}"></div>
                    <span class="truncate font-medium">${t.nome_exibicao}</span>
                </div>
            `}).join('')}
        </div>
    `;

    // Navegação otimizada no mobile
    div.querySelectorAll('.tag-link').forEach(link => {
        link.onclick = (e) => {
            const mac = e.currentTarget.dataset.mac;
            window.location.hash = `#/equipamento-detalhe/${mac}`;

            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (window.innerWidth < 768 && sidebar && overlay) {
                sidebar.classList.add('-translate-x-full');
                overlay.classList.add('hidden');
            }
        };
    });

    const header = div.querySelector('.folder-header');
    const content = div.querySelector('.folder-content');
    const chevron = div.querySelector('.chevron-icon');

    header.onclick = () => {
        const isHidden = content.classList.toggle('hidden');
        if (isHidden) {
            chevron.classList.remove('rotate-90');
            expandedFolders.delete(nome);
        } else {
            chevron.classList.add('rotate-90');
            expandedFolders.add(nome);
        }
    };

    return div;
}
