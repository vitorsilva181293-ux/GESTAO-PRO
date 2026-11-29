import { useState, type FormEvent } from 'react';
import { ArrowRight, Cloud, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, TrendingUp } from 'lucide-react';
import { Botao } from '../components/ui';

type AcessoProps = {
  onEntrar: (email: string, senha: string) => Promise<void>;
  onCadastrar: (email: string, senha: string) => Promise<boolean>;
  erroInicial?: string | null;
};

export function Acesso({ onEntrar, onCadastrar, erroInicial }: AcessoProps) {
  const [modo, setModo] = useState<'entrar' | 'cadastrar'>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  async function enviar(event: FormEvent) {
    event.preventDefault(); setErro(''); setMensagem('');
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado) return setErro('Informe seu e-mail.');
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.');
    setCarregando(true);
    try {
      if (modo === 'entrar') {
        await onEntrar(emailNormalizado, senha);
      } else {
        const sessaoCriada = await onCadastrar(emailNormalizado, senha);
        if (!sessaoCriada) setMensagem('Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre.');
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível autenticar. Confira seus dados e tente novamente.');
    } finally {
      setCarregando(false);
    }
  }

  function alternarModo() {
    setModo((atual) => atual === 'entrar' ? 'cadastrar' : 'entrar');
    setErro(''); setMensagem('');
  }

  return (
    <main className="auth-shell">
      <div className="auth-orb" />
      <header className="auth-topbar"><div className="auth-brand"><span className="brand-symbol"><TrendingUp size={19} /></span><span className="brand-name">gestão<span>pro</span></span></div><span className="auth-secure"><Cloud size={14} /> Sincronização privada</span></header>
      <section className="auth-card">
        <span className="auth-lock"><LockKeyhole size={19} /></span>
        <div className="auth-kicker">CONTA GESTÃO PRO</div>
        <h1>{modo === 'entrar' ? 'Entre na sua conta' : 'Crie sua conta'}</h1>
        <p className="auth-intro">{modo === 'entrar' ? 'Acesse sua gestão e continue acompanhando sua banca.' : 'Seus dados ficam isolados na sua conta e sincronizados com segurança.'}</p>
        {erroInicial && <div className="auth-message error" role="status">{erroInicial}</div>}
        <form onSubmit={(event) => void enviar(event)}>
          <label className="auth-field"><span>E-mail</span><span className="auth-input-wrap"><Mail size={16} /><input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" required /></span></label>
          <label className="auth-field"><span>Senha</span><span className="auth-input-wrap"><LockKeyhole size={16} /><input type={mostrarSenha ? 'text' : 'password'} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Mínimo de 8 caracteres" minLength={8} required /><button type="button" className="password-visibility" aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setMostrarSenha((atual) => !atual)}>{mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
          {erro && <div className="auth-message error" role="alert">{erro}</div>}
          {mensagem && <div className="auth-message success" role="status">{mensagem}</div>}
          <Botao tipo="submit" desabilitado={carregando}>{carregando ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : 'Criar conta'} <ArrowRight size={16} /></Botao>
        </form>
        <div className="auth-switch">{modo === 'entrar' ? 'Ainda não tem uma conta?' : 'Já tem uma conta?'} <button onClick={alternarModo}>{modo === 'entrar' ? 'Criar conta' : 'Entrar'}</button></div>
        <div className="auth-privacy"><ShieldCheck size={15} /><span>Seus registros são protegidos por políticas de acesso por usuário. A Gestão PRO não solicita dados bancários.</span></div>
      </section>
      <footer className="auth-footer">GESTÃO PRO <i /> Seus dados financeiros permanecem privados</footer>
    </main>
  );
}
