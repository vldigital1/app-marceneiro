import type { MetadataRoute } from "next";
import { getPosts, getProjects } from "@/data";
import { TIPOS } from "@/lib/configurador";
import { LANDING, LOJA } from "@/lib/loja";
import { CATEGORIA_SEO, URL_BASE } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (path: string, lastModified?: string) => ({ url: URL_BASE + path, ...(lastModified ? { lastModified } : {}) });
  if (LANDING) return ["/", "/privacidade/", "/termos/"].map((p) => u(p));
  const usadas = new Set<string>(getProjects().map((p) => p.category));
  return [
    ...["/", "/catalogo/", "/plano-de-corte/", "/blog/", "/aulas/", "/configurador/", "/precos-mdf/"].map((p) => u(p)),
    ...(LOJA ? [u("/marceneiros/")] : []),
    ...Object.keys(CATEGORIA_SEO).filter((c) => usadas.has(c)).map((c) => u(`/catalogo/${c}/`)),
    ...getPosts().map((p) => u(`/blog/${p.slug}/`, p.publishedAt)),
    ...TIPOS.map((t) => u(`/configurador/${t.id}/`)),
    ...getProjects().map((p) => u(`/projetos/${p.slug}/`)),
  ];
}
