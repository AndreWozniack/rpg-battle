import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CombatantCard } from "./CombatantCard";
import type { Combatant } from "../domain/types";

function c(over: Partial<Combatant> = {}): Combatant {
  return {
    id: "c1", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m" },
    iniciativa: 12, pv_atual: 5, pv_max: 9, defesa: 14, ataques: [], condicoes: [], ...over,
  };
}

describe("CombatantCard", () => {
  it("mostra nome, iniciativa e PV", () => {
    render(<CombatantCard combatant={c()} ativo={false} onDamage={() => {}} onHeal={() => {}} onToggleCond={() => {}} onRemove={() => {}} />);
    expect(screen.getByText("Goblin 1")).toBeInTheDocument();
    expect(screen.getByText("5/9")).toBeInTheDocument();
  });

  it("aplica dano com o valor digitado", () => {
    const onDamage = vi.fn();
    render(<CombatantCard combatant={c()} ativo={false} onDamage={onDamage} onHeal={() => {}} onToggleCond={() => {}} onRemove={() => {}} />);
    fireEvent.change(screen.getByLabelText("valor"), { target: { value: "3" } });
    fireEvent.click(screen.getByText("−"));
    expect(onDamage).toHaveBeenCalledWith(3);
  });

  it("mostra badge Inconsciente quando PV é 0", () => {
    render(<CombatantCard combatant={c({ pv_atual: 0 })} ativo={false} onDamage={() => {}} onHeal={() => {}} onToggleCond={() => {}} onRemove={() => {}} />);
    expect(screen.getByText(/Inconsciente/i)).toBeInTheDocument();
  });
});
