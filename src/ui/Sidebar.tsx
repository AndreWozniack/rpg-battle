import type { ReactNode } from "react";
import type { Tela } from "../store/app";
import { useApp } from "../store/app";
import { useCombat } from "../store/combat";

interface SidebarProps {
  atual: Tela;
  navegar: (tela: Tela) => void;
}

type IconProps = { className?: string };

function IconSwords({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 20 18 6" />
      <path d="M14.5 9.5 18 6l1.5 1.5" />
      <circle cx="4" cy="20" r="1.3" fill="currentColor" stroke="none" />
      <path d="M20 20 6 6" />
      <path d="M9.5 9.5 6 6 4.5 7.5" />
      <circle cx="20" cy="20" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconBook({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 5.5c1.5-.8 4-1 6-.3 1 .35 1.7.9 2 1.4v12.4c-.5-.5-1.2-1-2-1.3-2-.7-4.5-.5-6 .3V5.5Z" />
      <path d="M21 5.5c-1.5-.8-4-1-6-.3-1 .35-1.7.9-2 1.4v12.4c.5-.5 1.2-1 2-1.3 2-.7 4.5-.5 6 .3V5.5Z" />
    </svg>
  );
}

function IconUser({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="3.25" />
      <path d="M5 19.5c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  );
}

function IconShieldAlert({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3.5 5 6v5.2c0 4.6 3 7.7 7 9.3 4-1.6 7-4.7 7-9.3V6l-7-2.5Z" />
      <path d="M12 8.5v4.2" />
      <circle cx="12" cy="15.4" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconSliders({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 6h9M17 6h3" />
      <circle cx="14" cy="6" r="2" />
      <path d="M4 12h3M11 12h9" />
      <circle cx="8" cy="12" r="2" />
      <path d="M4 18h9M17 18h3" />
      <circle cx="14" cy="18" r="2" />
    </svg>
  );
}

function IconDice({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="16" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="16" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

const ICON_CLASS = "w-[18px] h-[18px] shrink-0";

const ITENS_BIBLIOTECA: { id: Tela; label: string; Icon: (p: IconProps) => ReactNode }[] = [
  { id: "sessoes", label: "Sessões", Icon: IconBook },
  { id: "personagens", label: "Personagens", Icon: IconUser },
  { id: "bestiario", label: "Bestiário", Icon: IconShieldAlert },
];

const ETAPAS_ENCONTRO: { id: Tela; label: string; Icon: (p: IconProps) => ReactNode }[] = [
  { id: "selecionar", label: "Selecionar", Icon: IconSliders },
  { id: "iniciativa", label: "Iniciativa", Icon: IconDice },
  { id: "encontro", label: "Encontro", Icon: IconSwords },
];

function ItemNav({
  id, label, Icon, atual, disabled, title, navegar,
}: {
  id: Tela; label: string; Icon: (p: IconProps) => ReactNode; atual: Tela;
  disabled?: boolean; title?: string; navegar: (tela: Tela) => void;
}) {
  return (
    <button
      className={`font-display text-sm rounded-lg border px-3 py-2.5 text-left cursor-pointer transition-colors flex items-center gap-2.5 disabled:opacity-35 disabled:cursor-not-allowed disabled:bg-transparent disabled:border-transparent ${
        atual === id
          ? "text-ouro bg-superficie-2 border-ouro font-bold"
          : "text-texto-suave bg-transparent border-transparent hover:bg-superficie-2 hover:text-texto"
      }`}
      disabled={disabled}
      title={title || ""}
      onClick={() => navegar(id)}
    >
      <Icon className={ICON_CLASS} />
      {label}
    </button>
  );
}

export function Sidebar({ atual, navegar }: SidebarProps) {
  const encounter = useCombat((s) => s.encounter);
  const encontroRascunhoId = useApp((s) => s.encontroRascunhoId);
  const nomeEncontroRascunho = useApp((s) => s.nomeEncontroRascunho);
  const selecionados = useApp((s) => s.selecionados);

  const emFluxoDeEncontro = !!encontroRascunhoId;
  const alcancavel: Record<string, boolean> = {
    selecionar: emFluxoDeEncontro,
    iniciativa: emFluxoDeEncontro && selecionados.length > 0,
    encontro: !!encounter,
  };
  const motivoBloqueio: Record<string, string> = {
    selecionar: "",
    iniciativa: selecionados.length === 0 ? "Adicione combatentes primeiro" : "",
    encontro: !encounter ? "Confirme a iniciativa primeiro" : "",
  };

  return (
    <aside className="bg-superficie border-r-2 border-rubi-escuro flex flex-col p-4 gap-1.5 box-border overflow-y-auto">
      <div className="flex items-center justify-center gap-2 font-display text-[17px] text-ouro font-bold px-1 pt-2.5 pb-4 border-b border-rubi-escuro mb-3 tracking-wide">
        <IconSwords className="w-5 h-5 shrink-0" />
        T20 Encontros
      </div>

      <nav className="flex flex-col gap-1">
        {ITENS_BIBLIOTECA.map((item) => (
          <ItemNav key={item.id} {...item} atual={atual} navegar={navegar} />
        ))}
      </nav>

      {emFluxoDeEncontro && (
        <div className="mt-4 pt-3 border-t border-borda">
          <div className="text-[11px] uppercase tracking-wide text-texto-suave px-1 mb-2 truncate">
            Encontro em andamento{nomeEncontroRascunho ? `: ${nomeEncontroRascunho}` : ""}
          </div>
          <nav className="flex flex-col gap-1">
            {ETAPAS_ENCONTRO.map((item) => (
              <ItemNav
                key={item.id}
                {...item}
                atual={atual}
                navegar={navegar}
                disabled={!alcancavel[item.id]}
                title={motivoBloqueio[item.id]}
              />
            ))}
          </nav>
        </div>
      )}
    </aside>
  );
}
