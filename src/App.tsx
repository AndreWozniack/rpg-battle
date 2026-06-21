import { useEffect } from "react";
import { useApp } from "./store/app";
import { useCombat } from "./store/combat";

import { Sessoes } from "./ui/Sessoes";
import { Personagens } from "./ui/Personagens";
import { Bestiario } from "./ui/Bestiario";
import { Selecionar } from "./ui/Selecionar";
import { Iniciativa } from "./ui/Iniciativa";
import { Encontro } from "./ui/Encontro";
import { Sidebar } from "./ui/Sidebar";

export default function App() {
  const tela = useApp((s) => s.tela);
  const carregarTudo = useApp((s) => s.carregarTudo);
  const navegar = useApp((s) => s.navegar);
  const loadAtivo = useCombat((s) => s.loadAtivo);

  useEffect(() => {
    carregarTudo().catch(() => {});
    loadAtivo()
      .then(() => {
        const encounter = useCombat.getState().encounter;
        if (encounter) {
          useApp.getState().retomarAtivo(encounter);
        }
      })
      .catch(() => {});
  }, [carregarTudo, loadAtivo]);

  return (
    <div className="grid grid-cols-[240px_1fr] h-screen bg-fundo overflow-hidden">
      <Sidebar atual={tela} navegar={navegar} />

      <main className="h-screen overflow-y-auto p-6 box-border">
        {tela === "encontro" ? (
          <Encontro />
        ) : (
          <div className="max-w-[1200px] mx-auto w-full">
            {tela === "sessoes" && <Sessoes />}
            {tela === "personagens" && <Personagens />}
            {tela === "bestiario" && <Bestiario />}
            {tela === "selecionar" && <Selecionar />}
            {tela === "iniciativa" && <Iniciativa />}
          </div>
        )}
      </main>
    </div>
  );
}
