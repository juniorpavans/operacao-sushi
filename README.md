# Operação Sushi

App web operacional para restaurante japonês, focado em estoque, requisições, produção e histórico de movimentações.

## Como rodar

Neste ambiente, `npm` não está disponível no PATH, então deixei um servidor local sem dependências externas de Node:

```bash
node server.mjs
```

Depois acesse:

```text
http://localhost:5173
```

Se você tiver `npm` instalado na máquina, também pode instalar as dependências Vite/React/Tailwind declaradas no `package.json`:

```bash
npm install
npm run dev
```

## O que está incluído

- Dashboard com entradas, valor comprado, retiradas, alertas de estoque e produção do dia.
- Entradas de mercadorias com vários itens, custo total automático, edição, exclusão, filtros e CSV.
- Requisições de estoque com baixa automática, bloqueio de estoque negativo, edição, exclusão, filtros e CSV.
- Produção diária com programado x produzido, status, perdas, responsáveis, filtros e CSV.
- Estoque atual recalculado por entradas e retiradas, último custo, última movimentação e alerta visual.
- Cadastros de fornecedores, produtos, categorias, setores e funcionários.
- Dados de exemplo carregados no primeiro acesso.
- Persistência em `localStorage`.

## Observação técnica

A aplicação está preparada para Vite/React/TypeScript/Tailwind pelo `package.json`, `vite.config.ts` e `tsconfig.json`. Para permitir execução imediata mesmo sem `npm`, o `index.html` usa React e Tailwind via CDN e o `server.mjs` serve os arquivos localmente.
