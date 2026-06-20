import type { Fase } from "../store/app";
import { useCombat } from "../store/combat";

interface SidebarProps {
  atual: Fase;
  navegar: (tela: Fase) => void;
}

export function Sidebar({ atual, navegar }: SidebarProps) {
  const encounter = useCombat((s) => s.encounter);

  const itens: { id: Fase; label: string; icon: string; disabled?: boolean }[] = [
    { id: "cadastros", label: "Cadastros", icon: "📁" },
    { id: "montar", label: "Montar Batalha", icon: "🛠️" },
    { id: "iniciativa", label: "Iniciativa", icon: "🎲" },
    { id: "board", label: "Combat Board", icon: "🏟️", disabled: !encounter },
  ];

  return (
    <aside className="sidebar-nav">
      <div className="sidebar-logo">⚔️ T20 Batalhas</div>

      <nav className="sidebar-links">
        {itens.map((item) => (
          <button
            key={item.id}
            className={`sidebar-item${atual === item.id ? " active" : ""}`}
            disabled={item.disabled}
            title={item.disabled ? "Inicie uma batalha primeiro" : ""}
            onClick={() => navegar(item.id)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}