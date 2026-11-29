# Gestão PRO

PWA responsivo para acompanhamento de banca, resultados diários, operações, saques, metas, drawdown e relatórios. Interface em pt-BR e moeda BRL. Feito com React, TypeScript, Vite e Supabase opcional.

## Executar no StackBlitz

1. Importe este repositório no StackBlitz pelo botão **Import from GitHub** ou abra `https://stackblitz.com/github/<usuario>/<repositorio>`.
2. O StackBlitz instala as dependências e executa `npm run dev` automaticamente. Se necessário, abra o terminal e rode `npm install` e `npm run dev`.
3. Sem configuração do Supabase, o app funciona em modo local usando `localStorage`.

Na primeira abertura, a pessoa escolhe entre começar com uma gestão vazia ou explorar os dados fictícios de demonstração. Nenhum registro de exemplo é criado sem essa escolha. Se houver uma gestão local antiga no navegador ao habilitar o Supabase, o app oferece importá-la explicitamente para a conta.

Também pode rodar localmente com Node.js 22.12+: `npm install` e `npm run dev`. Valide a build de produção com `npm run build` e execute os testes do motor com `npm test`.

## Publicar e instalar permanentemente (GitHub Pages)

O workflow `.github/workflows/deploy-pages.yml` constrói e publica o PWA no GitHub Pages quando a branch `main` é atualizada (após integrar a branch de trabalho). Para o build apontar para o caminho do repositório, a configuração seleciona automaticamente `/GESTAO-PRO/` no GitHub Actions.

1. Em **Settings → Secrets and variables → Actions → Variables**, crie as variáveis de repositório `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Use a URL do projeto e somente a chave pública `publishable` (nunca uma chave `service_role`/`secret`).
2. Em **Settings → Pages**, selecione **GitHub Actions** como fonte de publicação.
3. Aguarde a conclusão do workflow **Deploy Gestão PRO PWA**. O endereço permanente será `https://vitorsilva181293-ux.github.io/GESTAO-PRO/`.
4. No Supabase, defina esse endereço como **Site URL** e adicione-o à lista de redirecionamentos permitidos do Auth.
5. Abra o endereço HTTPS no celular e use **Instalar app** no Chrome Android ou **Compartilhar → Adicionar à Tela de Início** no Safari do iPhone.

## Supabase (opcional)

1. Em um projeto Supabase novo, habilite **Authentication → Email** e execute `schema.sql` no SQL Editor. As tabelas usam RLS e isolam cada linha por `auth.uid()`.
2. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` como variáveis de ambiente (no StackBlitz, em **Project Settings / Environment Variables**; localmente, em `.env.local`) e reinicie o servidor. Use apenas a chave pública/anon no cliente; nunca coloque `service_role` no PWA.
3. No app, crie uma conta com e-mail e senha. Se a confirmação de e-mail estiver habilitada no Supabase, confirme o link antes de entrar.

Se você já executou o schema antigo, **não rode o novo `schema.sql` por cima**: crie/confirme sua conta no app, abra `migrations/20261124_secure_single_user.sql`, substitua `SUBSTITUA_PELO_EMAIL_DA_CONTA` pelo e-mail da conta proprietária e execute esse script no SQL Editor. Ele atribui os dados legados a essa conta e remove as políticas públicas antigas.

Sem variáveis Supabase, o app permanece local e não exige login. O cache de uma conta Supabase é separado por usuário neste navegador.

## Regras de negócio preservadas

- A meta diária tem destaque no Dashboard e o progresso segue `(banca real − banca inicial) ÷ (banca necessária − banca inicial)`, limitado a 0%–100%; sem crescimento fica em 0%.
- As fórmulas centrais ficam em `src/lib/calc.ts` e são compartilhadas entre as telas.
- O registro pode receber saldo final para derivar o resultado real; o resultado é ajustável e somente `resultado_real` é persistido.
- A banca inicial é bloqueada após o primeiro resultado. Mudar a data inicial exige confirmação e não pode esconder dias com registros.
- `formatPercent` recebe fração (0–1); `formatPercentPoints` recebe pontos percentuais.
- Preferências de formatação usam pt-BR e BRL; operações e saques aparecem em atividade/resumos sem alterar a regra de cálculo da banca.
