import { useState } from 'react';
import { Layout } from './components/Layout';
import { useStore } from './lib/store';
import type { TabId } from './lib/types';
import { Acesso } from './pages/Acesso';
import { Ajustes } from './pages/Ajustes';
import { Comparador } from './pages/Comparador';
import { Dashboard } from './pages/Dashboard';
import { Historico } from './pages/Historico';
import { Inicio } from './pages/Inicio';
import { Operacoes } from './pages/Operacoes';
import { Relatorio } from './pages/Relatorio';

export default function App() {
  const {
    carregando, precisaEscolherInicio, iniciarGestao, carregarDemonstracao,
    modo, erroSync, usuario, entrar, cadastrar, temDadosLocais, importarDadosLocais,
  } = useStore();
  const [tab, setTab] = useState<TabId>('dashboard');

  if (carregando) return <div className="loading-screen"><span className="brand-symbol">GP</span><span>Preparando sua gestão…</span></div>;
  if (modo === 'supabase' && !usuario) return <Acesso onEntrar={entrar} onCadastrar={cadastrar} erroInicial={erroSync} />;
  if (precisaEscolherInicio) {
    return <Inicio modo={modo} erroSync={erroSync} temDadosLocais={temDadosLocais} onImportarDadosLocais={importarDadosLocais} onComecarDoZero={iniciarGestao} onCarregarDemo={carregarDemonstracao} />;
  }

  const conteudo = {
    dashboard: <Dashboard />, operacoes: <Operacoes />, historico: <Historico />,
    comparador: <Comparador />, relatorio: <Relatorio />, ajustes: <Ajustes />,
  }[tab];
  return <Layout tab={tab} setTab={setTab}>{conteudo}</Layout>;
}
