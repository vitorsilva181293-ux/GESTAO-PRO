import { useMemo } from 'react';
import { Activity, BarChart3, ChartNoAxesCombined, TrendingDown } from 'lucide-react';
import { GraficoBarras, GraficoDrawdown } from '../components/Charts';
import { Card, StatCard } from '../components/ui';
import { PageHeader } from '../components/PageHeader';
import { estatisticas, serieDrawdown } from '../lib/calc';
import { formatBRL, formatPercent } from '../lib/format';
import { useStore } from '../lib/store';

export function Relatorio() {
  const { dados, prefs } = useStore();
  const { gestao, registros } = dados;
  const s = useMemo(() => estatisticas(gestao, registros), [gestao, registros]);
  const drawdown = useMemo(() => serieDrawdown(gestao, registros), [gestao, registros]);
  const barras = useMemo(() => [...registros].sort((a, b) => a.data.localeCompare(b.data)).map((r) => ({ data: r.data, valor: r.resultadoReal })), [registros]);

  return (
    <div className="feature-page">
      <PageHeader eyebrow="ANÁLISE DA GESTÃO" title="Relatório" description="Entenda seus resultados, a consistência e os riscos ao longo do período." icon={<BarChart3 size={19} />} />
      <div className="stats-grid report-stats">
        <StatCard label="Lucro total" valor={formatBRL(s.lucro, prefs.semCentavos)} positivo={s.lucro > 0} negativo={s.lucro < 0} />
        <StatCard label="ROI" valor={formatPercent(s.roi)} positivo={s.roi > 0} negativo={s.roi < 0} />
        <StatCard label="Taxa de acerto" valor={formatPercent(s.taxaAcerto)} sub={`${s.diasPositivos} de ${s.dias} dias positivos`} positivo={s.taxaAcerto >= .5} />
        <StatCard label="Drawdown máximo" valor={formatPercent(s.maxDrawdown)} negativo={s.maxDrawdown > 0} />
        <StatCard label="Média diária" valor={formatBRL(s.mediaDiaria, prefs.semCentavos)} positivo={s.mediaDiaria > 0} negativo={s.mediaDiaria < 0} />
        <StatCard label="Melhor dia" valor={formatBRL(s.melhorDia, prefs.semCentavos)} positivo={s.melhorDia > 0} />
        <StatCard label="Pior dia" valor={formatBRL(s.piorDia, prefs.semCentavos)} negativo={s.piorDia < 0} />
        <StatCard label="Desvio padrão" valor={formatBRL(s.desvioPadrao, prefs.semCentavos)} sub="Variação dos resultados" />
        <StatCard label="Amplitude" valor={formatBRL(s.amplitude, prefs.semCentavos)} sub="Melhor dia − pior dia" />
        <StatCard label="Sequências" valor={`${s.maiorSeqLucro} / ${s.maiorSeqPrejuizo}`} sub="Maior lucro / prejuízo consecutivo" />
      </div>

      <Card className="feature-chart-card">
        <div className="panel-heading"><div><h2>Resultados diários</h2><p>Verdes são dias positivos; vermelhos, dias negativos.</p></div><span className="feature-chart-icon"><ChartNoAxesCombined size={17} /></span></div>
        <div className="chart-wrap"><GraficoBarras dados={barras} /></div>
      </Card>
      <Card className="feature-chart-card drawdown-card">
        <div className="panel-heading"><div><h2>Drawdown</h2><p>Distância percentual da banca em relação ao pico anterior.</p></div><span className="feature-chart-icon risk"><TrendingDown size={17} /></span></div>
        <div className="chart-wrap"><GraficoDrawdown dados={drawdown} /></div>
      </Card>

      <Card className="report-breakdown">
        <div className="comparison-summary-heading"><span className="summary-mark"><Activity size={17} /></span><div><h2>Composição dos resultados</h2><p>Resumo dos {s.dias} dias registrados.</p></div></div>
        <div className="comparison-summary-grid report-breakdown-grid">
          <div><span>Dias positivos</span><strong className="text-positive">{s.diasPositivos}</strong></div>
          <div><span>Dias negativos</span><strong className="text-negative">{s.diasNegativos}</strong></div>
          <div><span>Dias neutros</span><strong>{s.diasNeutros}</strong></div>
          <div><span>Média de lucro</span><strong className="text-positive">{formatBRL(s.mediaPositivos, prefs.semCentavos)}</strong></div>
          <div><span>Média de prejuízo</span><strong className="text-negative">{formatBRL(s.mediaNegativos, prefs.semCentavos)}</strong></div>
        </div>
      </Card>
    </div>
  );
}
