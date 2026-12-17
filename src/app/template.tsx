// Transição curta entre páginas, só com CSS: a página aparece na hora, sem esperar o JavaScript carregar.
// (Antes a animação começava invisível e dependia do JS; no celular mais simples ficava a tela branca.)
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="entrada-pagina">{children}</div>;
}
