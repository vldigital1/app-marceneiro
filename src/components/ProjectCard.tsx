"use client";

import Image from "next/image";
import Link from "next/link";
import type { ProjectCardData } from "@/data/model";
import { CATEGORIES, MATERIALS, costRange, dims, label } from "@/lib/taxonomy";
import { LevelBadge } from "./Badges";
import { ProjectIllustration } from "./ProjectIllustration";
import { LOJA } from "@/lib/loja";

export function ProjectCard({ p, index = 0, novo = false }: { p: ProjectCardData; index?: number; novo?: boolean }) {
  return (
    <article className="group card overflow-hidden transition-shadow duration-150 hover:shadow-(--shadow-lift)" data-i={index}>
      <Link href={`/projetos/${p.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-[4/3] bg-gradient-to-br from-wood-100 to-wood-200/70">
          {p.images[0] ? (
            <Image src={p.images[0]} alt={p.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
          ) : (
            <ProjectIllustration h={p.heightMm} w={p.widthMm} d={p.depthMm} material={p.primaryMaterial} className="absolute inset-0 m-auto h-full w-full p-4" />
          )}
          <span className="chip absolute top-3 left-3 border-transparent bg-bark-900/85 text-wood-100">{label(CATEGORIES, p.category)}</span>
          {novo && <span className="chip absolute bottom-3 left-3 border-transparent bg-wood-300 text-bark-950">Novo</span>}
          {p.locked && !LOJA && <span className="chip absolute top-3 right-3 border-transparent bg-bark-900/85 text-wood-100">Exclusivo</span>}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <h3 className="text-lg text-bark-900 transition-colors group-hover:text-wood-600">{p.title}</h3>
          <p className="line-clamp-2 text-sm text-bark-700">{p.summary}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <LevelBadge level={p.difficulty} />
            <span className="chip border-bark-900/10 bg-wood-50 text-bark-700">{label(MATERIALS, p.primaryMaterial)}</span>
            <span className="chip border-bark-900/10 bg-wood-50 text-bark-700">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2M10 2h4" strokeLinecap="round" />
              </svg>
              {p.estimatedTime}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-bark-900/10 pt-3 text-xs text-bark-600">
            <span className="num">{dims(p.heightMm, p.widthMm, p.depthMm)}</span>
            <span className="num font-semibold text-bark-800">{costRange(p.costMin, p.costMax)}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
