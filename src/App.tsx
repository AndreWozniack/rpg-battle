import { useEffect, useState } from "react";
import { Tracker } from "./ui/Tracker";
import { EncounterBuilder } from "./ui/EncounterBuilder";
import { Bestiary } from "./ui/Bestiary";
import { useCombat } from "./store/combat";
import "./App.css";

type Painel = "builder" | "bestiary";

export default function App() {
  const loadActive = useCombat((s) => s.loadActive);
  const [painel, setPainel] = useState<Painel>("builder");

  useEffect(() => { void loadActive(); }, [loadActive]);

  return (
    <div className="app">
      <section className="painel-esq"><Tracker /></section>
      <section className="painel-dir">
        <nav className="tabs">
          <button className={painel === "builder" ? "on" : ""} onClick={() => setPainel("builder")}>Combate</button>
          <button className={painel === "bestiary" ? "on" : ""} onClick={() => setPainel("bestiary")}>Bestiário</button>
        </nav>
        {painel === "builder" ? <EncounterBuilder /> : <Bestiary />}
      </section>
    </div>
  );
}
