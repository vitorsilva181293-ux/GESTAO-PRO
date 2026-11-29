import { useMemo, useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronRight, CirclePlus,
  Clock3, Minus, Plus, Sparkles, Target, TrendingDown, TrendingUp,
} from 'lucide-react';
import { MetaDoDia } from '../components/MetaDoDia';
import { RegistroForm } from '../components/RegistroForm';
import { GraficoRealProjetado } from '../components/Charts';
import { Badge, Botao, Card, Modal, Vazio } from '../components/ui';
import {
  bancaReal, distanciaParaMeta, distanciaParaStop, estatisticas, lucroTotal,
  nivelStop, roi, serieBanca, serieProjetada,
} from '../lib/calc';
import { formatBRL, formatDate, formatPercent, hojeISO } from '../lib/format';
import { useStore } from '../lib/store';

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

function dataHojeLabel() {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date());
}

export function Dashboard() {
  const { dados, prefs } = useStore();
  const { gestao, registros, operacoes } = dados;
  const [modalAberto, setModalAberto] = useState(false);
  const real = bancaReal(gestao, registros);
  const lucro = lucroTotal(registros);
  const stats = useMemo(() => estatisticas(gestao, registros), [gestao, registros]);
  const serie = useMemo(() => serieBanca(gestao, registros), [gestao, registros]);
  const projecao = useMemo(() => serieProjetada(gestao, registros), [gestao, registros]);
  const hoje = hojeISO();

  const atividade = useMemo(() => {
    const regs = registros.map((r) => ({
      id: r.id, data: r.data, texto: r.observacao || 'Resultado do dia',
      detalhe: 'Fechamento diário', valor: r.resultadoReal, tipo: 'registro' as const,
    }));
    const ops = operacoes.map((o) => ({
      id: o.id, data: o.data, texto: o.descricao || (o.tipo === 'saque' ? 'Saque' : 'Operação'),
      detalhe: o.tipo === 'saque' ? 'Retirada da banca' : 'Movimentação', valor: o.valor, tipo: o.tipo,
    }));
    return [...regs, ...ops].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5);
  }, [registros, operacoes]);

  const totalSaques = operacoes.filter((o) => o.tipo === 'saque').reduce((a, o) => a + Math.abs(o.valor), 0);
  const totalOperacoes = operacoes.filter((o) => o.tipo === 'operacao').reduce((a, o) => a + o.valor, 0);
  const resultadoHoje = registros.find((r) => r.data === hoje);
  const distanciaMeta = distanciaParaMeta(gestao, registros);
  const distanciaStop = distanciaParaStop(gestao, registros);

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow"><CalendarDays size={14} /> {dataHojeLabel()}</div>
          <h1>{saudacao()}, vamos acompanhar sua banca.</h1>
          <p>Uma visão clara do seu progresso e das movimentações da gestão.</p>
        </div>
        <Botao onClick={() => setModalAberto(true)}>
          <CirclePlus size={17} /> <span>Registrar resultado</span>
        </Botao>
      </div>

      <MetaDoDia />

      <section className="overview-section">
        <div className="section-heading">
          <div><h2>Resumo da banca</h2><p>Indicadores atualizados com seus resultados registrados.</p></div>
          <span className="updated-label"><span className="connection-dot" /> Atualizado agora</span>
        </div>
        <div className="stats-grid">
          <Card className="stat-panel">
            <div className="stat-topline"><span>Banca atual</span><span className="stat-icon mint"><WalletIcon /></span></div>
            <strong className="stat-value">{formatBRL(real, prefs.semCentavos)}</strong>
            <div className="stat-foot"><span className="stat-foot-main">{registros.length} dias registrados</span><span className="stat-neutral-pill"><CalendarDays size={12} /> período atual</span></div>
          </Card>
          <Card className="stat-panel">
            <div className="stat-topline"><span>Lucro acumulado</span><span className={`stat-icon ${lucro >= 0 ? 'mint' : 'rose'}`}>{lucro >= 0 ? <TrendingUp size={17} /> : <TrendingDown size={17} />}</span></div>
            <strong className={`stat-value ${lucro >= 0 ? 'text-positive' : 'text-negative'}`}>{formatBRL(lucro, prefs.semCentavos)}</strong>
            <div className="stat-foot"><span className="stat-foot-main">Desde o início da gestão</span><span className={`trend-pill ${lucro >= 0 ? 'positive' : 'negative'}`}>{formatPercent(roi(gestao, registros))} ROI</span></div>
          </Card>
          <Card className="stat-panel">
            <div className="stat-topline"><span>Falta para a meta</span><span className="stat-icon gold"><Target size={17} /></span></div>
            <strong className={`stat-value ${distanciaMeta <= 0 ? 'text-positive' : ''}`}>{formatBRL(Math.abs(distanciaMeta), prefs.semCentavos)}</strong>
            <div className="stat-foot"><span className="stat-foot-main">{distanciaMeta <= 0 ? 'Meta alcançada' : 'Até a banca necessária'}</span><span className="stat-neutral-pill">{distanciaMeta <= 0 ? 'Concluída' : 'Em andamento'}</span></div>
          </Card>
          <Card className="stat-panel">
            <div className="stat-topline"><span>Distância do stop</span><span className="stat-icon lavender"><ActivityIcon /></span></div>
            <strong className={`stat-value ${distanciaStop <= 0 ? 'text-negative' : ''}`}>{formatBRL(distanciaStop, prefs.semCentavos)}</strong>
            <div className="stat-foot"><span className="stat-foot-main">Nível de stop {formatBRL(nivelStop(gestao), prefs.semCentavos)}</span><span className="stat-neutral-pill">{distanciaStop <= 0 ? 'Stop atingido' : 'Proteção'}</span></div>
          </Card>
        </div>
      </section>

      <div className="dashboard-columns">
        <Card className="chart-panel">
          <div className="panel-heading">
            <div><div className="panel-title-row"><h2>Real × Projetado</h2><span className="live-tag"><span /> Ao vivo</span></div><p>Trajetória da banca durante o período da gestão.</p></div>
            <span className="chart-period"><CalendarDays size={14} /> Período da gestão</span>
          </div>
          <div className="chart-summary">
            <div><span className="chart-legend-dot real-dot" /><span className="chart-summary-label">Banca real</span><strong>{formatBRL(real, prefs.semCentavos)}</strong></div>
            <div><span className="chart-legend-dot projected-dot" /><span className="chart-summary-label">Projeção</span><strong>{projecao.length ? formatBRL(projecao[projecao.length - 1].banca, prefs.semCentavos) : formatBRL(gestao.saldoInicial, prefs.semCentavos)}</strong></div>
          </div>
          <div className="chart-wrap"><GraficoRealProjetado real={serie} projetado={projecao} /></div>
        </Card>

        <Card className="activity-panel">
          <div className="panel-heading">
            <div><h2>Atividade recente</h2><p>Seus últimos registros e movimentos.</p></div>
            <Clock3 size={17} className="panel-muted-icon" />
          </div>
          {atividade.length === 0 ? <Vazio texto="Nenhuma atividade registrada ainda." /> : (
            <ul className="activity-list">
              {atividade.map((item) => {
                const positivo = item.valor >= 0;
                const saque = item.tipo === 'saque';
                return (
                  <li key={`${item.tipo}-${item.id}`} className="activity-item">
                    <span className={`activity-icon ${saque ? 'activity-gold' : positivo ? 'activity-green' : 'activity-red'}`}>
                      {saque ? <ArrowDownLeft size={16} /> : positivo ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
                    </span>
                    <div className="activity-copy"><strong>{item.texto}</strong><span>{item.detalhe} · {formatDate(item.data)}</span></div>
                    <span className={`activity-amount ${saque ? 'text-gold' : positivo ? 'text-positive' : 'text-negative'}`}>{positivo && !saque ? '+' : ''}{formatBRL(item.valor, prefs.semCentavos)}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <button className="panel-link" onClick={() => window.dispatchEvent(new CustomEvent('gestao:navigate', { detail: 'historico' }))}>
            Ver histórico completo <ChevronRight size={15} />
          </button>
        </Card>
      </div>

      <div className="dashboard-bottom-grid">
        <Card className="movement-panel">
          <div className="panel-heading"><div><h2>Movimentações</h2><p>Operações e saques da sua banca.</p></div><span className="movement-count">{operacoes.length} itens</span></div>
          <div className="movement-metrics">
            <div className="movement-metric"><span className="movement-icon movement-in"><Plus size={15} /></span><div><span>Operações</span><strong className={totalOperacoes >= 0 ? 'text-positive' : 'text-negative'}>{formatBRL(totalOperacoes, prefs.semCentavos)}</strong></div></div>
            <div className="movement-metric"><span className="movement-icon movement-out"><Minus size={15} /></span><div><span>Saques realizados</span><strong>{formatBRL(totalSaques, prefs.semCentavos)}</strong></div></div>
          </div>
          <div className="movement-note"><Sparkles size={14} /><span>Movimentações são exibidas aqui e no histórico. O saldo da banca considera apenas os resultados diários.</span></div>
        </Card>

        <Card className="performance-panel">
          <div className="panel-heading"><div><h2>Ritmo da gestão</h2><p>Consistência dos resultados registrados.</p></div><TrendingUp size={17} className="panel-muted-icon" /></div>
          <div className="performance-big"><strong>{formatPercent(stats.taxaAcerto)}</strong><Badge cor={stats.taxaAcerto >= 0.5 ? 'emerald' : 'amber'}>{stats.diasPositivos} dias positivos</Badge></div>
          <div className="performance-bar"><span style={{ width: `${Math.min(100, Math.max(0, stats.taxaAcerto * 100))}%` }} /></div>
          <div className="performance-legend"><span><i className="legend-positive" /> Positivos <b>{stats.diasPositivos}</b></span><span><i className="legend-negative" /> Negativos <b>{stats.diasNegativos}</b></span><span><i className="legend-neutral" /> Neutros <b>{stats.diasNeutros}</b></span></div>
          {resultadoHoje && <div className="today-result">Resultado de hoje <strong className={resultadoHoje.resultadoReal >= 0 ? 'text-positive' : 'text-negative'}>{resultadoHoje.resultadoReal >= 0 ? '+' : ''}{formatBRL(resultadoHoje.resultadoReal, prefs.semCentavos)}</strong></div>}
        </Card>
      </div>

      <Modal aberto={modalAberto} titulo="Registrar resultado" onFechar={() => setModalAberto(false)}>
        <RegistroForm onFechar={() => setModalAberto(false)} onSalvar={() => setModalAberto(false)} />
      </Modal>
    </div>
  );
}

function WalletIcon() { return <span className="wallet-glyph">R$</span>; }
function ActivityIcon() { return <TrendingDown size={17} />; }
