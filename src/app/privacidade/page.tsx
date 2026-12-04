import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, PLATFORM_INFO, STREAMER_NAME, YOUTUBE_ENABLED } from "@/lib/config";
import { CHAT_PLATFORMS, platformList } from "@/lib/platform-text";

export const metadata: Metadata = { title: "Política de privacidade do site" };

export default function PrivacidadePage() {
  return (
    <article className="mx-auto max-w-3xl">
      <p className="mb-2 text-sm font-extrabold uppercase tracking-[0.18em] text-blush-400">site</p>
      <h1 className="text-4xl font-semibold text-blush-50 sm:text-5xl">Política de Privacidade</h1>
      <p className="mt-3 text-ink-400">Cantinho da {STREAMER_NAME} • Última atualização: 4 de dezembro de 2026</p>

      <div className="card my-8 border-l-4 border-l-blush-400">
        <p className="text-blush-100">
          <b>Resumo:</b> para contar seus Kruso Points, o site guarda as contas que você conecta ({platformList("nome", "e")}), o tempo
          que você assistiu às lives e o que você resgatou. Não vendemos nem compartilhamos seus dados, não mostramos anúncios
          e você pode excluir sua conta quando quiser.
        </p>
      </div>

      <div className="prose-cute">
        <p>
          Esta política vale para o site. A extensão “Alerta de Live” tem uma{" "}
          <Link href="/extensao/privacidade">política própria</Link>.
        </p>

        <h2>1. Dados que guardamos</h2>
        <table>
          <thead>
            <tr><th>Dado</th><th>Para quê</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Das contas que você conecta ({platformList("nome", "e")}): ID, nome de usuário, nome de exibição e foto de perfil</td>
              <td>Identificar você e reconhecer sua presença nas lives</td>
            </tr>
            <tr>
              <td>Minutos assistidos em cada plataforma e em cada live</td>
              <td>Calcular seus Kruso Points e montar o ranking</td>
            </tr>
            <tr>
              <td>Saldo e histórico de Kruso Points, resgates e o texto que você escreve ao resgatar (ex: seu nick num jogo)</td>
              <td>Funcionamento da lojinha e entrega das recompensas</td>
            </tr>
            <tr>
              <td>Baús que você abriu, o prêmio de cada um, o nick do char que recebe as Rubini Coins e seus Kruso Points Boost (quando foram ativados e quanto tempo falta)</td>
              <td>Entregar os prêmios dos baús e dobrar seus Kruso Points enquanto um boost está ativo</td>
            </tr>
            <tr>
              <td>Horário da última mensagem no chat ({CHAT_PLATFORMS.map((p) => PLATFORM_INFO[p].name).join("/")}) e do último sinal da extensão, se conectada</td>
              <td>Saber se você estava na live naquele minuto. Não guardamos o conteúdo das mensagens.</td>
            </tr>
            <tr>
              <td>Cookie de sessão</td>
              <td>Manter você conectado. É essencial e não serve para rastreamento.</td>
            </tr>
          </tbody>
        </table>
        <p>
          Não pedimos e-mail, senha, telefone, endereço ou documento. O login acontece na própria plataforma (
          {YOUTUBE_ENABLED ? "Twitch, Kick ou Google" : platformList("nome", "ou")}), e o site só usa e guarda os dados da tabela acima. A Kick pode enviar também o e-mail da
          conta, que é ignorado. Seus tokens de acesso não ficam guardados: só usamos o token na hora do login para descobrir
          quem você é.
        </p>

        <h2>2. Como contamos o tempo assistido</h2>
        <ul>
          <li><strong>Twitch:</strong> a lista pública de quem está conectado ao chat da live, que a Twitch fornece à streamer.</li>
          <li><strong>{platformList("nome", "e", CHAT_PLATFORMS)}:</strong> quem manda mensagem no chat da live conta como presente por alguns minutos.</li>
          <li>
            <strong>Extensão (opcional):</strong> se você conectar a extensão à sua conta, ela informa de minuto em minuto em
            quais plataformas a live está tocando no seu navegador (vídeo pausado não conta). Detalhes na{" "}
            <Link href="/extensao/privacidade">política da extensão</Link>.
          </li>
        </ul>

        <h2>3. Com quem compartilhamos</h2>
        <p>
          Com ninguém para fins comerciais. Seu nome de exibição, sua foto e suas horas aparecem no ranking público. A
          streamer vê seus resgates e o texto que você escreve ao resgatar, para poder entregar a recompensa. Os dados ficam
          guardados no provedor de hospedagem do site.
        </p>
        <p>
          O site usa as APIs {platformList("de", "e")}.
          {YOUTUBE_ENABLED && (
            <>
              {" "}O uso do YouTube segue os{" "}
              <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">Termos de Serviço do YouTube</a> e a{" "}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Política de Privacidade do Google</a>.
              Você pode remover o acesso do site à sua conta Google em{" "}
              <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</a>.
            </>
          )}
        </p>

        <h2>4. Por quanto tempo guardamos</h2>
        <p>
          Enquanto sua conta existir. Ao desconectar uma plataforma, apagamos a conta dela e os sinais de presença ligados a
          ela. Ao excluir sua conta, apagamos tudo: perfil, contas conectadas, horas, Kruso Points, baús, boosts e resgates.
        </p>

        <h2>5. Seus direitos (LGPD)</h2>
        <p>
          Você pode ver seus dados na página <Link href="/conta">Minha conta</Link>, desconectar plataformas e excluir sua conta
          lá mesmo, a qualquer momento. Para outros pedidos (cópia dos dados, correção ou dúvidas), escreva para{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>

        <h2>6. Segurança</h2>
        <p>
          A conexão com o site é criptografada (HTTPS). Os tokens das contas da streamer, usados para ler o chat, ficam
          guardados criptografados. Ainda assim, nenhum sistema é 100% seguro: se algo acontecer, avisaremos.
        </p>

        <h2>7. Crianças</h2>
        <p>
          O site segue a idade mínima das plataformas de live (13 anos {YOUTUBE_ENABLED ? "na Twitch e no YouTube" : "na Twitch"}). Menores de 18 anos devem usar o
          site com o conhecimento dos responsáveis.
        </p>

        <h2>8. Mudanças</h2>
        <p>Quando esta política mudar, a data no topo será atualizada. Mudanças importantes serão avisadas no site.</p>

        <h2>9. Contato</h2>
        <p>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </article>
  );
}
