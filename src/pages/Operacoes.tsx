import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CirclePlus, Filter, Trash2, Wallet } from 'lucide-react';
import { Badge, Botao, Campo, Card, Modal, StatCard, Vazio, inputCls } from '../components/ui';
import { PageHeader } from '../components/PageHeader';
import { formatBRL, formatDate, hojeISO, uid } from '../lib/format';
import { useStore } from '../lib/store';
import type { TipoOperacao } from '../lib/types';

type Filtro = 'todos' | TipoOperacao;

export function Operacoes() {
  const { dados, salvarOperacao, removerOperacao, prefs } = useStore();
  const { operacoes } = dados;
  const [modalAberto, setModalAberto] = useState(false);
  const [data, setData] = useState(hojeISO());
  const [tipo, setTipo] = useState<TipoOperacao>('operacao');
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');

  const ordenadas = useMemo(() => [...operacoes]
    .filter((o) => filtro === 'todos' || o.tipo === filtro)
    .sort((a, b) => b.data.localeCompare(a.data)), [operacoes, filtro]);
  const totalOps = operacoes.filter((o) => o.tipo === 'operacao').reduce((a, o) => a + o.valor, 0);
  const totalSaques = operacoes.filter((o) => o.tipo === 'saque').reduce((a, o) => a + o.valor, 0);

  function adicionar() {
    const v = Number(String(valor).replace(',', '.'));
    if (!data) return setErro('Informe a data.');
    if (valor === '' || !Number.isFinite(v)) return setErro('Informe um valor válido.');
    salvarOperacao({ id: uid(), data, tipo, descricao: descricao.trim() || (tipo === 'saque' ? 'Saque' : 'Operação'), valor: v, createdAt: new Date().toISOString() });
    setDescricao(''); setValor(''); setErro(''); setModalAberto(false);
  }

  function abrirModal() {
    setData(hojeISO()); setTipo('operacao'); setDescricao(''); setValor(''); setErro(''); setModalAberto(true);
  }

  return (
    <div className="feature-page">
      <PageHeader eyebrow="MOVIMENTAÇÕES DA BANCA" title="Operações e saques" description="Acompanhe entradas, saídas e retiradas sem misturá-las aos resultados diários." icon={<Wallet size={19} />} action={<Botao onClick={abrirModal}><CirclePlus size={17} /> Nova movimentação</Botao>} />

      <div className="stats-grid operations-stats">
        <StatCard label="Operações" valor={formatBRL(totalOps, prefs.semCentavos)} positivo={totalOps >= 0} negativo={totalOps < 0} sub="Entradas e saídas registradas" />
        <StatCard label="Saques" valor={formatBRL(totalSaques, prefs.semCentavos)} negativo={totalSaques < 0} sub="Retiradas da gestão" />
        <StatCard label="Movimentações" valor={String(operacoes.length)} sub="Operações + saques" />
        <Card className="movement-summary-card"><span className="movement-summary-icon"><Wallet size={17} /></span><div><strong>Saldo pelos resultados</strong><p>As movimentações aparecem no histórico, mas não alteram o cálculo da banca.</p></div></Card>
      </div>

      <Card className="operation-list-card">
        <div className="list-toolbar">
          <div className="list-title"><div><h2>Movimentações recentes</h2><p>{ordenadas.length} {ordenadas.length === 1 ? 'registro' : 'registros'} encontrados</p></div></div>
          <div className="filter-pills" aria-label="Filtrar movimentações"><Filter size={14} />
            {(['todos', 'operacao', 'saque'] as Filtro[]).map((item) => <button key={item} className={filtro === item ? 'selected' : ''} onClick={() => setFiltro(item)}>{item === 'todos' ? 'Todas' : item === 'operacao' ? 'Operações' : 'Saques'}</button>)}
          </div>
        </div>
        {ordenadas.length === 0 ? <Vazio texto={operacoes.length ? 'Nenhum item neste filtro.' : 'Nenhuma movimentação registrada. Adicione uma operação ou saque para começar.'} /> : (
          <ul className="operation-list">
            {ordenadas.map((o) => {
              const saque = o.tipo === 'saque';
              return <li key={o.id} className="operation-row">
                <span className={`operation-type-icon ${saque ? 'withdraw' : 'trade'}`}>{saque ? <ArrowDownLeft size={17} /> : o.valor >= 0 ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}</span>
                <div className="operation-description"><div><strong>{o.descricao || (saque ? 'Saque' : 'Operação')}</strong><Badge cor={saque ? 'amber' : 'emerald'}>{saque ? 'Saque' : 'Operação'}</Badge></div><span>{formatDate(o.data)} <i /> {saque ? 'Retirada' : 'Movimentação'}</span></div>
                <strong className={`operation-value ${saque ? 'text-gold' : o.valor >= 0 ? 'text-positive' : 'text-negative'}`}>{o.valor > 0 ? '+' : ''}{formatBRL(o.valor, prefs.semCentavos)}</strong>
                <button onClick={() => { if (confirm('Excluir esta movimentação?')) removerOperacao(o.id); }} className="icon-action delete-action" aria-label="Excluir movimentação"><Trash2 size={16} /></button>
              </li>;
            })}
          </ul>
        )}
      </Card>

      <Modal aberto={modalAberto} titulo="Nova movimentação" onFechar={() => setModalAberto(false)}>
        <div className="space-y-4">
          <Campo label="Tipo"><select className={inputCls} value={tipo} onChange={(e) => setTipo(e.target.value as TipoOperacao)}><option value="operacao">Operação</option><option value="saque">Saque</option></select></Campo>
          <Campo label="Data"><input type="date" className={inputCls} value={data} onChange={(e) => setData(e.target.value)} /></Campo>
          <Campo label="Descrição"><input type="text" className={inputCls} placeholder="Ex.: Saque de lucro" value={descricao} onChange={(e) => setDescricao(e.target.value)} /></Campo>
          <Campo label="Valor (R$)" dica="Use valor negativo para saídas e retiradas."><input type="text" inputMode="decimal" className={inputCls} placeholder="Ex.: -150,00" value={valor} onChange={(e) => setValor(e.target.value)} /></Campo>
          {erro && <p className="form-error">{erro}</p>}
          <div className="modal-actions"><Botao variante="secundario" onClick={() => setModalAberto(false)}>Cancelar</Botao><Botao onClick={adicionar}>Adicionar</Botao></div>
        </div>
      </Modal>
    </div>
  );
}
