/**
 * Store global do Gestão PRO.
 * - Local-first: salva no localStorage a cada mudança.
 * - Se o Supabase estiver configurado, carrega de lá na abertura
 *   e espelha cada alteração (best-effort, sem travar a tela).
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { AppData, Gestao, Operacao, Registro } from './types';
import { dadosDemo, gestaoVazia } from './seed';
import {
  carregarDoSupabase, cadastrarComSenha, entrarComSenha, excluirOperacao, excluirRegistro, sairDaConta,
  salvarGestao, salvarOperacao as persistirOperacaoRemota, salvarRegistro as persistirRegistroRemoto,
  substituirTudo, supabase, supabaseConfigurado,
} from './supabase';

const CHAVE_LOCAL = 'gestao-pro:v1';
const CHAVE_PREFS = 'gestao-pro:prefs:v1';
const CHAVE_INICIO = 'gestao-pro:inicio:v1';
const RESULTADOS_DEMO = [45, -20, 60, 30, -15, 80, 25, 10, -35, 55, 40, 70, -10, 20, 90, -25, 35, 50, 15, -5, 65, 30, 75, -20, 45, 55, 10, 85, 40, 60];

export interface Preferencias {
  semCentavos: boolean;
}

function lerPreferencias(): Preferencias {
  try {
    const salvo = localStorage.getItem(CHAVE_PREFS);
    if (salvo) {
      const parsed = JSON.parse(salvo) as Partial<Preferencias>;
      return { semCentavos: Boolean(parsed.semCentavos) };
    }
  } catch {
    // Usa os padrões quando o armazenamento estiver indisponível ou inválido.
  }
  return { semCentavos: false };
}

interface Store {
  dados: AppData;
  carregando: boolean;
  precisaEscolherInicio: boolean;
  temDadosLocais: boolean;
  importarDadosLocais: () => void;
  usuario: User | null;
  entrar: (email: string, senha: string) => Promise<void>;
  cadastrar: (email: string, senha: string) => Promise<boolean>;
  sair: () => Promise<void>;
  iniciarGestao: () => void;
  carregarDemonstracao: () => void;
  modo: 'supabase' | 'local';
  erroSync: string | null;
  prefs: Preferencias;
  setPrefs: (p: Preferencias) => void;
  atualizarGestao: (g: Gestao) => void;
  salvarRegistro: (r: Registro) => void;
  removerRegistro: (id: string) => void;
  salvarOperacao: (o: Operacao) => void;
  removerOperacao: (id: string) => void;
  restaurarDemo: () => void;
  limparTudo: () => void;
  importarDados: (d: AppData) => void;
}

const Ctx = createContext<Store | null>(null);

function lerLocal(userId?: string): AppData | null {
  try {
    const raw = localStorage.getItem(chaveLocal(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed?.gestao) return null;
    return parsed;
  } catch {
    return null;
  }
}

function gravarLocal(d: AppData, userId?: string) {
  try {
    localStorage.setItem(chaveLocal(userId), JSON.stringify(d));
  } catch {
    /* armazenamento cheio/indisponível — ignora */
  }
}

function chaveLocal(userId?: string): string {
  return userId ? `${CHAVE_LOCAL}:user:${userId}` : CHAVE_LOCAL;
}

function chaveInicio(userId?: string): string {
  return userId ? `${CHAVE_INICIO}:user:${userId}` : CHAVE_INICIO;
}

function precisaEscolherInicio(dados: AppData | null, userId?: string): boolean {
  if (!dados) return true;
  try {
    const inicioConfirmado = localStorage.getItem(chaveInicio(userId)) === 'concluido';
    const resultados = [...(dados.registros ?? [])]
      .sort((a, b) => a.data.localeCompare(b.data))
      .map((registro) => registro.resultadoReal);
    const demoGeradaAntiga = dados.gestao?.nome === 'Gestão Demo — Banca Principal'
      && resultados.length === RESULTADOS_DEMO.length
      && resultados.every((resultado, i) => resultado === RESULTADOS_DEMO[i])
      && dados.operacoes?.length === 5;
    return demoGeradaAntiga && !inicioConfirmado;
  } catch {
    return false;
  }
}

function marcarInicioConcluido(userId?: string) {
  try { localStorage.setItem(chaveInicio(userId), 'concluido'); } catch { /* a escolha segue válida na sessão */ }
}

