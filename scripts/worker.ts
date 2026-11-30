// Contador de pontos rodando fora do Next (para quando o site roda em mais de uma instância).
// Uso: npm run worker   (com DATABASE_URL e as chaves das plataformas no ambiente)
import { startWorker } from "../src/lib/worker";

startWorker();
