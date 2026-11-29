import { Badge, Card } from './ui';
import { Target, Trophy, ArrowRight, CalendarCheck2 } from 'lucide-react';
import { bancaNecessaria, bancaReal, distanciaParaMeta, progressoMeta } from '../lib/calc';
import { formatBRL, formatDate, formatPercent, formatPercentPoints, hojeISO } from '../lib/format';
import { useStore } from '../lib/store';

/** Card principal do Dashboard; o cálculo de progresso permanece no motor centralizado. */
export function MetaDoDia() {
  const { dados, prefs } = useStore();
  const { gestao, registros } = dados;
  const real = bancaReal(gestao, registros);
  const necessaria = bancaNecessaria(gestao);
  const progresso = progressoMeta(gestao, registros);
  const falta = distanciaParaMeta(gestao, registros);
  const hoje = registros.find((r) => r.data === hojeISO());
  const atingida = progresso >= 1;
  const semCrescimento = real <= gestao.saldoInicial;
  const pct = Math.round(Math.min(1, Math.max(0, progresso)) * 100);

  return (
    <Card className="goal-card">
      <div className="goal-card-glow" />
      <div className="goal-card-content">
        <div className="goal-main">
          <div className="goal-heading">
            <span className="goal-target-icon"><Target size={21} /></span>
            <div><div className="goal-title-row"><h2>Meta do Dia</h2>{atingida && <Trophy size={16} className="goal-trophy" />}</div><p>Um passo de cada vez. Sua meta é crescer <strong>{formatPercentPoints(gestao.metaPercentual)}</strong> na gestão.</p></div>
          </div>

          <div className="goal-progress-block">
            <div className="goal-progress-label"><span>Progresso da meta</span><strong>{formatPercent(progresso)}</strong></div>
            <div className="goal-progress-track" role="progressbar" aria-label="Progresso da meta" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></div>
            <div className="goal-status-line"><span className={`goal-status-dot ${atingida ? 'is-done' : semCrescimento ? 'is-waiting' : ''}`} />{atingida ? 'Meta alcançada — excelente trabalho!' : semCrescimento ? 'Aguardando o primeiro crescimento' : 'Você está no caminho da meta'}<span className="goal-day-count"><CalendarCheck2 size={13} /> {registros.length} dias ativos</span></div>
          </div>
        </div>

        <div className="goal-side">
          <span className="goal-side-label">FALTA PARA A META</span>
          <strong className="goal-remaining">{falta > 0 ? formatBRL(falta, prefs.semCentavos) : formatBRL(0, prefs.semCentavos)}</strong>
          <span className="goal-target-value"><span>Objetivo</span><b>{formatBRL(necessaria, prefs.semCentavos)}</b></span>
          <div className="goal-side-bottom"><Badge cor={atingida ? 'emerald' : 'slate'}>{atingida ? 'Concluída' : 'Em andamento'}</Badge><ArrowRight size={16} /></div>
        </div>
      </div>
      <div className="goal-footer">
        <span><i className="goal-footer-dot current" /> Banca atual <strong>{formatBRL(real, prefs.semCentavos)}</strong></span>
        <span><i className="goal-footer-dot initial" /> Banca inicial <strong>{formatBRL(gestao.saldoInicial, prefs.semCentavos)}</strong></span>
        <span className="goal-footer-date">{hoje ? `Hoje, ${formatDate(hoje.data)} · ${formatBRL(hoje.resultadoReal, prefs.semCentavos)}` : 'Registre o resultado do dia para manter o acompanhamento em dia'}</span>
      </div>
    </Card>
  );
}
