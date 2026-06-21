import { useState } from "react";
import { useApp } from "../store/app";
import { Button, Card, Field, Input, Badge } from "./components";

export function Sessoes() {
  const {
    sessoes,
    encontrosPorSessao,
    criarSessao,
    novoEncontro,
    continuarRascunho,
    retomarAtivo,
  } = useApp();

  const [nomeSessao, setNomeSessao] = useState("");
  const [dataSessao, setDataSessao] = useState(() => {
    const d = new Date();
    return d.toISOString().split("T")[0];
  });

  const [erro, setErro] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeSessao.trim()) {
      setErro("O nome da sessão é obrigatório.");
      return;
    }
    setErro("");
    try {
      await criarSessao(nomeSessao.trim(), dataSessao);
      setNomeSessao("");
    } catch (err) {
      console.error(err);
      setErro("Erro ao criar a sessão.");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-[22px] text-ouro tracking-wide">Sessões</h2>
      </div>

      <div className="grid grid-cols-[300px_1fr] gap-6 items-start md:grid-cols-1">
        <Card className="flex flex-col gap-3">
          <h3 className="text-ouro text-base border-b border-rubi-escuro pb-1">Nova Sessão</h3>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <Field label="Nome da Sessão">
              <Input
                placeholder="Ex: Sessão 1 - O Início"
                value={nomeSessao}
                onChange={(e) => setNomeSessao(e.target.value)}
              />
            </Field>

            <Field label="Data">
              <Input
                type="date"
                value={dataSessao}
                onChange={(e) => setDataSessao(e.target.value)}
              />
            </Field>

            {erro && <span className="text-perigo text-xs">{erro}</span>}

            <Button variant="rubi" type="submit" className="w-full mt-2 font-semibold">
              Criar Sessão
            </Button>
          </form>
        </Card>

        <div className="flex flex-col gap-4">
          <h3 className="text-ouro text-base border-b border-rubi-escuro pb-1">Histórico de Sessões</h3>
          {sessoes.length === 0 && (
            <p className="p-6 italic text-texto-suave opacity-70 bg-superficie border border-borda rounded-card text-center">
              Nenhuma sessão cadastrada. Crie uma para começar a planejar encontros.
            </p>
          )}

          {sessoes.map((sessao) => {
            const encontros = encontrosPorSessao[sessao.id] ?? [];
            return (
              <Card key={sessao.id} className="flex flex-col gap-3">
                <div className="flex justify-between items-center border-b border-rubi-escuro pb-2 flex-wrap gap-2">
                  <div>
                    <h4 className="font-display font-bold text-lg text-texto">{sessao.nome}</h4>
                    <span className="text-xs text-texto-suave font-mono">{sessao.data}</span>
                  </div>
                  <Button
                    variant="rubi"
                    className="font-semibold"
                    onClick={() => novoEncontro(sessao.id)}
                  >
                    + Novo Encontro
                  </Button>
                </div>

                <div className="flex flex-col gap-2 mt-2">
                  <h5 className="text-xs font-semibold text-ouro uppercase tracking-wider">Encontros</h5>
                  {encontros.length === 0 && (
                    <p className="text-sm italic text-texto-suave py-2 px-1">
                      Nenhum encontro nesta sessão.
                    </p>
                  )}
                  {encontros.map((encontro) => (
                    <div
                      key={encontro.id}
                      className="flex justify-between items-center py-2 px-3 bg-superficie-2 border border-borda rounded-lg flex-wrap gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">
                          {encontro.nome || `Encontro #${encontro.id.slice(0, 4)}`}
                        </span>
                        {encontro.status === "planejado" && <Badge>Planejado</Badge>}
                        {encontro.status === "ativo" && <Badge className="bg-verde border-verde text-white">Ativo</Badge>}
                        {encontro.status === "finalizado" && (
                          <Badge className="bg-texto-suave border-texto-suave text-white opacity-60">
                            Finalizado
                          </Badge>
                        )}
                        <span className="text-xs text-texto-suave">
                          (Rodada {encontro.rodada}, {encontro.combatants.length} combatentes)
                        </span>
                      </div>

                      <div className="flex gap-2">
                        {encontro.status === "planejado" && (
                          <Button onClick={() => continuarRascunho(encontro)}>
                            Continuar
                          </Button>
                        )}
                        {encontro.status === "ativo" && (
                          <Button variant="rubi" onClick={() => retomarAtivo(encontro)}>
                            Retomar
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
