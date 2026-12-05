# Cantinho da camilakruso

Site da comunidade: quem assiste às lives na **Twitch** ou na **Kick** ganha **Kruso Points** (a moeda
do site, com o ícone da moeda K em `public/assets/moeda-k.svg`) por minuto assistido e troca na **lojinha** ou em **baús**. Também hospeda as páginas da extensão **Alerta de Live**, incluindo a política de
privacidade usada na Chrome Web Store (`/extensao/privacidade`).

O **YouTube está pronto, mas desligado por enquanto**. Para ligar, acrescente `"youtube"` em `PLATFORMS`
([src/lib/config.ts](src/lib/config.ts)) e preencha as chaves do Google. Login, contagem, painel e textos acompanham.
A extensão já está pronta para ele desde a versão 1.7.0 (ela só confere as plataformas que o `/api/live` informa), e
as políticas da extensão (`/extensao/privacidade` e `privacy/privacy.html`) já descrevem o YouTube.

Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind CSS 4 + Postgres (Drizzle ORM).

## Rodar no computador

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Não precisa configurar nada para testar:

- o banco é um Postgres embutido (PGlite) gravado em `.data/pglite` (apague a pasta para começar do zero);
- em **Entrar** aparecem os botões "Entrar como viewer/streamer de teste";
- no **Painel** (streamer de teste) há a seção **Testes**: criar itens de exemplo, ligar uma live simulada nas
  plataformas em uso e simular 10 minutos assistindo.

Para usar o login de verdade e contar as lives reais, copie `.env.example` para `.env.local` e preencha as chaves
(passo a passo abaixo).

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Site em modo de desenvolvimento (com o contador de pontos embutido) |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run typecheck` / `npm run lint` | Verificações |
| `npm run db:generate` | Gera uma migração SQL depois de mudar `src/lib/db/schema.ts` |
| `npm run worker` | Contador de pontos separado (para quando o site roda em mais de uma instância) |

## Como os pontos funcionam

Uma vez por minuto o contador ([src/lib/points/engine.ts](src/lib/points/engine.ts)):

1. atualiza o status da live em cada plataforma;
2. junta quem estava presente naquele minuto:
   - **Twitch**: a lista de quem está conectado ao chat (`Get Chatters`), que inclui quem assiste sem falar. Precisa
     da conta da streamer ou de uma moderadora conectada no painel;
   - **Kick** (e **YouTube**, se ligado): essas plataformas não informam quem está assistindo. Quem manda mensagem no chat conta como
     presente por N minutos (padrão 10, ajustável no painel). Kick por webhook, YouTube lendo o chat da live;
   - **Extensão** (todas as plataformas): com a extensão conectada à conta, ela avisa de minuto em minuto em quais
     plataformas a live está tocando (ver "Extensão" abaixo);
3. soma 1 minuto em cada plataforma onde a pessoa estava (para mostrar as horas por plataforma) e dá os pontos
   **uma vez por minuto**: assistir em duas plataformas ao mesmo tempo não conta em dobro. O ranking e o total da
   conta também contam cada minuto uma vez só (tabela `attendance`).

Cada minuto é processado uma única vez (tabela `ticks`), mesmo com dois contadores rodando. Só ganha pontos quem
conectou a conta da plataforma ao site.

## Configurar as plataformas

Troque `SITE_URL` pelo endereço do site (em desenvolvimento, `http://localhost:3000`).

**Twitch** ([dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps))
1. Registre um app (cliente Confidencial).
2. URL de redirecionamento OAuth: `SITE_URL/api/auth/twitch/callback`.
3. Copie o Client ID e gere o segredo para `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET`.
4. No painel do site, em **Canais e contagem**, conecte a conta da streamer (ou de uma moderadora) na Twitch.

