import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, STREAMER_NAME } from "@/lib/config";
import { platformList } from "@/lib/platform-text";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermosPage() {
  return (
    <article className="mx-auto max-w-3xl">
      <p className="mb-2 text-sm font-extrabold uppercase tracking-[0.18em] text-blush-400">site</p>
      <h1 className="text-4xl font-semibold text-blush-50 sm:text-5xl">Termos de uso</h1>
      <p className="mt-3 text-ink-400">Cantinho da {STREAMER_NAME} • Última atualização: 4 de dezembro de 2026</p>

      <div className="prose-cute mt-8">
        <p>
          Ao entrar no site, você concorda com estes termos e com a <Link href="/privacidade">política de privacidade</Link>.
          O site é um espaço da comunidade da {STREAMER_NAME} e não é afiliado {platformList("para", "ou")}.
        </p>

        <h2>1. Sua conta</h2>
        <ul>
          <li>Você entra com uma conta {platformList("de", "ou")} e pode conectar mais de uma plataforma.</li>
          <li>Cada pessoa deve ter um único perfil. Cada conta de plataforma só pode estar ligada a um perfil.</li>
          <li>Você pode desconectar plataformas e excluir sua conta a qualquer momento, na página Minha conta.</li>
        </ul>

        <h2>2. Kruso Points</h2>
        <ul>
          <li>Os Kruso Points são a moeda do site. Você ganha Kruso Points pelos minutos em que estava presente nas lives, conforme as regras mostradas no site.</li>
          <li>Assistir em mais de uma plataforma ao mesmo tempo não multiplica os Kruso Points.</li>
          <li>
            <strong>Os Kruso Points não têm valor em dinheiro</strong>: não podem ser comprados, vendidos, trocados por dinheiro nem
            transferidos para outra pessoa.
          </li>
          <li>
            A streamer pode mudar a quantidade de Kruso Points por minuto, corrigir saldos em caso de erro e ajustar a lojinha e os
            baús a qualquer momento.
          </li>
          <li>Se o site for encerrado, os Kruso Points deixam de existir, sem direito a compensação.</li>
        </ul>

        <h2>3. Lojinha</h2>
        <ul>
          <li>Os itens são recompensas oferecidas pela streamer, entregues por ela, geralmente durante as lives.</li>
          <li>Itens podem ter estoque, limite por pessoa e mudar de preço ou sair da lojinha.</li>
          <li>Se um resgate não puder ser entregue, a streamer devolve os Kruso Points.</li>
          <li>O texto que você escreve ao resgatar deve ser respeitoso: ele pode ser lido em live.</li>
        </ul>

        <h2>4. Baús</h2>
        <ul>
          <li>
            Os baús são abertos com Kruso Points. Cada baú mostra os prêmios possíveis e a chance de cada um, e o prêmio é sorteado
            pelo site na hora em que você abre.
          </li>
          <li>Alguns baús podem vir vazios. Os Kruso Points usados para abrir um baú não são devolvidos, a não ser que a entrega das Rubini Coins seja cancelada.</li>
          <li>
            <strong>Kruso Points Boost:</strong> depois que você ativa um boost em Minha conta, os Kruso Points de cada minuto de
            live assistida contam em dobro até acabar o tempo do boost. O tempo só corre enquanto você assiste, e só um boost
            fica ativo por vez.
          </li>
          <li>
            As Rubini Coins ganhas em baús são entregues pela streamer no char que você informar (o nick), como os resgates da
            lojinha. Se a entrega for cancelada, os Kruso Points usados no baú voltam para você.
          </li>
          <li>A streamer pode mudar preços, prêmios e chances, ou tirar baús do site. As mudanças valem para os próximos baús abertos.</li>
        </ul>

        <h2>5. Jogo limpo</h2>
        <p>Não é permitido:</p>
        <ul>
          <li>usar bots, scripts ou várias contas para acumular Kruso Points;</li>
          <li>fraudar a extensão ou as integrações com as plataformas;</li>
          <li>usar o site para assediar, ofender ou prejudicar outras pessoas.</li>
        </ul>
        <p>Quem descumprir essas regras pode ter os Kruso Points zerados ou a conta removida.</p>

        <h2>6. Disponibilidade</h2>
        <p>
          O site depende das plataformas de live. Se alguma delas ficar fora do ar ou mudar o funcionamento, a contagem de
          minutos pode falhar por um tempo. Fazemos o possível para corrigir, mas não garantimos que todo minuto será contado.
        </p>

        <h2>7. Mudanças nos termos</h2>
        <p>Podemos atualizar estes termos. A data no topo mostra a última mudança, e mudanças importantes serão avisadas no site.</p>

        <h2>8. Contato</h2>
        <p>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </article>
  );
}
