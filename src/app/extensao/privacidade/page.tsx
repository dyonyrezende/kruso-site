// Política de privacidade da extensão "Alerta de Live". É a URL informada na Chrome Web Store
// (https://SEU-SITE/extensao/privacidade). Precisa descrever exatamente o que a versão publicada faz e dizer o mesmo
// que privacy/privacy.html, dentro da extensão: ao mudar a extensão, atualize as duas (e a data) antes de enviar a
// nova versão para a loja.
import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, STREAMER_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: "Política de privacidade da extensão Alerta de Live",
  description:
    "Como a extensão Alerta de Live trata seus dados: sem a conexão com o site, nada sai do navegador; conectada, ela envia ao site só quais plataformas estão com a live tocando.",
};

export default function ExtensionPrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl">
      <p className="mb-2 text-sm font-extrabold uppercase tracking-[0.18em] text-blush-400">extensão alerta de live</p>
      <h1 className="text-4xl font-semibold text-blush-50 sm:text-5xl">Política de Privacidade</h1>
      <p className="mt-3 text-ink-400">
        Extensão “Alerta de Live — {STREAMER_NAME}” para Google Chrome e Microsoft Edge (versão 1.6)
        <br />
        Última atualização: 29 de novembro de 2026
      </p>

      <div className="card my-8 space-y-3 border-l-4 border-l-blush-400">
        <p className="text-blush-100">
          <b>Resumo:</b> sem a conexão com o site, nada sai do seu navegador: a extensão só se conecta à Twitch para saber se
          a live começou, e tudo o que ela guarda fica no seu computador.
        </p>
        <p className="text-blush-100">
          A conexão com o site, para ganhar Kruso Points, é <b>opcional</b>. Se você conectar, a extensão envia ao site, uma
          vez por minuto e só enquanto a live estiver tocando, quais plataformas estão com a live tocando (por exemplo,
          “twitch”). Ela não envia endereços, histórico de navegação nem o conteúdo das páginas. Não vendemos nem
          compartilhamos dados e não usamos analytics, anúncios ou rastreamento.
        </p>
      </div>

      <div className="prose-cute">
        <h2>1. O que a extensão faz</h2>
        <p>
          De tempos em tempos (a cada 1 a 10 minutos, você escolhe), a extensão verifica se o canal{" "}
          <a href="https://www.twitch.tv/camilakruso" target="_blank" rel="noopener noreferrer">camilakruso</a> está ao vivo
          na Twitch. Quando a live começa, ela mostra uma notificação e abre a live em uma aba. Se você ligar a opção, ela
          também recarrega a aba da live de tempos em tempos para o vídeo não travar.
        </p>
        <p>
          Se você conectar a extensão à sua conta deste site, ela também avisa o site enquanto a live estiver tocando no seu
          navegador, para você ganhar Kruso Points mesmo sem falar no chat (seção 3).
        </p>

        <h2>2. O que fica guardado no seu navegador</h2>
        <p>A extensão usa o armazenamento interno do navegador (<code>chrome.storage</code>).</p>
        <table>
          <thead>
            <tr><th>Dado</th><th>Para quê</th><th>Onde fica</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Suas preferências (notificar, abrir automaticamente, intervalo de verificação, recarregamento automático)</td>
              <td>Lembrar como você configurou a extensão</td>
              <td>
                No navegador. Se a sincronização do navegador estiver ligada, o próprio Chrome/Edge copia as preferências para
                os seus outros dispositivos, conforme a política de privacidade do Google ou da Microsoft.
              </td>
            </tr>
            <tr>
              <td>Último status do canal (se está ao vivo, título e jogo da live, número de espectadores, foto e nome do canal, horário da última verificação)</td>
              <td>Mostrar o status no ícone da extensão e não avisar a mesma live duas vezes</td>
              <td>Só neste computador</td>
            </tr>
            <tr>
              <td>Horário em que cada aba da live terminou de carregar</td>
              <td>Saber quando recarregar a aba (opção de recarregamento automático)</td>
              <td>Só neste computador, e é apagado quando o navegador é fechado</td>
            </tr>
            <tr>
              <td>Chaves da API oficial da Twitch (ID e segredo do cliente), se você informar</td>
              <td>Recurso opcional, que não aparece nas configurações desta versão: consultar a API oficial em vez da página pública</td>
              <td>Só neste computador. Não são sincronizadas e só são enviadas à própria Twitch, para obter a autorização de acesso.</td>
            </tr>
            <tr>
              <td>Só com a conexão com o site: o código da conexão (um token criado pelo site quando você autoriza)</td>
              <td>Identificar a sua conta nos avisos enviados ao site</td>
              <td>Só neste computador. Não é sincronizado e só é enviado ao próprio site.</td>
            </tr>
            <tr>
              <td>
                Só com a conexão com o site: nome, foto e saldo de Kruso Points da sua conta, e o resultado da última
                conferência (quais plataformas estavam ao vivo e tocando)
              </td>
              <td>Mostrar seus Kruso Points e se a live está contando, no ícone da extensão e nas configurações</td>
              <td>Só neste computador</td>
            </tr>
          </tbody>
        </table>

        <h2>3. Kruso Points: a conexão com o site (opcional)</h2>
        <p>
          Ela só acontece se você clicar em <strong>Conectar ao site</strong>, nas configurações da extensão, permitir o acesso e
          autorizar neste site, já logado na sua conta. Enquanto a extensão estiver conectada, uma vez por minuto ela:
        </p>
        <ul>
          <li>pergunta ao site em quais plataformas a live está no ar (informação pública, que não diz nada sobre você);</li>
          <li>
            se alguma estiver, procura entre as suas abas as que estão na live da {STREAMER_NAME}, pelo endereço (o canal dela
            na Twitch ou na Kick, ou o vídeo da live no YouTube);
          </li>
          <li>
            só nessas abas, confere se o vídeo principal está tocando (não está pausado nem travado) e, no YouTube, qual vídeo
            está carregado. Som desligado e aba em segundo plano contam;
          </li>
          <li>
            se a live estiver tocando, envia ao site o código da conexão e a lista das plataformas que estão tocando, por
            exemplo <code>[&quot;twitch&quot;, &quot;kick&quot;]</code>. Sem live tocando, nada é enviado.
          </li>
        </ul>
        <p>
          A extensão <strong>não</strong> envia ao site endereços, títulos de páginas, histórico de navegação, o que aparece nas
          páginas nem o que você digita. O resultado da conferência de cada aba é usado na hora e descartado.
        </p>
        <p>
          No site, esses avisos viram minutos assistidos e Kruso Points, como descreve a{" "}
          <Link href="/privacidade">política de privacidade do site</Link>. Para parar, clique em <strong>Desconectar</strong>{" "}
          nas configurações da extensão ou em <Link href="/conta">Minha conta</Link>. Ao desconectar pela extensão, o código da
          conexão é apagado e deixa de valer no site, e as permissões opcionais (seção 6) são devolvidas.
        </p>

        <h2>4. Com quem a extensão se comunica</h2>
        <ul>
          <li>
            <code>www.twitch.tv</code>: lê a página pública do canal para saber se ele está ao vivo. Essa consulta é feita{" "}
            <strong>sem os cookies da sua conta</strong>, então a Twitch não a associa ao seu login.
          </li>
          <li><code>static-cdn.jtvnw.net</code>: baixa a foto do canal para mostrar na notificação.</li>
          <li><code>api.twitch.tv</code> e <code>id.twitch.tv</code>: só se as chaves opcionais da API oficial estiverem configuradas.</li>
          <li>
            Este site: só se você conectar a extensão a ele (seção 3). Essas chamadas também são feitas sem cookies: a extensão
            se identifica só pelo código da conexão.
          </li>
        </ul>
        <p>
          A extensão não se conecta aos servidores da Kick nem do YouTube: ela só confere as abas que você já tem abertas.
          Como em qualquer acesso a um site, a Twitch e este site recebem informações técnicas da conexão (como o endereço IP
          e o navegador usado). A Twitch as trata conforme a{" "}
          <a href="https://www.twitch.tv/p/legal/privacy-notice/" target="_blank" rel="noopener noreferrer">política de privacidade da Twitch</a>.
          Nenhuma informação é enviada a outras empresas.
        </p>

        <h2>5. Abas do navegador</h2>
        <p>
          Para não abrir a live duas vezes e para o recarregamento automático, a extensão confere se já existe uma aba aberta
          no canal da Twitch. Com a conexão com o site, ela também confere o endereço das abas da Kick e do YouTube para achar
          a live (seção 3). Ela só consegue ver o endereço de abas desses sites. Nenhum endereço é guardado ou enviado, e a
          extensão não lê o conteúdo das páginas nem o seu histórico de navegação: nas abas da live, ela só confere o estado do
          vídeo.
        </p>

        <h2>6. Permissões que a extensão pede</h2>
        <ul>
          <li>
            <strong>Alarmes</strong> (<code>alarms</code>): agendar a verificação periódica da live, o recarregamento automático e
            a conferência de minuto em minuto da conexão com o site.
          </li>
          <li><strong>Notificações</strong> (<code>notifications</code>): avisar que a live começou.</li>
          <li><strong>Armazenamento</strong> (<code>storage</code>): guardar os dados da seção 2.</li>
          <li>
            <strong>Identidade</strong> (<code>identity</code>): abrir a janela do site onde você autoriza a conexão e receber o
            código da conexão. Não dá acesso à sua conta Google nem ao seu e-mail.
          </li>
          <li>
            <strong>Scripts</strong> (<code>scripting</code>): com a conexão com o site, conferir nas abas da live se o vídeo está
            tocando (seção 3). Não é usada em nenhuma outra página.
          </li>
          <li>
            <strong>Acesso a <code>twitch.tv</code> e <code>static-cdn.jtvnw.net</code></strong>: verificar a live, baixar a
            foto do canal e reconhecer a aba da live (seções 4 e 5).
          </li>
          <li>
            <strong>Acesso opcional a <code>kick.com</code>, <code>youtube.com</code> e a este site</strong>: só é pedido quando
            você clica em <strong>Conectar ao site</strong>, para reconhecer a aba da live na Kick e no YouTube e falar com o
            site. É devolvido quando você desconecta.
          </li>
        </ul>

        <h2>7. O que a extensão não faz</h2>
        <ul>
          <li>Não vende nem transfere dados para terceiros.</li>
          <li>Não usa dados para publicidade, perfis de usuário ou análise de crédito.</li>
          <li>Não usa ferramentas de análise, rastreadores ou cookies próprios.</li>
          <li>Não baixa nem executa código de fora da extensão.</li>
        </ul>
        <p>
          O uso de informações por esta extensão segue a{" "}
          <a href="https://developer.chrome.com/docs/webstore/program-policies" target="_blank" rel="noopener noreferrer">
            Política de Dados do Usuário da Chrome Web Store
          </a>
          , incluindo os requisitos de Uso Limitado.
        </p>

        <h2>8. Como apagar os dados</h2>
        <p>
          Remover a extensão do navegador apaga tudo o que ela guardou. Você também pode desligar a notificação, a abertura
          automática e o recarregamento a qualquer momento, pelo ícone da extensão ou nas configurações. Os minutos e Kruso
          Points já registrados ficam na sua conta do site, que você pode excluir em <Link href="/conta">Minha conta</Link>.
        </p>

        <h2>9. Seus direitos (LGPD)</h2>
        <p>
          Sem a conexão com o site, nenhum dado pessoal chega ao desenvolvedor. Com a conexão, os dados ficam na sua conta do
          site: você pode consultá-los, desconectar a extensão e excluir a conta em <Link href="/conta">Minha conta</Link>. Para
          outros pedidos ou dúvidas sobre privacidade, escreva para o e-mail abaixo.
        </p>

        <h2>10. Sobre a extensão</h2>
        <p>
          A extensão é publicada com autorização da streamer {STREAMER_NAME}. Ela não é afiliada, patrocinada nem endossada pela
          Twitch, pela Kick nem pelo YouTube. Twitch é uma marca da Twitch Interactive, Inc. YouTube é uma marca do Google LLC.
        </p>

        <h2>11. Mudanças nesta política</h2>
        <p>
          Se a extensão passar a tratar dados de outra forma, esta página será atualizada antes da nova versão ser publicada,
          com a data de atualização no topo.
        </p>

        <h2>12. Contato</h2>
        <p>
          Dúvidas, pedidos ou problemas: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </article>
  );
}
