import { useApp } from "../store/app";
import { rolarIniciativa } from "../domain/dados";
import { sortByInitiative } from "../domain/combat";
import { Button, NumberInput, StatLabel, CondTag } from "./components";

export function Iniciativa() {
  const { selecionados, setIniciativaDraft, confirmarIniciativa, navegar } = useApp();

  function rolar(id: string, bonus: number) {
    setIniciativaDraft(id, rolarIniciativa(bonus).total);
  }
  function rolarAmeacas() {
    for (const c of selecionados) {
      if (c.origem.tipo !== "pj") rolar(c.id, c.init_bonus ?? 0);
    }
  }

  const ordem = sortByInitiative(selecionados);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div className="flex items-center gap-3">
          <Button onClick={() => navegar("selecionar")}>← Voltar</Button>
          <h2 className="text-[22px] text-ouro tracking-wide">Iniciativa</h2>
        </div>
        <Button variant="rubi" onClick={rolarAmeacas}>
          🎲 Rolar ameaças
        </Button>
      </div>

      <ul className="list-none m-0 p-0 flex flex-col gap-2">
        {selecionados.map((c) => (
          <li key={c.id} className="flex items-center gap-2.5">
            <span className="w-40 truncate">{c.nome_display}</span>{" "}
            <StatLabel>
              Des {(c.init_bonus ?? 0) >= 0 ? "+" : ""}
              {c.init_bonus ?? 0}
            </StatLabel>
            <NumberInput
              aria-label={`iniciativa ${c.id}`}
              value={c.iniciativa || ""}
              onChange={(e) =>
                setIniciativaDraft(c.id, Number(e.target.value) || 0)
              }
              className="w-[72px]"
            />
            <Button onClick={() => rolar(c.id, c.init_bonus ?? 0)}>🎲</Button>
          </li>
        ))}
      </ul>

      <h3 className="text-ouro text-base">Ordem</h3>
      <div className="flex gap-2 flex-wrap items-start">
        {ordem.map((c, i) => (
          <CondTag key={c.id} active className="cursor-default">
            {i + 1}. {c.nome_display} {c.iniciativa || "—"}
          </CondTag>
        ))}
      </div>

      <Button
        variant="rubi"
        disabled={selecionados.length === 0}
        onClick={confirmarIniciativa}
      >
        Confirmar e iniciar Encontro ▶
      </Button>
    </div>
  );
}
