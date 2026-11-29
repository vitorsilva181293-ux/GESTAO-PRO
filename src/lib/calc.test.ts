import { describe, expect, it } from 'vitest';
import {
  bancaAnteriorA, bancaNecessaria, bancaReal, distanciaParaMeta, distanciaParaStop,
  estatisticas, nivelStop, progressoMeta, progressoMetaDaBanca, serieDrawdown,
  serieProjetada,
} from './calc';
import { formatBRL, formatPercent, formatPercentPoints, safeNumber } from './format';
import type { Gestao, Registro } from './types';

const gestao: Gestao = {
  id: 'test', nome: 'Gestão de teste', saldoInicial: 1000,
  metaPercentual: 20, stopPercentual: 10, dataInicial: '2025-01-01',
};

function registro(data: string, resultadoReal: number, id = data): Registro {
  return { id, data, resultadoReal };
}

const registros = [
  registro('2025-01-02', 100),
  registro('2025-01-03', -50),
  registro('2025-01-04', 200),
];

describe('motor central de cálculo', () => {
  it('calcula meta, stop, banca e distâncias em reais', () => {
    expect(bancaNecessaria(gestao)).toBe(1200);
    expect(nivelStop(gestao)).toBe(900);
    expect(bancaReal(gestao, registros)).toBe(1250);
    expect(distanciaParaMeta(gestao, registros)).toBe(-50);
    expect(distanciaParaStop(gestao, registros)).toBe(350);
  });

  it('aplica o progresso da meta usando o intervalo entre banca inicial e necessária', () => {
    expect(progressoMetaDaBanca(gestao, 1100)).toBe(0.5);
    expect(progressoMeta(gestao, [registro('2025-01-02', 100)])).toBe(0.5);
    expect(progressoMetaDaBanca(gestao, 1000)).toBe(0);
    expect(progressoMetaDaBanca(gestao, 900)).toBe(0);
    expect(progressoMetaDaBanca(gestao, 1400)).toBe(1);
  });

  it('retorna zero se a meta não tem um intervalo positivo ou os valores são inválidos', () => {
    expect(progressoMetaDaBanca({ ...gestao, metaPercentual: 0 }, 1200)).toBe(0);
    expect(progressoMetaDaBanca(gestao, Number.NaN)).toBe(0);
    expect(safeNumber(Number.NaN)).toBe(0);
    expect(formatBRL(Number.NaN)).not.toContain('NaN');
  });

  it('projeta o ritmo médio dos resultados e preserva o saldo final acumulado', () => {
    const projecao = serieProjetada(gestao, registros);
    expect(projecao).toHaveLength(3);
    expect(projecao[0].banca).toBeCloseTo(1083.3333, 3);
    expect(projecao[2].banca).toBe(1250);
  });

  it('calcula drawdown e estatísticas sem duplicar fórmulas nas telas', () => {
    const drawdown = serieDrawdown(gestao, registros);
    expect(drawdown[1].drawdown).toBeCloseTo(50 / 1100);
    const resumo = estatisticas(gestao, registros);
    expect(resumo.diasPositivos).toBe(2);
    expect(resumo.diasNegativos).toBe(1);
    expect(resumo.amplitude).toBe(250);
    expect(resumo.maxDrawdown).toBeCloseTo(50 / 1100);
  });

  it('deriva a banca anterior aos registros para o fluxo de saldo final', () => {
    expect(bancaAnteriorA(gestao, registros, '2025-01-04')).toBe(1050);
    expect(bancaAnteriorA(gestao, registros, '2025-01-05')).toBe(1250);
  });
});

describe('formatação pt-BR / BRL', () => {
  it('mantém separadas frações percentuais e pontos percentuais', () => {
    expect(formatPercent(0.05)).toBe('5,00%');
    expect(formatPercentPoints(20)).toBe('20%');
  });

  it('apresenta moeda em reais', () => {
    expect(formatBRL(1234.5)).toContain('R$');
    expect(formatBRL(1234.5)).toContain('1.234,50');
  });
});
