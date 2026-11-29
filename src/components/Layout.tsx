import React, { useEffect } from 'react';
import {
  Activity, ArrowLeftRight, BarChart3, Cloud, CloudOff, History, LogOut,
  LayoutDashboard, Settings, Wallet, TrendingUp,
} from 'lucide-react';
import type { TabId } from '../lib/types';
import { useStore } from '../lib/store';

const ITENS: { id: TabId; label: string; icone: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Visão geral', icone: <LayoutDashboard size={18} /> },
  { id: 'operacoes', label: 'Operações', icone: <Wallet size={18} /> },
  { id: 'historico', label: 'Histórico', icone: <History size={18} /> },
  { id: 'comparador', label: 'Comparador', icone: <ArrowLeftRight size={18} /> },
  { id: 'relatorio', label: 'Relatórios', icone: <BarChart3 size={18} /> },
  { id: 'ajustes', label: 'Ajustes', icone: <Settings size={18} /> },
];

export function Layout({
  tab, setTab, children,
}: {
  tab: TabId; setTab: (t: TabId) => void; children: React.ReactNode;
}) {
  const { dados, modo, erroSync, usuario, sair } = useStore();
  const nome = dados.gestao.nome || 'Minha gestão';

  useEffect(() => {
    const navegar = (event: Event) => {
      const destino = (event as CustomEvent<unknown>).detail;
      if (typeof destino === 'string' && ITENS.some((item) => item.id === destino)) setTab(destino as TabId);
    };
    window.addEventListener('gestao:navigate', navegar);
    return () => window.removeEventListener('gestao:navigate', navegar);
  }, [setTab]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand-lockup" onClick={() => setTab('dashboard')} aria-label="Gestão PRO — início">
          <span className="brand-symbol"><TrendingUp size={20} strokeWidth={2.5} /></span>
          <span className="brand-name">gestão<span>pro</span></span>
        </button>

        <div className="sidebar-label">MENU PRINCIPAL</div>
        <nav className="side-nav" aria-label="Navegação principal">
          {ITENS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`side-link ${tab === item.id ? 'active' : ''}`}
              aria-current={tab === item.id ? 'page' : undefined}
            >
              <span className="side-link-icon">{item.icone}</span>
              <span>{item.label}</span>
              {item.id === 'dashboard' && tab === item.id && <span className="nav-current-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="side-account">
          <div className="account-avatar"><Activity size={17} /></div>
          <div className="account-copy">
            <span className="account-caption">GESTÃO ATIVA</span>
            <strong title={nome}>{nome}</strong>
          </div>
          <span className={`connection-dot ${erroSync ? 'has-error' : ''}`} title={erroSync || (modo === 'supabase' ? 'Sincronizado na nuvem' : 'Salvo neste dispositivo')} />
        </div>
        <div className="sidebar-footnote">
          {modo === 'supabase' ? <Cloud size={14} /> : <CloudOff size={14} />}
          <span>{modo === 'supabase' ? 'Sincronização ativa' : 'Salvo neste dispositivo'}</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-symbol"><TrendingUp size={18} strokeWidth={2.5} /></span>
            <span className="brand-name">gestão<span>pro</span></span>
          </div>
          <div className="topbar-context">
            <span className="context-mark" />
            <span>{nome}</span>
          </div>
          <div className="topbar-right">
            {erroSync && <span className="sync-error">Falha na sincronização</span>}
            <span className="topbar-status"><span className={`connection-dot ${erroSync ? 'has-error' : ''}`} />{modo === 'supabase' ? 'Online' : 'Modo local'}</span>
            <div className="topbar-avatar" title={usuario?.email || 'Gestão PRO'}>{usuario?.email?.slice(0, 1).toUpperCase() || 'GP'}</div>
            {usuario && <button className="auth-signout" title="Sair da conta" aria-label="Sair da conta" onClick={() => { void sair().catch((e: unknown) => window.alert(e instanceof Error ? e.message : 'Não foi possível sair.')); }}><LogOut size={16} /></button>}
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {ITENS.map((item) => (
          <button key={item.id} onClick={() => setTab(item.id)} className={`mobile-nav-link ${tab === item.id ? 'active' : ''}`} aria-label={item.label}>
            {item.icone}<span>{item.label === 'Visão geral' ? 'Início' : item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
