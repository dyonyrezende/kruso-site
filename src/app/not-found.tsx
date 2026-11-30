import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-6xl">🥺</p>
      <h1 className="mt-4 text-4xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 text-ink-300">Esse cantinho não existe (ainda).</p>
      <Link href="/" className="btn btn-primary mt-6">
        Voltar para o início
      </Link>
    </div>
  );
}
