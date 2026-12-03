import type { Metadata } from "next";
import { AdminPanel } from "@/components/AdminPanel";

export const metadata: Metadata = { title: "Painel do administrador", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <div className="container-page py-10">
      <header className="mb-8">
        <h1 className="text-4xl">Painel do administrador</h1>
        <p className="mt-2 max-w-2xl text-bark-700">Libere o app de graça (cortesia) para quem você quiser, usando o e-mail Google da pessoa, e acompanhe quem assina.</p>
      </header>
      <AdminPanel />
    </div>
  );
}
