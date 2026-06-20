import { useEffect } from "react";
import { useApp } from "./store/app";
import { useCombat } from "./store/combat";

import { Cadastros } from "./ui/Cadastros";
import { Montar } from "./ui/Montar";
import { Iniciativa } from "./ui/Iniciativa";
import { Board } from "./ui/Board";
import { Sidebar } from "./ui/Sidebar";

export default function App() {
  const fase = useApp((s) => s.fase);
  const carregarCadastros = useApp((s) => s.carregarCadastros);
  const irPara = useApp((s) => s.irPara);
  const loadActive = useCombat((s) => s.loadActive);

  useEffect(() => {
    carregarCadastros().catch(() => {});
    loadActive()
      .then(() => {
        if (useCombat.getState().encounter) irPara("board");
      })
      .catch(() => {});
  }, [carregarCadastros, loadActive, irPara]);

  return (
    <div className="grid grid-cols-[220px_1fr] h-screen bg-fundo overflow-hidden">
      <Sidebar atual={fase} navegar={irPara} />

      <main className="h-screen overflow-y-auto p-6 box-border">
        {fase === "cadastros" && <Cadastros />}
        {fase === "montar" && <Montar />}
        {fase === "iniciativa" && <Iniciativa />}
        {fase === "board" && <Board />}
      </main>
    </div>
  );
}
