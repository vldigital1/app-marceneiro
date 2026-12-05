// appmarceneiro.online/baixar: link da bio do Instagram. Manda direto para o app na Google Play.
// No Android abre o app da Play Store (intent); nos outros aparelhos, a página da Play no navegador.
import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { PACOTE_PLAY } from "@/lib/loja";

const ORIGEM = "utm_source%3Dinstagram%26utm_medium%3Dbio";
const WEB = `https://play.google.com/store/apps/details?id=${PACOTE_PLAY}&referrer=${ORIGEM}`;
const ANDROID = `intent://details?id=${PACOTE_PLAY}&referrer=${ORIGEM}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(WEB)};end`;

export const metadata: Metadata = {
  title: "Baixar o app",
  description: "Baixe grátis o App do Marceneiro na Google Play.",
  robots: { index: false },
};

const ir = `(function(){var a=/android/i.test(navigator.userAgent);location.replace(a?${JSON.stringify(ANDROID)}:${JSON.stringify(WEB)});})();`;

export default function BaixarPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-bark-950 px-6 text-center text-wood-50">
      <script dangerouslySetInnerHTML={{ __html: ir }} />
      <noscript>
        <meta httpEquiv="refresh" content={`0;url=${WEB}`} />
      </noscript>
      <Logo />
      <p className="text-lg">Abrindo a Google Play…</p>
      <a href={WEB} className="rounded-2xl bg-wood-400 px-6 py-3 font-semibold text-bark-950">
        Baixar o App do Marceneiro
      </a>
    </div>
  );
}
