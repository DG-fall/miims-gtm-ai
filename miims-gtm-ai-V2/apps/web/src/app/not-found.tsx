import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-bg">
      <div className="text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 mx-auto mb-6">
          <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h1 className="text-5xl font-extrabold text-gray-900 mb-2">404</h1>
        <h2 className="text-xl font-semibold text-gray-700 mb-3">Page introuvable</h2>
        <p className="text-sm text-gray-500 max-w-xs mx-auto mb-8">
          Cette page n'existe pas ou vous n'avez pas les droits d'accès nécessaires.
        </p>
        <Link href="/dashboard">
          <Button variant="primary">Retourner au Tableau de Bord</Button>
        </Link>
      </div>
    </div>
  );
}
