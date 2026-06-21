import type { Tela } from "../store/app";
import { useApp } from "../store/app";
import { useCombat } from "../store/combat";

interface SidebarProps {
  atual: Tela;
  navegar: (tela: Tela) => void;
}

export function Sidebar({ atual, navegar }: SidebarProps) {
  const encounter = useCombat((s) => s.encounter);
  const encontroRascunhoId = useApp((s) => s.encontroRascunhoId);
  const selecionados = useApp((s) => s.selecionados);

  const itens: { id: Tela; label: string; icon: string; disabled?: boolean; title?: string }[] = [
    { id: "sessoes", label: "Sessões", icon: "📚" },
    { id: "personagens", label: "Personagens", icon: "👤" },
    { id: "bestiario", label: "Bestiário", icon: "🐲" },
    {
      id: "selecionar",
      label: "Montar Encontro",
      icon: "🛠️",
      disabled: !encontroRascunhoId,
      title: !encontroRascunhoId ? "Crie ou continue um encontro a partir de uma sessão" : "",
    },
    {
      id: "iniciativa",
      label: "Iniciativa",
      icon: "🎲",
      disabled: !encontroRascunhoId || selecionados.length === 0,
      title: !encontroRascunhoId
        ? "Crie um encontro primeiro"
        : selecionados.length === 0
        ? "Adicione combatentes primeiro"
        : "",
    },
    {
      id: "encontro",
      label: "Encontro",
      icon: "🏟️",
      disabled: !encounter,
      title: !encounter ? "Inicie um encontro primeiro" : "",
    },
  ];

  return (
    <aside className="bg-superficie border-r-2 border-rubi-escuro flex flex-col p-4 gap-1.5 box-border overflow-y-auto">
      <div className="font-display text-[17px] text-ouro font-bold text-center px-1 pt-2.5 pb-4 border-b border-rubi-escuro mb-3 tracking-wide">
        ⚔️ T20 Encontros
      </div>

      <nav className="flex flex-col gap-1">
        {itens.map((item) => (
          <button
            key={item.id}
            className={`font-display text-sm rounded-lg border px-3 py-2.5 text-left cursor-pointer transition-colors flex items-center gap-2.5 disabled:opacity-35 disabled:cursor-not-allowed disabled:bg-transparent disabled:border-transparent ${
              atual === item.id
                ? "text-ouro bg-superficie-2 border-ouro font-bold"
                : "text-texto-suave bg-transparent border-transparent hover:bg-superficie-2 hover:text-texto"
            }`}
            disabled={item.disabled}
            title={item.title || ""}
            onClick={() => navegar(item.id)}
          >
            <span className="text-base w-[22px] text-center">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
