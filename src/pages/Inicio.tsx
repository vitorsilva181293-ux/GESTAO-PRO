import { ArrowRight, BarChart3, Cloud, CloudOff, ShieldCheck, Sparkles, Target, Upload, Wallet } from 'lucide-react';
type InicioProps = {
  modo: 'supabase' | 'local';
  erroSync: string | null;
  temDadosLocais?: boolean;
  onImportarDadosLocais?: () => void;
  onComecarDoZero: () => void;
  onCarregarDemo: () => void;
};

export function Inicio({ modo, erroSync, temDadosLocais = false, onImportarDadosLocais, onComecarDoZero, onCarregarDemo }: InicioProps) {
  return (
    <main className="onboarding-shell">
      <div className="onboarding-orb orb-one" /><div className="onboarding-orb orb-two" />
      <header className="onboarding-topbar">
        <div className="brand-lockup onboarding-brand"><span className="brand-symbol"><Wallet size={19} /></span><span className="brand-name">gestão<span>pro</span></span></div>
        <span className="onboarding-save-status">{modo === 'supabase' && !erroSync ? <Cloud size={14} /> : <CloudOff size={14} />}{erroSync ? 'Conexão indisponível' : modo === 'supabase' ? 'Sincronização configurada' : 'Salvo neste dispositivo'}</span>
      </header>

      <div className="onboarding-content">
        <section className="onboarding-intro">
          <div className="onboarding-kicker"><span /><Sparkles size={13} /> SUA GESTÃO COMEÇA AQUI</div>
          <h1>Mais clareza para<br /><span>cada decisão.</span></h1>
          <p className="onboarding-lead">Acompanhe sua banca, entenda seu ritmo e mantenha seus resultados organizados em um só lugar.</p>
          <div className="onboarding-highlights">
            <div><span className="highlight-icon"><Target size={17} /></span><span><strong>Metas com contexto</strong><small>Progresso calculado a partir da sua banca real.</small></span></div>
            <div><span className="highlight-icon"><BarChart3 size={17} /></span><span><strong>Resultados em perspectiva</strong><small>Compare o realizado com a projeção da gestão.</small></span></div>
            <div><span className="highlight-icon"><ShieldCheck size={17} /></span><span><strong>Seus dados no seu ritmo</strong><small>Comece localmente e exporte um backup quando quiser.</small></span></div>
          </div>
        </section>

        <section className="onboarding-choice-card" aria-labelledby="onboarding-title">
          <div className="choice-card-overline">PRIMEIRO PASSO</div>
          <h2 id="onboarding-title">Como você quer começar?</h2>
          <p>Escolha uma opção. Você pode carregar a demonstração depois em Ajustes.</p>

          {temDadosLocais && onImportarDadosLocais && <button className="start-option start-local" onClick={onImportarDadosLocais}>
            <span className="start-option-icon"><Upload size={18} /></span>
            <span className="start-option-copy"><strong>Importar dados deste navegador</strong><small>Copie a gestão local para esta conta do Supabase.</small><em>Você verá a gestão atual antes de continuar usando os dados.</em></span>
            <span className="start-option-arrow"><ArrowRight size={17} /></span>
          </button>}

          <button className="start-option start-empty" onClick={onComecarDoZero}>
            <span className="start-option-icon"><Wallet size={18} /></span>
            <span className="start-option-copy"><strong>Começar do zero</strong><small>Uma gestão vazia, pronta para seus dados reais.</small><em>Banca inicial de R$ 1.000 · meta 20% · stop 10%</em></span>
            <span className="start-option-arrow"><ArrowRight size={17} /></span>
          </button>

          <button className="start-option start-demo" onClick={onCarregarDemo}>
            <span className="start-option-icon"><BarChart3 size={18} /></span>
            <span className="start-option-copy"><strong>Explorar demonstração</strong><small>Veja o Dashboard preenchido com dados fictícios.</small><em>30 dias de exemplo · não representa resultados reais</em></span>
            <span className="start-option-arrow"><ArrowRight size={17} /></span>
          </button>

          <div className="onboarding-privacy"><ShieldCheck size={15} /><span>Os dados de demonstração são fictícios. Você poderá apagar ou substituir tudo em Ajustes.</span></div>
          {erroSync && <div className="onboarding-warning"><CloudOff size={15} /><span>Não foi possível conectar ao Supabase agora. A escolha será salva neste dispositivo. {erroSync}</span></div>}
        </section>
      </div>
      <footer className="onboarding-footer"><span>GESTÃO PRO</span><i /><span>Organização para acompanhar sua banca</span></footer>
    </main>
  );
}
