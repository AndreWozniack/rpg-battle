# Spec: Ciclo 2 — Bestiário pré-configurado (Extração e Templates)

**Data:** 2026-06-20  
**Autor:** Antigravity  
**Status:** Aprovado / Em Revisão pelo Usuário  

## 1. Goal & Context
O objetivo deste ciclo é povoar o banco de dados do app com monstros/ameaças pré-configuradas vindas dos PDFs de Tormenta 20 (livro básico e Jornada Heroica Coração de Rubi). O app deve permitir que o mestre busque por esses monstros padrão rapidamente e os clone ("Usar como base") para criar ameaças customizadas sem alterar os dados originais do seed.

## 2. Arquitetura e Fluxo de Dados

```mermaid
graph TD
    PDF[PDFs de Tormenta 20] -->|extrair-ameacas.py| RAW[Texto/JSON Bruto]
    RAW -->|Revisão e Ajuste| JSON[src/db/ameacas-padrao.json]
    JSON -->|seed.ts| DB[(SQLite Database)]
    DB -->|Bestiary API| UI[React UI: Cadastros/Montar]
    UI -->|bestiarioBusca.ts| FILTER[Lista Filtrada de Ameaças]
```

## 3. Detalhamento dos Componentes

### 3.1. Extração e Seed
* **Script de Extração (`scripts/extrair-ameacas.py`)**:
  * Utilizará `pypdf` para extrair texto do intervalo de páginas do bestiário do livro básico e da seção de ameaças de Coração de Rubi.
  * O script fará uma estruturação inicial no formato `Monster` para acelerar a montagem do seed.
* **Arquivo JSON (`src/db/ameacas-padrao.json`)**:
  * Contém a lista de monstros curados, todos com `origem_padrao: true` e IDs estáveis iniciando com `seed-` (ex: `seed-goblin`, `seed-esqueleto`).
* **Seeding (`src/db/seed.ts`)**:
  * A função `getDb()` importará o arquivo JSON e executará a inserção usando cláusulas idempotentes `INSERT OR IGNORE` baseadas no ID.

### 3.2. Lógica de Domínio: Busca e Filtragem
* **Módulo de Busca (`src/domain/bestiarioBusca.ts`)**:
  * Função pura `filtrarAmeacas(monstros: Monster[], termo: string): Monster[]`.
  * Filtra por nome, tipo e ND.
  * Normaliza strings removendo acentos e espaços redundantes.
  * Testado unitariamente com Vitest.

### 3.3. Interface do Usuário (React)
* **Barra de Busca**:
  * Um campo `<input type="text" />` adicionado nos componentes [Cadastros.tsx](file:///Users/andrewozniack/rpg/src/ui/Cadastros.tsx) e [Montar.tsx](file:///Users/andrewozniack/rpg/src/ui/Montar.tsx).
* **Badge "Padrão"**:
  * Monstros com `origem_padrao === true` exibirão um badge textual "Padrão" ao lado de seu nome. O botão de excluir ficará oculto/desabilitado para eles.
* **Ação "Usar como Base"**:
  * Ao clicar no botão de clonagem/cópia de um monstro padrão, o modal `AmeacaForm` abrirá populado com os dados do template, mas gerará um novo ID único (`id`) e definirá `origem_padrao: false`.

## 4. Plano de Verificação

### 4.1. Testes Automatizados
* Testes unitários da lógica de busca em `src/domain/bestiarioBusca.test.ts`.
* Testes de integração de banco de dados (`seed.ts` e mappers).

### 4.2. Verificação Manual
* Executar o script de extração e validar a integridade do JSON gerado.
* Testar a interface React (busca por nome/tipo/ND e fluxo de clonagem de monstros).
