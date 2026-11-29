import { useRef, useState } from 'react';
import { CalendarClock, Download, Globe2, Landmark, RotateCcw, Settings2, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { Botao, Campo, Card, inputCls } from '../components/ui';
import { PageHeader } from '../components/PageHeader';
import { primeiraDataRegistro } from '../lib/calc';
import { formatDate, safeNumber } from '../lib/format';
import { useStore } from '../lib/store';
import type { AppData } from '../lib/types';

export function Ajustes() {
  const { dados, atualizarGestao, prefs, setPrefs, restaurarDemo, limparTudo, importarDados } = useStore();
  const { gestao, registros } = dados;
  const [erro, setErro] = useState('');
  const [avisoDados, setAvisoDados] = useState('');
  const arquivo = useRef<HTMLInputElement>(null);
  const temRegistro = registros.length > 0;
  const primeiraData = primeiraDataRegistro(registros);

  function atualizar(campo: keyof typeof gestao, valor: string) {
    const g = { ...gestao };
    if (campo === 'nome' || campo === 'dataInicial') (g[campo] as string) = valor;
    else (g[campo] as number) = Math.max(0, safeNumber(valor.replace(',', '.')));
    atualizarGestao(g);
  }

  function mudarData(valor: string) {
    if (!valor || valor === gestao.dataInicial) return;
    if (primeiraData && valor > primeiraData) {
      setErro(`A data inicial não pode ser posterior ao primeiro registro (${formatDate(primeiraData)}).`);
      return;
    }
    if (!confirm('Alterar a data inicial da gestão? Confirme que o novo período está correto.')) return;
    setErro(''); atualizar('dataInicial', valor);
  }

  function exportar() {
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'gestao-pro-backup.json'; link.click();
    URL.revokeObjectURL(url);
  }

  async function importar(file?: File) {
    if (!file) return;
    setAvisoDados('');
    try {
      const parsed = JSON.parse(await file.text()) as AppData;
      if (!parsed?.gestao || !Array.isArray(parsed.registros) || !Array.isArray(parsed.operacoes)) throw new Error('Formato de backup inválido.');
      importarDados(parsed); setAvisoDados('Backup importado com sucesso.');
    } catch (e) { setAvisoDados(e instanceof Error ? e.message : 'Não foi possível importar.'); }
    if (arquivo.current) arquivo.current.value = '';
  }

  return (
    <div className="feature-page settings-page">
      <PageHeader eyebrow="PERSONALIZAÇÃO E SEGURANÇA" title="Ajustes" description="Configure os parâmetros da banca, a formatação e seus dados." icon={<Settings2 size={19} />} />

      <Card className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon"><Landmark size={17} /></span><div><h2>Parâmetros da gestão</h2><p>Defina os limites e o período que orientam seu acompanhamento.</p></div></div>
        <div className="settings-form-grid">
          <Campo label="Nome da gestão"><input className={inputCls} value={gestao.nome} onChange={(e) => atualizar('nome', e.target.value)} /></Campo>
          <Campo label="Banca inicial (R$)" dica={temRegistro ? 'Bloqueada após o primeiro resultado para preservar o histórico.' : 'Capital inicial usado como base para os cálculos.'}>
            <input type="number" min="0" step="0.01" className={`${inputCls} ${temRegistro ? 'opacity-60' : ''}`} value={gestao.saldoInicial} disabled={temRegistro} onChange={(e) => atualizar('saldoInicial', e.target.value)} />
          </Campo>
          <Campo label="Meta da gestão (%)" dica="Percentual calculado sobre a banca inicial."><input type="number" min="0" step="0.1" className={inputCls} value={gestao.metaPercentual} onChange={(e) => atualizar('metaPercentual', e.target.value)} /></Campo>
          <Campo label="Stop da gestão (%)" dica="Limite de perda percentual sobre a banca inicial."><input type="number" min="0" step="0.1" className={inputCls} value={gestao.stopPercentual} onChange={(e) => atualizar('stopPercentual', e.target.value)} /></Campo>
          <Campo label="Data inicial" dica={primeiraData ? `Primeiro registro: ${formatDate(primeiraData)}. A data não pode ocultar registros existentes.` : 'Início do período acompanhado.'}>
            <input type="date" className={inputCls} max={primeiraData || undefined} value={gestao.dataInicial} onChange={(e) => mudarData(e.target.value)} />
          </Campo>
        </div>
        {erro && <p className="settings-message">{erro}</p>}
      </Card>

      <Card className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon"><Globe2 size={17} /></span><div><h2>Formatação e região</h2><p>Os valores são apresentados no padrão brasileiro.</p></div></div>
        <div className="format-setting-row"><div><strong>Localidade e moeda</strong><span>Português (Brasil) · Real brasileiro (BRL)</span></div><span className="region-pill">pt-BR <i /> BRL</span></div>
        <label className="format-setting-row setting-toggle"><span><strong>Ocultar centavos</strong><span>Exibe valores arredondados nos painéis e relatórios.</span></span><input type="checkbox" checked={prefs.semCentavos} onChange={(e) => setPrefs({ ...prefs, semCentavos: e.target.checked })} /></label>
      </Card>

      <Card className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon"><ShieldCheck size={17} /></span><div><h2>Seus dados</h2><p>Exporte uma cópia para manter seu backup protegido.</p></div></div>
        <div className="data-actions">
          <Botao variante="secundario" onClick={() => { setAvisoDados(''); exportar(); }}><Download size={16} /> Exportar backup</Botao>
          <Botao variante="secundario" onClick={() => arquivo.current?.click()}><Upload size={16} /> Importar backup</Botao>
          <input ref={arquivo} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void importar(e.target.files?.[0])} />
          <Botao variante="secundario" onClick={() => { if (confirm('Restaurar os dados demonstrativos? Seus dados atuais serão substituídos.')) restaurarDemo(); }}><RotateCcw size={16} /> Restaurar demonstração</Botao>
          <Botao variante="perigo" onClick={() => { if (confirm('Apagar todos os registros e voltar a uma gestão vazia? Esta ação não pode ser desfeita.')) limparTudo(); }}><Trash2 size={16} /> Limpar dados</Botao>
        </div>
        {avisoDados && <p className="settings-message">{avisoDados}</p>}
        <div className="data-protection-note"><CalendarClock size={15} /><span>O saldo inicial fica bloqueado após o primeiro resultado. Alterar a data inicial exige confirmação e não pode reduzir o período para esconder dias registrados.</span></div>
      </Card>
    </div>
  );
}
