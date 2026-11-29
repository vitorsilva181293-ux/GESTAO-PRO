/** Supabase Auth e persistência com isolamento por usuário (RLS). */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AppData, Gestao, Operacao, Registro } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigurado = Boolean(url && anonKey);
export const supabase: SupabaseClient | null = supabaseConfigurado
  ? createClient(url as string, anonKey as string, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

async function usuarioAtualId(): Promise<string> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error('Entre na sua conta para sincronizar os dados.');
  return data.user.id;
}

export async function entrarComSenha(email: string, senha: string): Promise<void> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
}

/** Retorna true se o cadastro já criou uma sessão; false se precisa confirmar o e-mail. */
export async function cadastrarComSenha(email: string, senha: string): Promise<boolean> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const { data, error } = await supabase.auth.signUp({ email, password: senha });
  if (error) throw error;
  return Boolean(data.session);
}

export async function sairDaConta(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Conversão snake_case (banco) <-> camelCase (app).
type GestaoRow = {
  user_id: string; id: string; nome: string; saldo_inicial: number; meta_percentual: number;
  stop_percentual: number; data_inicial: string; created_at?: string; updated_at?: string;
};
type RegistroRow = { user_id: string; id: string; data: string; resultado_real: number; observacao?: string | null; created_at?: string };
type OperacaoRow = { user_id: string; id: string; data: string; descricao: string; valor: number; tipo: string; created_at?: string };

const gestaoToRow = (g: Gestao, userId: string): GestaoRow => ({
  user_id: userId, id: g.id, nome: g.nome, saldo_inicial: g.saldoInicial,
  meta_percentual: g.metaPercentual, stop_percentual: g.stopPercentual,
  data_inicial: g.dataInicial, created_at: g.createdAt, updated_at: new Date().toISOString(),
});
const rowToGestao = (r: GestaoRow): Gestao => ({
  id: r.id, nome: r.nome, saldoInicial: Number(r.saldo_inicial),
  metaPercentual: Number(r.meta_percentual), stopPercentual: Number(r.stop_percentual),
  dataInicial: r.data_inicial, createdAt: r.created_at, updatedAt: r.updated_at,
});
const registroToRow = (r: Registro, userId: string): RegistroRow => ({
  user_id: userId, id: r.id, data: r.data, resultado_real: r.resultadoReal,
  observacao: r.observacao ?? null, created_at: r.createdAt,
});
const rowToRegistro = (r: RegistroRow): Registro => ({
  id: r.id, data: r.data, resultadoReal: Number(r.resultado_real),
  observacao: r.observacao ?? undefined, createdAt: r.created_at,
});
const operacaoToRow = (o: Operacao, userId: string): OperacaoRow => ({
  user_id: userId, id: o.id, data: o.data, descricao: o.descricao,
  valor: o.valor, tipo: o.tipo, created_at: o.createdAt,
});
const rowToOperacao = (r: OperacaoRow): Operacao => ({
  id: r.id, data: r.data, descricao: r.descricao, valor: Number(r.valor),
  tipo: r.tipo === 'saque' ? 'saque' : 'operacao', createdAt: r.created_at,
});

export async function carregarDoSupabase(): Promise<AppData | null> {
  if (!supabase) return null;
  const userId = await usuarioAtualId();
  const [g, r, o] = await Promise.all([
    supabase.from('gestao').select('*').eq('user_id', userId).order('created_at', { ascending: true }).limit(1),
    supabase.from('registros').select('*').eq('user_id', userId).order('data', { ascending: true }),
    supabase.from('operacoes').select('*').eq('user_id', userId).order('data', { ascending: false }),
  ]);
  if (g.error || r.error || o.error) throw g.error ?? r.error ?? o.error;
  if (!g.data?.length) return null;
  return {
    gestao: rowToGestao(g.data[0] as GestaoRow),
    registros: (r.data as RegistroRow[]).map(rowToRegistro),
    operacoes: (o.data as OperacaoRow[]).map(rowToOperacao),
  };
}

export async function salvarGestao(g: Gestao): Promise<void> {
  if (!supabase) return;
  const userId = await usuarioAtualId();
  const { error } = await supabase.from('gestao').upsert(gestaoToRow(g, userId), { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function salvarRegistro(r: Registro): Promise<void> {
  if (!supabase) return;
  const userId = await usuarioAtualId();
  const { error } = await supabase.from('registros').upsert(registroToRow(r, userId), { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function excluirRegistro(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await usuarioAtualId();
  const { error } = await supabase.from('registros').delete().eq('user_id', userId).eq('id', id);
  if (error) throw error;
}

export async function salvarOperacao(o: Operacao): Promise<void> {
  if (!supabase) return;
  const userId = await usuarioAtualId();
  const { error } = await supabase.from('operacoes').upsert(operacaoToRow(o, userId), { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function excluirOperacao(id: string): Promise<void> {
  if (!supabase) return;
  const userId = await usuarioAtualId();
  const { error } = await supabase.from('operacoes').delete().eq('user_id', userId).eq('id', id);
  if (error) throw error;
}

/** Substitui apenas os dados do usuário autenticado (importação/restauração). */
export async function substituirTudo(dados: AppData): Promise<void> {
  if (!supabase) return;
  const userId = await usuarioAtualId();
  const [delOps, delReg, delGestao] = await Promise.all([
    supabase.from('operacoes').delete().eq('user_id', userId),
    supabase.from('registros').delete().eq('user_id', userId),
    supabase.from('gestao').delete().eq('user_id', userId),
  ]);
  if (delOps.error || delReg.error || delGestao.error) throw delOps.error ?? delReg.error ?? delGestao.error;

  const { error: gestaoError } = await supabase.from('gestao').insert(gestaoToRow(dados.gestao, userId));
  if (gestaoError) throw gestaoError;
  if (dados.registros.length) {
    const { error } = await supabase.from('registros').insert(dados.registros.map((r) => registroToRow(r, userId)));
    if (error) throw error;
  }
  if (dados.operacoes.length) {
    const { error } = await supabase.from('operacoes').insert(dados.operacoes.map((o) => operacaoToRow(o, userId)));
    if (error) throw error;
  }
}