**Kick** ([kick.com/settings/developer](https://kick.com/settings/developer))
1. Crie um app com Redirect URL `SITE_URL/api/auth/kick/callback`.
2. Ative **Enable Webhooks** com a URL `SITE_URL/api/webhooks/kick`. Precisa ser um endereço público:
   em desenvolvimento, use um túnel (ngrok, Cloudflare Tunnel).
3. Preencha `KICK_CLIENT_ID` / `KICK_CLIENT_SECRET` e conecte o canal da streamer no painel. O site se inscreve
   sozinho nos eventos de chat. A Kick cancela a inscrição se o webhook falhar por mais de um dia: nesse caso,
   conecte o canal de novo.

**YouTube** (desligado por enquanto) ([console.cloud.google.com](https://console.cloud.google.com))
1. Crie um projeto, ative a **YouTube Data API v3** e configure a tela de consentimento OAuth.
2. Crie um **ID do cliente OAuth** (Aplicativo da Web) com o URI de redirecionamento
   `SITE_URL/api/auth/youtube/callback`.
3. Preencha `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` e conecte, no painel, a conta Google dona do canal.
4. O escopo `youtube.readonly` é "sensível": enquanto o app não for verificado pelo Google, só os usuários de teste
   cadastrados no projeto conseguem entrar com YouTube. Para abrir para todo mundo, envie o app para verificação
   (pede a política de privacidade `SITE_URL/privacidade` e a página inicial).
5. A leitura do chat gasta cota da API do YouTube (cota diária limitada no plano gratuito). O site lê no máximo a
   cada 20 s.

**Quem é administradora**: `ADMIN_ACCOUNTS` (padrão `twitch:camilakruso,kick:camilakruso`). Ao entrar com uma dessas
contas, a pessoa ganha acesso ao painel.

## Baús

`/baus`: a pessoa escolhe um baú, paga com Kruso Points e um carrossel gira até o prêmio. O sorteio é feito no
servidor ([src/lib/chests.ts](src/lib/chests.ts)), com as chances do painel; o carrossel só mostra o resultado.

- **Os 4 baús** (Comum, Raro, Místico e Diamante, imagens em `public/assets/caixas/`) e seus prêmios entram pela
  migração `drizzle/0004_baus_iniciais.sql`, escondidos e com preço e chances zerados.
- **Painel → Baús**: preço, chance de cada prêmio (em %, com uma casa decimal) e "Baú no site". Para ir ao ar, o preço
  precisa ser maior que zero e as chances precisam somar 100%. As chances aparecem para todo mundo em `/baus`.
- **Kruso Points Boost** (ícone `public/assets/kruso-boost.svg`, gerado por `scripts/arte/kruso-boost.mjs`): vai para
  Minha conta, onde a pessoa ativa quando quiser (um por vez). Ativo, cada minuto de live assistida rende os Kruso
  Points em dobro (linha "Kruso Points Boost na live de…" no histórico) até acabarem os minutos do boost.
- **Rubini Coins**: viram um resgate pendente no painel, com o preço do baú como custo. A pessoa informa o nick do char
  que recebe (logo depois do sorteio ou em Minha conta); o botão **Entregue** só libera com o nick. **Devolver Kruso
  Points** devolve o preço do baú.

## Extensão "Alerta de Live"

- **Publicada na Chrome Web Store** (ID `abcplconfdgfgailgfonoikdbglpihcf`). O ID e o link da loja ficam em
  [src/lib/config.ts](src/lib/config.ts) (`EXTENSION_STORE_ID`); `NEXT_PUBLIC_EXTENSION_URL` troca o link, se precisar.
- `/extensao`: página da extensão, com o botão **Adicionar ao Chrome**.
- `/extensao/privacidade`: política de privacidade da extensão. Use esta URL na Chrome Web Store. Ela descreve a
  versão 1.7 e diz o mesmo que `privacy/privacy.html` da extensão: **ao mudar o que a extensão faz, atualize as duas
  antes de publicar**.

A partir da versão 1.6, a extensão soma o tempo de quem assiste sem falar no chat (lado da extensão:
`extensao_camila/src/presence.js`). A versão 1.7 também reconhece a aba da live no YouTube, mas só confere o YouTube
quando ele estiver ligado aqui (o `/api/live` informa só as plataformas em uso). Protocolo:

1. **Conectar a conta**: a extensão chama `chrome.identity.launchWebAuthFlow` com
   `SITE_URL/extensao/conectar?redirect_uri=https://<ID-DA-EXTENSAO>.chromiumapp.org/&state=<aleatório>`.
   A pessoa autoriza e a extensão recebe `#token=ck_...&state=...`. O ID da loja é sempre aceito; outros IDs (como o
   da instalação manual, que o build da extensão mostra) vão em `EXTENSION_IDS`. Em produção, qualquer outro ID é
   recusado. Em desenvolvimento, sem `EXTENSION_IDS`, qualquer ID é aceito.
2. `GET SITE_URL/api/live`: status das lives nas plataformas em uso. No YouTube (se ligado) vem o `videoId` da live, que a extensão usa para
   reconhecer a aba certa (a Twitch e a Kick são reconhecidas pelo canal).
3. **Sinal de presença**: uma vez por minuto, só com a live **tocando** numa aba (vídeo não pausado e com o tempo
   avançando): `POST SITE_URL/api/extensao/heartbeat` com `Authorization: Bearer ck_...` e
   `{ "platforms": ["twitch", "kick"] }` (só as que estão tocando). O site só conta as que estão em uso e ao vivo.
4. `GET SITE_URL/api/extensao/me` devolve nome, foto e Kruso Points para mostrar no popup.
5. `DELETE SITE_URL/api/extensao/me`: a extensão desconectou; o token deixa de valer.

Com a live simulada do painel, o vídeo do YouTube (se ligado) é `aoVivoTeste` (`youtube.com/watch?v=aoVivoTeste`).

## Publicar o site

Precisa de um servidor Node que fique ligado (o contador roda a cada minuto) e de um Postgres:

- Railway, Render, Fly.io ou uma VPS rodando `npm run build && npm start`;
- Postgres gerenciado (Neon, Supabase, Railway) em `DATABASE_URL`. As migrações rodam sozinhas ao iniciar;
- `SESSION_SECRET` com 32+ caracteres aleatórios e `SITE_URL` com o domínio (https).

Em plataformas serverless (como a Vercel), o contador embutido não roda: use `WORKER_IN_PROCESS=false` e rode
`npm run worker` em outro serviço.

## Estrutura

```
src/app/            páginas (início, lojinha, ranking, conta, painel, extensão, termos, privacidade) e APIs
src/components/     cabeçalho, rodapé, ícones e peças visuais
src/lib/auth/       sessão e OAuth (Twitch, Kick, Google)
src/lib/platforms/  APIs de cada plataforma (status da live, chat, webhook da Kick)
src/lib/points/     contador de pontos, presença e regras
src/lib/db/         esquema do banco (Drizzle) e conexão
drizzle/            migrações SQL
```
