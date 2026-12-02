# Como publicar o Plenário de bolso (você mesmo, no seu Mac)

Tudo no plano grátis (Spark). Nenhum passo pede cartão. Se algum pedir, pare.

## 1. No console do Firebase (navegador), uns 10 minutos
1. Projeto `plenariopocket` (já criado; o `.firebaserc` já aponta para ele).
   Se o Google Analytics estiver ligado, pode desligar em Integrações (o site não usa).
2. **Firestore Database** → Criar banco → modo **produção** → local `southamerica-east1` (São Paulo).
3. **Authentication** → Começar → **Anônimo** → Ativar. Nenhum outro provedor.
4. Engrenagem → **Configurações do projeto** → Seus apps → ícone **</>** (Web) → apelido `site`.
   Só registrar. Não precisa copiar nada: o Hosting entrega essa configuração sozinho.
5. Chave do reCAPTCHA (agora faz parte do **Google Cloud Fraud Defense**): Google Cloud Console
   do mesmo projeto → **Segurança → Fraud Defense** (console.cloud.google.com/security/recaptcha).
   Se pedir para **ativar o Fraud Defense**, ative: isso só liga a API do reCAPTCHA e não pede
   cartão (plano grátis Essentials, 10 mil checagens por mês). Depois: aba **Chaves** → Criar chave →
   tipo de aplicativo **Web** → domínios `plenariopocket.web.app`, `plenariopocket.firebaseapp.com`
   e `localhost` (deixe a verificação de domínio ligada) → tipo **baseada em pontuação** (o padrão),
   sem caixa de seleção e sem desafios → Criar chave. Copie o ID da chave para `appCheckSiteKey`
   em `public/firebase-config.js`.
6. Firebase → **App Check** → Apps → seu app web → **reCAPTCHA Enterprise** → cole o mesmo ID → Salvar.
   Ainda **não** clique em "Aplicar" (enforce); isso é o passo 4 abaixo.

## 2. No Terminal do Mac
```
cd plenariopocket        # a pasta do clone
npm install
npx firebase login              # o .firebaserc já aponta para o projeto plenariopocket
npm run test:rules              # 16 testes das regras, todos devem passar
npx firebase deploy --only firestore:rules
npx firebase hosting:channel:deploy previa --expires 7d
```
O último comando mostra um endereço de prévia (`plenariopocket--previa-xxxx.web.app`) que some em 7 dias.
Abra, confira retratos, plenário e feed, toque numa reação de notícia e veja a contagem subir.
Tocar de novo no mesmo emoji desfaz. Uma reação a cada 3 segundos.

## 3. Publicar de verdade
```
npx firebase deploy --only hosting
```
Endereço final: `https://plenariopocket.web.app`

## 4. Ligar a proteção contra bots
Firebase → **App Check** → APIs → **Authentication** → Aplicar. Só essa.
A partir daí, só o seu site (com token do reCAPTCHA) consegue criar id anônimo, e cada id
só reage uma vez por item. **Não** aplique no Cloud Firestore: isso faria todo visitante carregar
o reCAPTCHA só para ler as contagens. Do jeito que está, quem só lê não fala com o Google.

## Bom saber
- O reCAPTCHA é grátis até 10 mil checagens por mês. Passando disso, o Google recusa em vez de cobrar.
- Leituras: cada visita lê só as contagens dos itens que já têm reação. O plano grátis dá 50 mil leituras por dia.
- Ids anônimos se acumulam no Authentication. Não têm nada pessoal; dá para ignorar.
- Dados ao vivo da Câmara: função agendada exige o plano pago (Blaze). De graça: uma rotina no GitHub
  Actions que baixa a API e republica `public/data/`. Ainda não montada.
