import { refresh } from "next/cache";
import { redirect } from "next/navigation";

/**
 * Fim de uma Server Action: atualiza a tela inteira (inclusive o saldo no topo, que fica no layout)
 * e vai para `path`. Sem o refresh(), um redirect para a mesma página (ou só com outro #âncora)
 * mostraria dados antigos.
 */
export function finish(path: string): never {
  refresh();
  redirect(path);
}
