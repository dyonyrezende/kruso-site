// Inicia o contador de pontos junto com o servidor do Next.
// Com mais de uma instância do site, defina WORKER_IN_PROCESS=false e rode "npm run worker" separado
// (mesmo que dois rodem juntos, cada minuto só é contado uma vez).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.WORKER_IN_PROCESS === "false") return;
  const { startWorker } = await import("./lib/worker");
  startWorker();
}
