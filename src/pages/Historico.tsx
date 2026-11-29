import { useMemo, useState } from 'react';
import { CalendarDays, FileClock, Pencil, PlusCircle, Search, Trash2 } from 'lucide-react';
import { RegistroForm } from '../components/RegistroForm';
import { Badge, Botao, Card, Campo, Modal, Vazio, inputCls } from '../components/ui';
import { PageHeader } from '../components/PageHeader';
import { bancaAnteriorA } from '../lib/calc';
import { formatBRL, formatDate } from '../lib/format';
import { useStore } from '../lib/store';
import type { Registro } from '../lib/types';

type FiltroTipo = 'todos' | 'lucro' | 'prejuizo' | 'neutro';

export function Historico() {
  const { dados, removerRegistro, prefs } = useStore();
  const { gestao, registros } = dados;
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<FiltroTipo>('todos');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Registro | undefined>(undefined);

  const filtrados = useMemo(() => [...registros]
    .sort((a, b) => b.data.localeCompare(a.data))
    .filter((r) => {
      if (tipo === 'lucro' && r.resultadoReal <= 0) return false;
      if (tipo === 'prejuizo' && r.resultadoReal >= 0) return false;
      if (tipo === 'neutro' && r.resultadoReal !== 0) return false;
      if (de && r.data < de) return false;
      if (ate && r.data > ate) return false;
      if (busca && !(r.observacao ?? '').toLowerCase().includes(busca.toLowerCase())) return false;
      return true;
    }), [registros, tipo, de, ate, busca]);

  function novoRegistro() { setEditando(undefined); setModalAberto(true); }

  return (
    <div className="feature-page">
      <PageHeader eyebrow="REGISTROS DIÁRIOS" title="Histórico" description="Encontre, confira ou ajuste os resultados já registrados na gestão." icon={<FileClock size={19} />} action={<Botao onClick={novoRegistro}><PlusCircle size={17} /> Novo registro</Botao>} />

      <Card className="history-filter-card">
        <div className="filter-card-heading"><div><h2>Filtrar registros</h2><p>Combine os campos para encontrar um resultado específico.</p></div><span className="filter-count"><strong>{filtrados.length}</strong> / {registros.length}</span></div>
        <div className="history-filters">
          <Campo label="Buscar observação"><div className="input-with-icon"><Search size={15} /><input type="text" className={inputCls} placeholder="Ex.: operação padrão" value={busca} onChange={(e) => setBusca(e.target.value)} /></div></Campo>
          <Campo label="Resultado"><select className={inputCls} value={tipo} onChange={(e) => setTipo(e.target.value as FiltroTipo)}><option value="todos">Todos os resultados</option><option value="lucro">Lucro</option><option value="prejuizo">Prejuízo</option><option value="neutro">Neutro</option></select></Campo>
          <Campo label="A partir de"><div className="input-with-icon"><CalendarDays size={14} /><input type="date" className={inputCls} value={de} onChange={(e) => setDe(e.target.value)} /></div></Campo>
          <Campo label="Até"><div className="input-with-icon"><CalendarDays size={14} /><input type="date" className={inputCls} value={ate} onChange={(e) => setAte(e.target.value)} /></div></Campo>
        </div>
      </Card>

      <Card className="history-table-card">
        <div className="list-toolbar"><div className="list-title"><div><h2>Resultados registrados</h2><p>Os saldos finais são derivados dos resultados diários.</p></div></div><Badge>{filtrados.length} {filtrados.length === 1 ? 'registro' : 'registros'}</Badge></div>
        {filtrados.length === 0 ? <Vazio texto="Nenhum registro encontrado. Tente ajustar os filtros ou registre um novo resultado." /> : (
          <div className="history-table-scroll"><table className="history-table">
            <thead><tr><th>Data</th><th>Resultado do dia</th><th>Banca ao fechar</th><th>Observação</th><th className="action-col">Ações</th></tr></thead>
            <tbody>{filtrados.map((r) => {
              const saldoFinal = bancaAnteriorA(gestao, registros, r.data, r.id) + r.resultadoReal;
              return <tr key={r.id}>
                <td className="date-cell">{formatDate(r.data)}</td>
                <td><span className={`result-chip ${r.resultadoReal > 0 ? 'gain' : r.resultadoReal < 0 ? 'loss' : 'flat'}`}>{r.resultadoReal > 0 ? '+' : ''}{formatBRL(r.resultadoReal, prefs.semCentavos)}</span></td>
                <td className="balance-cell">{formatBRL(saldoFinal, prefs.semCentavos)}</td>
                <td className="note-cell">{r.observacao || '—'}</td>
                <td className="action-cell"><button onClick={() => { setEditando(r); setModalAberto(true); }} className="icon-action" aria-label="Editar registro"><Pencil size={15} /></button><button onClick={() => { if (confirm(`Excluir o registro de ${formatDate(r.data)}?`)) removerRegistro(r.id); }} className="icon-action delete-action" aria-label="Excluir registro"><Trash2 size={15} /></button></td>
              </tr>;
            })}</tbody>
          </table></div>
        )}
      </Card>

      <Modal aberto={modalAberto} titulo={editando ? 'Editar registro' : 'Novo registro'} onFechar={() => setModalAberto(false)}>
        <RegistroForm registro={editando} onFechar={() => setModalAberto(false)} onSalvar={() => setModalAberto(false)} />
      </Modal>
    </div>
  );
}
