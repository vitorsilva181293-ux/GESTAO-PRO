import { useMemo } from 'react';
import { ArrowLeftRight, CalendarRange, TrendingUp } from 'lucide-react';
import { GraficoRealProjetado } from '../components/Charts';
import { Card, StatCard } from '../components/ui';
import { PageHeader } from '../components/PageHeader';
import {
  bancaNecessaria, bancaReal, distanciaParaMeta, lucroTotal, progressoMeta,
  progressoMetaDaBanca, roi, serieBanca, serieProjetada,
} from '../lib/calc';
import { formatBRL, formatPercent, formatPercentPoints } from '../lib/format';
import { useStore } from '../lib/store';

export function Comparador() {
  const { dados, prefs } = useStore();
  const { gestao, registros } = dados;
  const real = bancaReal(gestao, registros);
  const necessario = bancaNecessaria(gestao);
  const falta = distanciaParaMeta(gestao, registros);
  const proj = useMemo(() => serieProjetada(gestao, registros), [gestao, registros]);
  const curva = useMemo(() => serieBanca(gestao, registros), [gestao, registros]);
  const projetadoFinal = proj.length ? proj[proj.length - 1].banca : gestao.saldoInicial;
  const projetadoProgresso = progressoMetaDaBanca(gestao, projetadoFinal);

  return (
    <div className="feature-page">
      <PageHeader eyebrow="ANÁLISE DE DESEMPENHO" title="Real × Projetado" description="Compare sua evolução atual com a projeção baseada no ritmo médio dos resultados." icon={<ArrowLeftRight size={19} />} />
      <div className="stats-grid">
        <StatCard label="Banca real" valor={formatBRL(real, prefs.semCentavos)} sub={`Lucro ${formatBRL(lucroTotal(registros), prefs.semCentavos)}`} />
        <StatCard label="Banca projetada" valor={formatBRL(projetadoFinal, prefs.semCentavos)} sub="Ritmo médio por dia registrado" />
        <StatCard label="Progresso real" valor={formatPercent(progressoMeta(gestao, registros))} sub={`Meta ${formatPercentPoints(gestao.metaPercentual)}`} positivo={progressoMeta(gestao, registros) > 0} />
        <StatCard label="Progresso projetado" valor={formatPercent(projetadoProgresso)} sub={`ROI real ${formatPercent(roi(gestao, registros))}`} positivo={projetadoProgresso > 0} />
      </div>
      <Card className="feature-chart-card">
        <div className="panel-heading"><div><h2>Curva da banca</h2><p>O resultado real e a projeção usam a mesma escala.</p></div><span className="chart-period"><CalendarRange size={14} /> Período da gestão</span></div>
        <div className="chart-wrap"><GraficoRealProjetado real={curva} projetado={proj} /></div>
      </Card>
      <Card className="comparison-summary">
        <div className="comparison-summary-heading"><span className="summary-mark"><TrendingUp size={17} /></span><div><h2>Resumo da comparação</h2><p>Referências do período atual.</p></div></div>
        <div className="comparison-summary-grid">
          <div><span>Meta de banca</span><strong>{formatBRL(necessario, prefs.semCentavos)}</strong></div>
          <div><span>Distância para a meta</span><strong className={falta <= 0 ? 'text-positive' : ''}>{formatBRL(falta, prefs.semCentavos)}</strong></div>
          <div><span>Dias com registro</span><strong>{registros.length}</strong></div>
        </div>
      </Card>
    </div>
  );
}