function dadosVazios(): AppData {
  return { gestao: gestaoVazia(), registros: [], operacoes: [] };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [dados, setDados] = useState<AppData>(() => (supabaseConfigurado ? dadosVazios() : lerLocal() ?? dadosVazios()));
  const [carregando, setCarregando] = useState(true);
  const [precisaInicio, setPrecisaInicio] = useState(false);
  const [temDadosLocais, setTemDadosLocais] = useState(false);
  const [usuario, setUsuario] = useState<User | null>(null);
  const [erroSync, setErroSync] = useState<string | null>(null);
  const [prefs, setPrefsState] = useState<Preferencias>(() => lerPreferencias());
  const setPrefs = useCallback((proximas: Preferencias) => {
    setPrefsState(proximas);
    try {
      localStorage.setItem(CHAVE_PREFS, JSON.stringify(proximas));
    } catch {
      // Preferências continuam ativas na sessão mesmo sem armazenamento local.
    }
  }, []);

  // Modo local: não cria demonstração automaticamente. Modo Supabase: exige sessão autenticada.
  useEffect(() => {
      if (!supabaseConfigurado || !supabase) {
      const local = lerLocal();
      setDados(local ?? dadosVazios());
      setTemDadosLocais(false);
      setPrecisaInicio(precisaEscolherInicio(local));
      setCarregando(false);
      return;
    }

    let ativo = true;
    let sequencia = 0;
    let usuarioProcessado: string | null | undefined;

    const carregarSessao = async (sessao: Session | null) => {
      const atual = sessao?.user ?? null;
      const userId = atual?.id ?? null;
      if (usuarioProcessado === userId) return;
      usuarioProcessado = userId;
      const requisicao = ++sequencia;
      setUsuario(atual);
      setErroSync(null);

      if (!atual) {
        setDados(dadosVazios());
        setTemDadosLocais(false);
        setPrecisaInicio(false);
        setCarregando(false);
        return;
      }

      const local = lerLocal(userId ?? undefined);
      const legadoLocal = local ? null : lerLocal();
      setDados(local ?? dadosVazios());
      setTemDadosLocais(false);
      setPrecisaInicio(false);
      setCarregando(true);
      try {
        const remoto = await carregarDoSupabase();
        if (!ativo || requisicao !== sequencia) return;
        if (remoto) {
          setDados(remoto);
          gravarLocal(remoto, userId ?? undefined);
          setTemDadosLocais(false);
          setPrecisaInicio(precisaEscolherInicio(remoto, userId ?? undefined));
        } else if (local) {
          setDados(local);
          setTemDadosLocais(false);
          const escolher = precisaEscolherInicio(local, userId ?? undefined);
          setPrecisaInicio(escolher);
          if (!escolher) await substituirTudo(local);
        } else {
          setDados(dadosVazios());
          setTemDadosLocais(Boolean(legadoLocal));
          setPrecisaInicio(true);
        }
      } catch (e) {
        if (!ativo || requisicao !== sequencia) return;
        setErroSync(e instanceof Error ? e.message : 'Falha ao sincronizar com o Supabase.');
        setDados(local ?? dadosVazios());
        setTemDadosLocais(Boolean(!local && legadoLocal));
        setPrecisaInicio(precisaEscolherInicio(local, userId ?? undefined));
      } finally {
        if (ativo && requisicao === sequencia) setCarregando(false);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sessao) => {
      // A leitura inicial vem de getSession; eventos seguintes são adiados para fora do lock de auth.
      if (evento === 'INITIAL_SESSION') return;
      window.setTimeout(() => { void carregarSessao(sessao); }, 0);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        void carregarSessao(data.session).finally(() => setErroSync(error.message));
        return;
      }
      void carregarSessao(data.session);
    }).catch((error: unknown) => {
      const mensagem = error instanceof Error ? error.message : 'Não foi possível verificar a sessão.';
      void carregarSessao(null).finally(() => setErroSync(mensagem));
    });

    return () => {
      ativo = false;
      sequencia += 1;
      subscription.unsubscribe();
    };
  }, []);

  const persistir = useCallback((proximo: AppData) => {
    setDados(proximo);
    gravarLocal(proximo, supabaseConfigurado ? usuario?.id : undefined);
  }, [usuario]);

  const sincronizar = useCallback(async (fn: () => Promise<void>) => {
    if (!supabaseConfigurado) return;
    try {
      await fn();
      setErroSync(null);
    } catch (e) {
      setErroSync(e instanceof Error ? e.message : 'Falha ao sincronizar.');
    }
  }, []);

  const entrar = useCallback((email: string, senha: string) => entrarComSenha(email, senha), []);
  const cadastrar = useCallback((email: string, senha: string) => cadastrarComSenha(email, senha), []);
  const sair = useCallback(() => sairDaConta(), []);

  const iniciarGestao = useCallback(() => {
    const vazio = dadosVazios();
    marcarInicioConcluido(usuario?.id);
    setTemDadosLocais(false);
    setPrecisaInicio(false);
    persistir(vazio);
    void sincronizar(() => substituirTudo(vazio));
  }, [persistir, sincronizar, usuario]);

  const carregarDemonstracao = useCallback(() => {
    const demo = dadosDemo();
    marcarInicioConcluido(usuario?.id);
    setTemDadosLocais(false);
    setPrecisaInicio(false);
    persistir(demo);
    void sincronizar(() => substituirTudo(demo));
  }, [persistir, sincronizar, usuario]);

  const importarDadosLocais = useCallback(() => {
    const localAntigo = lerLocal();
    if (!localAntigo) {
      setTemDadosLocais(false);
      setErroSync('Não há dados locais disponíveis neste navegador.');
      return;
    }
    marcarInicioConcluido(usuario?.id);
    setTemDadosLocais(false);
    setPrecisaInicio(false);
    persistir(localAntigo);
    void sincronizar(() => substituirTudo(localAntigo));
  }, [persistir, sincronizar, usuario]);

  const atualizarGestao = useCallback((g: Gestao) => {
    persistir({ ...dados, gestao: g });
    void sincronizar(() => salvarGestao(g));
  }, [dados, persistir, sincronizar]);

  const salvarRegistro = useCallback((r: Registro) => {
    const existe = dados.registros.some((x) => x.id === r.id);
    const registros = existe
      ? dados.registros.map((x) => (x.id === r.id ? r : x))
      : [...dados.registros, r];
    persistir({ ...dados, registros });
    void sincronizar(() => persistirRegistroRemoto(r));
  }, [dados, persistir, sincronizar]);

  const removerRegistro = useCallback((id: string) => {
    persistir({ ...dados, registros: dados.registros.filter((x) => x.id !== id) });
    void sincronizar(() => excluirRegistro(id));
  }, [dados, persistir, sincronizar]);

  const salvarOperacao = useCallback((o: Operacao) => {
    const existe = dados.operacoes.some((x) => x.id === o.id);
    const operacoes = existe
      ? dados.operacoes.map((x) => (x.id === o.id ? o : x))
      : [o, ...dados.operacoes];
    persistir({ ...dados, operacoes });
    void sincronizar(() => persistirOperacaoRemota(o));
  }, [dados, persistir, sincronizar]);

  const removerOperacao = useCallback((id: string) => {
    persistir({ ...dados, operacoes: dados.operacoes.filter((x) => x.id !== id) });
    void sincronizar(() => excluirOperacao(id));
  }, [dados, persistir, sincronizar]);

  const restaurarDemo = carregarDemonstracao;

  const limparTudo = useCallback(() => {
    const vazio = dadosVazios();
    marcarInicioConcluido(usuario?.id);
    persistir(vazio);
    void sincronizar(() => substituirTudo(vazio));
  }, [persistir, sincronizar, usuario]);

  const importarDados = useCallback((d: AppData) => {
    marcarInicioConcluido(usuario?.id);
    setPrecisaInicio(false);
    persistir(d);
    void sincronizar(() => substituirTudo(d));
  }, [persistir, sincronizar, usuario]);

  const value = useMemo<Store>(() => ({
    dados, carregando, precisaEscolherInicio: precisaInicio, temDadosLocais, importarDadosLocais,
    usuario, entrar, cadastrar, sair, iniciarGestao, carregarDemonstracao,
    modo: supabaseConfigurado ? 'supabase' : 'local', erroSync,
    prefs, setPrefs, atualizarGestao, salvarRegistro, removerRegistro,
    salvarOperacao, removerOperacao, restaurarDemo, limparTudo, importarDados,
  }), [dados, carregando, precisaInicio, temDadosLocais, importarDadosLocais, usuario,
    entrar, cadastrar, sair, iniciarGestao, carregarDemonstracao, erroSync, prefs, setPrefs, atualizarGestao, salvarRegistro,
    removerRegistro, salvarOperacao, removerOperacao, restaurarDemo, limparTudo, importarDados]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore deve ser usado dentro de <StoreProvider>');
  return ctx;
}
