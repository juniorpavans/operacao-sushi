import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

const STORAGE_KEY = "operacao-sushi-v1";
const today = () => new Date().toISOString().slice(0, 10);
const money = (value) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value || 0));
const num = (value) => Number(value || 0);
const id = () => crypto.randomUUID();
const h = React.createElement;

const navItems = [
  ["dashboard", "Dashboard"],
  ["entradas", "Entradas"],
  ["requisicoes", "Requisições"],
  ["producao", "Produção"],
  ["estoque", "Estoque"],
  ["cadastros", "Cadastros"]
];

const units = ["kg", "g", "un", "cx", "l", "ml", "pacote"];
const statuses = ["pendente", "em produção", "finalizado"];

const seed = {
  suppliers: [
    { id: "sup-1", name: "Peixaria Mar Azul", phone: "(65) 99910-1010", contact: "Renata" },
    { id: "sup-2", name: "Hortifruti Oriente", phone: "(65) 99822-3030", contact: "Paulo" },
    { id: "sup-3", name: "Distribuidora Nipo Foods", phone: "(65) 99744-5050", contact: "Aiko" }
  ],
  categories: [
    { id: "cat-1", name: "Peixes" },
    { id: "cat-2", name: "Hortifruti" },
    { id: "cat-3", name: "Secos" },
    { id: "cat-4", name: "Embalagens" }
  ],
  sectors: [
    { id: "set-1", name: "Sushi Bar" },
    { id: "set-2", name: "Cozinha Quente" },
    { id: "set-3", name: "Delivery" },
    { id: "set-4", name: "Pré-preparo" }
  ],
  employees: [
    { id: "emp-1", name: "Bruna", role: "Recebimento" },
    { id: "emp-2", name: "Kenji", role: "Sushiman" },
    { id: "emp-3", name: "Marcos", role: "Conferência" },
    { id: "emp-4", name: "Lia", role: "Produção" }
  ],
  products: [
    { id: "prod-1", name: "Salmão fresco", categoryId: "cat-1", unit: "kg", minStock: 8 },
    { id: "prod-2", name: "Atum fresco", categoryId: "cat-1", unit: "kg", minStock: 5 },
    { id: "prod-3", name: "Arroz japonês", categoryId: "cat-3", unit: "kg", minStock: 20 },
    { id: "prod-4", name: "Nori", categoryId: "cat-3", unit: "pacote", minStock: 10 },
    { id: "prod-5", name: "Cream cheese", categoryId: "cat-3", unit: "kg", minStock: 4 },
    { id: "prod-6", name: "Cebolinha", categoryId: "cat-2", unit: "kg", minStock: 2 },
    { id: "prod-7", name: "Embalagem combo", categoryId: "cat-4", unit: "un", minStock: 80 }
  ],
  entries: [
    {
      id: "ent-1",
      supplierId: "sup-1",
      document: "NF 18392",
      date: today(),
      receivedBy: "Bruna",
      items: [
        { id: "item-1", productId: "prod-1", categoryId: "cat-1", quantity: 18, unit: "kg", unitCost: 78 },
        { id: "item-2", productId: "prod-2", categoryId: "cat-1", quantity: 9, unit: "kg", unitCost: 92 }
      ]
    },
    {
      id: "ent-2",
      supplierId: "sup-3",
      document: "DOC 7741",
      date: today(),
      receivedBy: "Marcos",
      items: [
        { id: "item-3", productId: "prod-3", categoryId: "cat-3", quantity: 50, unit: "kg", unitCost: 11.5 },
        { id: "item-4", productId: "prod-4", categoryId: "cat-3", quantity: 24, unit: "pacote", unitCost: 18.9 }
      ]
    }
  ],
  requisitions: [
    { id: "req-1", productId: "prod-1", quantity: 7.5, unit: "kg", date: today(), requestedBy: "Kenji", checkedBy: "Marcos", sectorId: "set-1", note: "Mise en place do jantar" },
    { id: "req-2", productId: "prod-3", quantity: 12, unit: "kg", date: today(), requestedBy: "Lia", checkedBy: "Bruna", sectorId: "set-4", note: "Gohan e base de sushi" },
    { id: "req-3", productId: "prod-7", quantity: 45, unit: "un", date: today(), requestedBy: "Bruna", checkedBy: "Marcos", sectorId: "set-3", note: "Pedidos delivery" }
  ],
  productions: [
    { id: "prd-1", date: today(), sectorId: "set-1", item: "Combinado salmão 20 peças", plannedQuantity: 40, producedQuantity: 32, unit: "un", responsible: "Kenji", checkedBy: "Marcos", status: "em produção", loss: 0.6, note: "Priorizar delivery" },
    { id: "prd-2", date: today(), sectorId: "set-4", item: "Arroz temperado", plannedQuantity: 30, producedQuantity: 30, unit: "kg", responsible: "Lia", checkedBy: "Bruna", status: "finalizado", loss: 1.2, note: "Produção da tarde concluída" }
  ]
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : seed;
  } catch {
    return seed;
  }
}

function names(data) {
  const map = (list) => Object.fromEntries(list.map((item) => [item.id, item.name]));
  return {
    suppliers: map(data.suppliers),
    categories: map(data.categories),
    sectors: map(data.sectors),
    products: map(data.products)
  };
}

function calculateInventory(data, options = {}) {
  const excludedEntry = options.excludedEntry;
  const excludedReq = options.excludedReq;
  const rows = Object.fromEntries(data.products.map((product) => [
    product.id,
    {
      productId: product.id,
      product: product.name,
      categoryId: product.categoryId,
      unit: product.unit,
      minStock: num(product.minStock),
      balance: 0,
      lastCost: 0,
      lastMovement: ""
    }
  ]));

  data.entries.filter((entry) => entry.id !== excludedEntry).forEach((entry) => {
    entry.items.forEach((item) => {
      if (!rows[item.productId]) return;
      rows[item.productId].balance += num(item.quantity);
      rows[item.productId].lastCost = num(item.unitCost);
      if (!rows[item.productId].lastMovement || entry.date >= rows[item.productId].lastMovement) {
        rows[item.productId].lastMovement = entry.date;
      }
    });
  });

  data.requisitions.filter((req) => req.id !== excludedReq).forEach((req) => {
    if (!rows[req.productId]) return;
    rows[req.productId].balance -= num(req.quantity);
    if (!rows[req.productId].lastMovement || req.date >= rows[req.productId].lastMovement) {
      rows[req.productId].lastMovement = req.date;
    }
  });

  return Object.values(rows).sort((a, b) => a.product.localeCompare(b.product));
}

function movements(data) {
  const n = names(data);
  const entryMoves = data.entries.flatMap((entry) =>
    entry.items.map((item) => ({
      id: `${entry.id}-${item.id}`,
      date: entry.date,
      type: "Entrada",
      product: n.products[item.productId] || "Produto removido",
      quantity: num(item.quantity),
      unit: item.unit,
      person: entry.receivedBy,
      origin: n.suppliers[entry.supplierId] || "Fornecedor removido",
      value: num(item.quantity) * num(item.unitCost)
    }))
  );
  const reqMoves = data.requisitions.map((req) => ({
    id: req.id,
    date: req.date,
    type: "Retirada",
    product: n.products[req.productId] || "Produto removido",
    quantity: num(req.quantity),
    unit: req.unit,
    person: req.requestedBy,
    origin: n.sectors[req.sectorId] || "Setor removido",
    value: 0
  }));
  return [...entryMoves, ...reqMoves].sort((a, b) => `${b.date}${b.id}`.localeCompare(`${a.date}${a.id}`));
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(";")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function App() {
  const [data, setData] = useState(loadState);
  const [page, setPage] = useState("dashboard");
  const [toast, setToast] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const inventory = useMemo(() => calculateInventory(data), [data]);
  const allMovements = useMemo(() => movements(data), [data]);

  const updateData = (producer, message) => {
    setData((current) => {
      const next = typeof producer === "function" ? producer(current) : producer;
      return next;
    });
    if (message) {
      setToast(message);
      setTimeout(() => setToast(""), 2600);
    }
  };

  return h("div", { className: "min-h-screen" },
    h(Header, { page, setPage, toast }),
    h("main", { className: "mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8" },
      page === "dashboard" && h(Dashboard, { data, inventory, movements: allMovements, setPage }),
      page === "entradas" && h(Entries, { data, updateData }),
      page === "requisicoes" && h(Requisitions, { data, updateData }),
      page === "producao" && h(Production, { data, updateData }),
      page === "estoque" && h(Stock, { data, inventory, movements: allMovements }),
      page === "cadastros" && h(Registries, { data, updateData })
    )
  );
}

function Header({ page, setPage, toast }) {
  return h("header", { className: "sticky top-0 z-20 border-b border-steel bg-rice/95 backdrop-blur" },
    h("div", { className: "mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:px-8" },
      h("div", { className: "flex flex-col justify-between gap-3 md:flex-row md:items-center" },
        h("div", null,
          h("p", { className: "text-xs font-bold uppercase tracking-[0.18em] text-nori" }, "Operação Sushi"),
          h("h1", { className: "text-2xl font-black text-sumi" }, "Estoque e Produção")
        ),
        h("div", { className: "rounded border border-steel bg-white px-3 py-2 text-sm font-semibold text-nori shadow-sm" },
          toast || "Dados salvos automaticamente no navegador"
        )
      ),
      h("nav", { className: "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" },
        navItems.map(([key, label]) =>
          h("button", {
            key,
            onClick: () => setPage(key),
            className: `rounded px-3 py-3 text-sm font-bold transition ${page === key ? "bg-nori text-white shadow-sm" : "border border-steel bg-white text-sumi hover:border-nori"}`
          }, label)
        )
      )
    )
  );
}

function Section({ title, action, children }) {
  return h("section", { className: "space-y-4" },
    h("div", { className: "flex flex-col justify-between gap-3 md:flex-row md:items-center" },
      h("div", null,
        h("h2", { className: "text-2xl font-black" }, title),
        h("p", { className: "text-sm text-sumi/70" }, "Operação rápida, registros rastreáveis e estoque sempre recalculado.")
      ),
      action
    ),
    children
  );
}

function Field({ label, children }) {
  return h("label", { className: "grid gap-1 text-sm font-bold text-sumi/80" },
    label,
    children
  );
}

function Input(props) {
  return h("input", { ...props, className: `rounded border border-steel bg-white px-3 py-3 text-sm outline-none focus:border-nori ${props.className || ""}` });
}

function Select({ children, ...props }) {
  return h("select", { ...props, className: `rounded border border-steel bg-white px-3 py-3 text-sm outline-none focus:border-nori ${props.className || ""}` }, children);
}

function Textarea(props) {
  return h("textarea", { ...props, className: `rounded border border-steel bg-white px-3 py-3 text-sm outline-none focus:border-nori ${props.className || ""}` });
}

function Button({ children, variant = "primary", ...props }) {
  const styles = variant === "danger"
    ? "bg-tuna text-white hover:bg-red-700"
    : variant === "light"
      ? "border border-steel bg-white text-sumi hover:border-nori"
      : "bg-nori text-white hover:bg-sumi";
  return h("button", { ...props, className: `rounded px-4 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${props.className || ""}` }, children);
}

function Card({ children, className = "" }) {
  return h("div", { className: `rounded border border-steel bg-white p-4 shadow-sm ${className}` }, children);
}

function Dashboard({ data, inventory, movements, setPage }) {
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(today());
  const filteredEntries = data.entries.filter((entry) => inPeriod(entry.date, start, end));
  const filteredReqs = data.requisitions.filter((req) => inPeriod(req.date, start, end));
  const totalBought = filteredEntries.reduce((sum, entry) => sum + entry.items.reduce((iSum, item) => iSum + num(item.quantity) * num(item.unitCost), 0), 0);
  const low = inventory.filter((row) => row.balance > 0 && row.balance <= row.minStock);
  const todayProduction = data.productions.filter((item) => item.date === today());

  return h(Section, {
    title: "Dashboard",
    action: h("div", { className: "grid grid-cols-2 gap-2" },
      h(Input, { type: "date", value: start, onChange: (e) => setStart(e.target.value) }),
      h(Input, { type: "date", value: end, onChange: (e) => setEnd(e.target.value) })
    )
  },
    h("div", { className: "grid gap-3 md:grid-cols-2 lg:grid-cols-5" },
      h(Kpi, { label: "Entradas no período", value: filteredEntries.length, tone: "nori" }),
      h(Kpi, { label: "Valor comprado", value: money(totalBought), tone: "wasabi" }),
      h(Kpi, { label: "Retiradas no período", value: filteredReqs.length, tone: "sumi" }),
      h(Kpi, { label: "Estoque baixo", value: low.length, tone: "tuna" }),
      h(Kpi, { label: "Produção do dia", value: todayProduction.length, tone: "nori" })
    ),
    h("div", { className: "grid gap-4 lg:grid-cols-2" },
      h(Card, null,
        h("div", { className: "mb-3 flex items-center justify-between" },
          h("h3", { className: "font-black" }, "Itens com estoque baixo"),
          h(Button, { variant: "light", onClick: () => setPage("estoque") }, "Ver estoque")
        ),
        h(SimpleTable, {
          headers: ["Produto", "Saldo", "Mínimo"],
          rows: low.slice(0, 8).map((row) => [row.product, `${row.balance} ${row.unit}`, `${row.minStock} ${row.unit}`]),
          empty: "Nenhum alerta de estoque baixo."
        })
      ),
      h(Card, null,
        h("div", { className: "mb-3 flex items-center justify-between" },
          h("h3", { className: "font-black" }, "Últimas movimentações"),
          h(Button, { variant: "light", onClick: () => setPage("estoque") }, "Histórico")
        ),
        h(SimpleTable, {
          headers: ["Data", "Tipo", "Produto", "Qtd"],
          rows: movements.slice(0, 8).map((move) => [brDate(move.date), move.type, move.product, `${move.quantity} ${move.unit}`]),
          empty: "Sem movimentações."
        })
      )
    ),
    h(Card, null,
      h("h3", { className: "mb-3 font-black" }, "Produção de hoje"),
      h(SimpleTable, {
        headers: ["Item", "Setor", "Programado", "Produzido", "Status"],
        rows: todayProduction.map((prod) => [prod.item, findName(data.sectors, prod.sectorId), `${prod.plannedQuantity} ${prod.unit}`, `${prod.producedQuantity} ${prod.unit}`, prod.status]),
        empty: "Nenhuma produção lançada hoje."
      })
    )
  );
}

function Kpi({ label, value, tone }) {
  const color = tone === "tuna" ? "text-tuna" : tone === "wasabi" ? "text-wasabi" : tone === "sumi" ? "text-sumi" : "text-nori";
  return h(Card, null,
    h("p", { className: "text-xs font-black uppercase tracking-wide text-sumi/55" }, label),
    h("p", { className: `mt-2 text-3xl font-black ${color}` }, value)
  );
}

function Entries({ data, updateData }) {
  const blank = () => ({ id: "", supplierId: data.suppliers[0]?.id || "", document: "", date: today(), receivedBy: data.employees[0]?.name || "", items: [blankEntryItem(data)] });
  const [form, setForm] = useState(blank);
  const [filters, setFilters] = useState({ q: "", supplier: "", product: "", start: "", end: "" });
  const isEditing = Boolean(form.id);

  const save = () => {
    if (!form.supplierId || !form.document || !form.date || !form.receivedBy || form.items.some((item) => !item.productId || num(item.quantity) <= 0)) {
      alert("Preencha fornecedor, documento, data, recebedor e itens com quantidade.");
      return;
    }
    updateData((current) => {
      const entry = { ...form, id: form.id || id(), items: form.items.map((item) => ({ ...item, id: item.id || id(), quantity: num(item.quantity), unitCost: num(item.unitCost) })) };
      const entries = isEditing ? current.entries.map((item) => item.id === entry.id ? entry : item) : [entry, ...current.entries];
      return { ...current, entries };
    }, isEditing ? "Entrada atualizada." : "Entrada salva e estoque somado.");
    setForm(blank());
  };

  const remove = (entryId) => {
    const next = { ...data, entries: data.entries.filter((entry) => entry.id !== entryId) };
    const negative = calculateInventory(next).find((row) => row.balance < 0);
    if (negative) {
      alert(`Não é possível excluir. O produto ${negative.product} ficaria negativo.`);
      return;
    }
    updateData(next, "Entrada excluída e estoque recalculado.");
  };

  const filtered = data.entries.filter((entry) => {
    const text = `${entry.document} ${entry.receivedBy} ${findName(data.suppliers, entry.supplierId)}`.toLowerCase();
    const hasProduct = !filters.product || entry.items.some((item) => item.productId === filters.product);
    return text.includes(filters.q.toLowerCase()) &&
      (!filters.supplier || entry.supplierId === filters.supplier) &&
      hasProduct &&
      inPeriod(entry.date, filters.start, filters.end);
  });

  return h(Section, {
    title: "Entradas de mercadorias",
    action: h(Button, { variant: "light", onClick: () => exportEntries(data, filtered) }, "Exportar CSV")
  },
    h(Card, null,
      h("div", { className: "grid gap-3 md:grid-cols-4" },
        h(Field, { label: "Fornecedor" }, h(Select, { value: form.supplierId, onChange: (e) => setForm({ ...form, supplierId: e.target.value }) }, options(data.suppliers))),
        h(Field, { label: "Nota/documento" }, h(Input, { value: form.document, onChange: (e) => setForm({ ...form, document: e.target.value }), placeholder: "NF 0000" })),
        h(Field, { label: "Data" }, h(Input, { type: "date", value: form.date, onChange: (e) => setForm({ ...form, date: e.target.value }) })),
        h(Field, { label: "Quem recebeu" }, h(PersonSelect, { data, value: form.receivedBy, onChange: (value) => setForm({ ...form, receivedBy: value }) }))
      ),
      h("div", { className: "mt-4 space-y-3" },
        form.items.map((item, index) => h(EntryItemRow, { key: item.id || index, data, item, index, form, setForm })),
        h("div", { className: "flex flex-wrap gap-2" },
          h(Button, { variant: "light", onClick: () => setForm({ ...form, items: [...form.items, blankEntryItem(data)] }) }, "Adicionar item"),
          h(Button, { onClick: save }, isEditing ? "Atualizar entrada" : "Salvar entrada"),
          isEditing && h(Button, { variant: "light", onClick: () => setForm(blank()) }, "Cancelar edição")
        )
      )
    ),
    h(FilterBar, { filters, setFilters, data, supplier: true, product: true }),
    h("div", { className: "grid gap-3" },
      filtered.map((entry) => h(Card, { key: entry.id },
        h("div", { className: "flex flex-col justify-between gap-2 md:flex-row md:items-start" },
          h("div", null,
            h("p", { className: "text-lg font-black" }, `${findName(data.suppliers, entry.supplierId)} · ${entry.document}`),
            h("p", { className: "text-sm text-sumi/65" }, `${brDate(entry.date)} · Recebido por ${entry.receivedBy}`)
          ),
          h("div", { className: "flex gap-2" },
            h(Button, { variant: "light", onClick: () => setForm(entry) }, "Editar"),
            h(Button, { variant: "danger", onClick: () => remove(entry.id) }, "Excluir")
          )
        ),
        h(SimpleTable, {
          headers: ["Produto", "Categoria", "Qtd", "Custo un.", "Total"],
          rows: entry.items.map((item) => [findName(data.products, item.productId), findName(data.categories, item.categoryId), `${item.quantity} ${item.unit}`, money(item.unitCost), money(num(item.quantity) * num(item.unitCost))])
        })
      )),
      filtered.length === 0 && h(Card, null, "Nenhuma entrada encontrada.")
    )
  );
}

function EntryItemRow({ data, item, index, form, setForm }) {
  const product = data.products.find((prod) => prod.id === item.productId) || data.products[0];
  const updated = (patch) => {
    const items = form.items.map((current, i) => i === index ? { ...current, ...patch } : current);
    setForm({ ...form, items });
  };
  return h("div", { className: "grid gap-2 rounded border border-steel bg-rice p-3 md:grid-cols-7" },
    h(Field, { label: "Produto" }, h(Select, {
      value: item.productId,
      onChange: (e) => {
        const prod = data.products.find((p) => p.id === e.target.value);
        updated({ productId: prod.id, categoryId: prod.categoryId, unit: prod.unit });
      }
    }, options(data.products))),
    h(Field, { label: "Categoria" }, h(Select, { value: item.categoryId, onChange: (e) => updated({ categoryId: e.target.value }) }, options(data.categories))),
    h(Field, { label: "Quantidade" }, h(Input, { type: "number", step: "0.01", value: item.quantity, onChange: (e) => updated({ quantity: e.target.value }) })),
    h(Field, { label: "Unidade" }, h(Select, { value: item.unit || product?.unit, onChange: (e) => updated({ unit: e.target.value }) }, units.map((unit) => h("option", { key: unit, value: unit }, unit)))),
    h(Field, { label: "Custo unitário" }, h(Input, { type: "number", step: "0.01", value: item.unitCost, onChange: (e) => updated({ unitCost: e.target.value }) })),
    h(Field, { label: "Total" }, h(Input, { value: money(num(item.quantity) * num(item.unitCost)), readOnly: true })),
    h("div", { className: "flex items-end" },
      h(Button, { variant: "danger", className: "w-full", disabled: form.items.length === 1, onClick: () => setForm({ ...form, items: form.items.filter((_, i) => i !== index) }) }, "Remover")
    )
  );
}

function Requisitions({ data, updateData }) {
  const blank = () => ({ id: "", productId: data.products[0]?.id || "", quantity: "", unit: data.products[0]?.unit || "kg", date: today(), requestedBy: data.employees[1]?.name || "", checkedBy: data.employees[2]?.name || "", sectorId: data.sectors[0]?.id || "", note: "" });
  const [form, setForm] = useState(blank);
  const [filters, setFilters] = useState({ q: "", product: "", sector: "", requestedBy: "", checkedBy: "", start: "", end: "" });
  const isEditing = Boolean(form.id);

  const save = () => {
    if (!form.productId || num(form.quantity) <= 0 || !form.date || !form.requestedBy || !form.checkedBy || !form.sectorId) {
      alert("Preencha produto, quantidade, data, responsáveis e setor.");
      return;
    }
    const base = calculateInventory(data, { excludedReq: form.id });
    const stock = base.find((row) => row.productId === form.productId)?.balance || 0;
    if (stock - num(form.quantity) < 0) {
      alert(`Estoque insuficiente. Saldo disponível: ${stock}.`);
      return;
    }
    updateData((current) => {
      const req = { ...form, id: form.id || id(), quantity: num(form.quantity) };
      const requisitions = isEditing ? current.requisitions.map((item) => item.id === req.id ? req : item) : [req, ...current.requisitions];
      return { ...current, requisitions };
    }, isEditing ? "Requisição atualizada." : "Retirada salva e estoque baixado.");
    setForm(blank());
  };

  const remove = (reqId) => updateData({ ...data, requisitions: data.requisitions.filter((req) => req.id !== reqId) }, "Requisição excluída e estoque recalculado.");
  const selectedProduct = data.products.find((prod) => prod.id === form.productId);

  const filtered = data.requisitions.filter((req) => {
    const text = `${findName(data.products, req.productId)} ${req.requestedBy} ${req.checkedBy} ${req.note || ""}`.toLowerCase();
    return text.includes(filters.q.toLowerCase()) &&
      (!filters.product || req.productId === filters.product) &&
      (!filters.sector || req.sectorId === filters.sector) &&
      (!filters.requestedBy || req.requestedBy.toLowerCase().includes(filters.requestedBy.toLowerCase())) &&
      (!filters.checkedBy || req.checkedBy.toLowerCase().includes(filters.checkedBy.toLowerCase())) &&
      inPeriod(req.date, filters.start, filters.end);
  });

  return h(Section, {
    title: "Requisições de estoque",
    action: h(Button, { variant: "light", onClick: () => exportRequisitions(data, filtered) }, "Exportar CSV")
  },
    h(Card, null,
      h("div", { className: "grid gap-3 md:grid-cols-4" },
        h(Field, { label: "Produto" }, h(Select, { value: form.productId, onChange: (e) => {
          const prod = data.products.find((p) => p.id === e.target.value);
          setForm({ ...form, productId: prod.id, unit: prod.unit });
        } }, options(data.products))),
        h(Field, { label: "Quantidade" }, h(Input, { type: "number", step: "0.01", value: form.quantity, onChange: (e) => setForm({ ...form, quantity: e.target.value }) })),
        h(Field, { label: "Unidade" }, h(Select, { value: form.unit || selectedProduct?.unit, onChange: (e) => setForm({ ...form, unit: e.target.value }) }, units.map((unit) => h("option", { key: unit, value: unit }, unit)))),
        h(Field, { label: "Data" }, h(Input, { type: "date", value: form.date, onChange: (e) => setForm({ ...form, date: e.target.value }) })),
        h(Field, { label: "Quem tirou" }, h(PersonSelect, { data, value: form.requestedBy, onChange: (value) => setForm({ ...form, requestedBy: value }) })),
        h(Field, { label: "Quem conferiu" }, h(PersonSelect, { data, value: form.checkedBy, onChange: (value) => setForm({ ...form, checkedBy: value }) })),
        h(Field, { label: "Setor" }, h(Select, { value: form.sectorId, onChange: (e) => setForm({ ...form, sectorId: e.target.value }) }, options(data.sectors))),
        h(Field, { label: "Observação" }, h(Input, { value: form.note, onChange: (e) => setForm({ ...form, note: e.target.value }), placeholder: "Opcional" }))
      ),
      h("div", { className: "mt-4 flex flex-wrap gap-2" },
        h(Button, { onClick: save }, isEditing ? "Atualizar requisição" : "Salvar retirada"),
        isEditing && h(Button, { variant: "light", onClick: () => setForm(blank()) }, "Cancelar edição")
      )
    ),
    h(RequisitionFilters, { filters, setFilters, data }),
    h(DataTable, {
      headers: ["Data", "Produto", "Qtd", "Setor", "Quem tirou", "Conferiu", "Obs.", "Ações"],
      rows: filtered.map((req) => [
        brDate(req.date),
        findName(data.products, req.productId),
        `${req.quantity} ${req.unit}`,
        findName(data.sectors, req.sectorId),
        req.requestedBy,
        req.checkedBy,
        req.note || "-",
        h("div", { className: "flex gap-2" }, h(Button, { variant: "light", onClick: () => setForm(req) }, "Editar"), h(Button, { variant: "danger", onClick: () => remove(req.id) }, "Excluir"))
      ]),
      empty: "Nenhuma requisição encontrada."
    })
  );
}

function Production({ data, updateData }) {
  const blank = () => ({ id: "", date: today(), sectorId: data.sectors[0]?.id || "", item: "", plannedQuantity: "", producedQuantity: "", unit: "un", responsible: data.employees[1]?.name || "", checkedBy: data.employees[2]?.name || "", status: "pendente", loss: 0, note: "" });
  const [form, setForm] = useState(blank);
  const [filters, setFilters] = useState({ q: "", sector: "", responsible: "", start: "", end: "" });
  const isEditing = Boolean(form.id);

  const save = () => {
    if (!form.date || !form.sectorId || !form.item || !form.responsible || !form.checkedBy) {
      alert("Preencha data, setor, item produzido e responsáveis.");
      return;
    }
    updateData((current) => {
      const prod = { ...form, id: form.id || id(), plannedQuantity: num(form.plannedQuantity), producedQuantity: num(form.producedQuantity), loss: num(form.loss) };
      const productions = isEditing ? current.productions.map((item) => item.id === prod.id ? prod : item) : [prod, ...current.productions];
      return { ...current, productions };
    }, isEditing ? "Produção atualizada." : "Produção registrada.");
    setForm(blank());
  };

  const filtered = data.productions.filter((prod) => {
    const text = `${prod.item} ${prod.responsible} ${prod.checkedBy} ${prod.note || ""}`.toLowerCase();
    return text.includes(filters.q.toLowerCase()) &&
      (!filters.sector || prod.sectorId === filters.sector) &&
      (!filters.responsible || prod.responsible.toLowerCase().includes(filters.responsible.toLowerCase())) &&
      inPeriod(prod.date, filters.start, filters.end);
  });

  return h(Section, {
    title: "Produção",
    action: h(Button, { variant: "light", onClick: () => exportProduction(data, filtered) }, "Exportar CSV")
  },
    h(Card, null,
      h("div", { className: "grid gap-3 md:grid-cols-4" },
        h(Field, { label: "Data" }, h(Input, { type: "date", value: form.date, onChange: (e) => setForm({ ...form, date: e.target.value }) })),
        h(Field, { label: "Setor" }, h(Select, { value: form.sectorId, onChange: (e) => setForm({ ...form, sectorId: e.target.value }) }, options(data.sectors))),
        h(Field, { label: "Item produzido" }, h(Input, { value: form.item, onChange: (e) => setForm({ ...form, item: e.target.value }), placeholder: "Hot roll, arroz temperado..." })),
        h(Field, { label: "Status" }, h(Select, { value: form.status, onChange: (e) => setForm({ ...form, status: e.target.value }) }, statuses.map((status) => h("option", { key: status, value: status }, status)))),
        h(Field, { label: "Qtd programada" }, h(Input, { type: "number", step: "0.01", value: form.plannedQuantity, onChange: (e) => setForm({ ...form, plannedQuantity: e.target.value }) })),
        h(Field, { label: "Qtd produzida" }, h(Input, { type: "number", step: "0.01", value: form.producedQuantity, onChange: (e) => setForm({ ...form, producedQuantity: e.target.value }) })),
        h(Field, { label: "Unidade" }, h(Select, { value: form.unit, onChange: (e) => setForm({ ...form, unit: e.target.value }) }, units.map((unit) => h("option", { key: unit, value: unit }, unit)))),
        h(Field, { label: "Perda" }, h(Input, { type: "number", step: "0.01", value: form.loss, onChange: (e) => setForm({ ...form, loss: e.target.value }) })),
        h(Field, { label: "Responsável" }, h(PersonSelect, { data, value: form.responsible, onChange: (value) => setForm({ ...form, responsible: value }) })),
        h(Field, { label: "Quem conferiu" }, h(PersonSelect, { data, value: form.checkedBy, onChange: (value) => setForm({ ...form, checkedBy: value }) })),
        h("div", { className: "md:col-span-2" }, h(Field, { label: "Observação" }, h(Textarea, { value: form.note, onChange: (e) => setForm({ ...form, note: e.target.value }), rows: 2 })))
      ),
      h("div", { className: "mt-4 flex flex-wrap gap-2" },
        h(Button, { onClick: save }, isEditing ? "Atualizar produção" : "Salvar produção"),
        isEditing && h(Button, { variant: "light", onClick: () => setForm(blank()) }, "Cancelar edição")
      )
    ),
    h(ProductionFilters, { filters, setFilters, data }),
    h(DataTable, {
      headers: ["Data", "Setor", "Item", "Prog.", "Prod.", "Perda", "Responsável", "Status", "Ações"],
      rows: filtered.map((prod) => [
        brDate(prod.date),
        findName(data.sectors, prod.sectorId),
        prod.item,
        `${prod.plannedQuantity} ${prod.unit}`,
        `${prod.producedQuantity} ${prod.unit}`,
        `${prod.loss} ${prod.unit}`,
        prod.responsible,
        h(StatusBadge, { status: prod.status }),
        h("div", { className: "flex gap-2" },
          h(Button, { variant: "light", onClick: () => setForm(prod) }, "Editar"),
          h(Button, { variant: "danger", onClick: () => updateData({ ...data, productions: data.productions.filter((item) => item.id !== prod.id) }, "Produção excluída.") }, "Excluir")
        )
      ]),
      empty: "Nenhuma produção encontrada."
    })
  );
}

function Stock({ data, inventory, movements }) {
  const [filters, setFilters] = useState({ q: "", product: "", category: "", status: "" });
  const filtered = inventory.filter((row) => {
    const status = stockStatus(row);
    return `${row.product} ${findName(data.categories, row.categoryId)}`.toLowerCase().includes(filters.q.toLowerCase()) &&
      (!filters.product || row.productId === filters.product) &&
      (!filters.category || row.categoryId === filters.category) &&
      (!filters.status || status === filters.status);
  });

  return h(Section, {
    title: "Estoque atual",
    action: h("div", { className: "flex gap-2" },
      h(Button, { variant: "light", onClick: () => exportInventory(data, filtered) }, "Exportar estoque"),
      h(Button, { variant: "light", onClick: () => exportMovements(movements) }, "Exportar histórico")
    )
  },
    h(Card, null,
      h("div", { className: "grid gap-3 md:grid-cols-4" },
        h(Field, { label: "Busca rápida" }, h(Input, { value: filters.q, onChange: (e) => setFilters({ ...filters, q: e.target.value }), placeholder: "Produto ou categoria" })),
        h(Field, { label: "Produto" }, h(Select, { value: filters.product, onChange: (e) => setFilters({ ...filters, product: e.target.value }) }, h("option", { value: "" }, "Todos"), options(data.products))),
        h(Field, { label: "Categoria" }, h(Select, { value: filters.category, onChange: (e) => setFilters({ ...filters, category: e.target.value }) }, h("option", { value: "" }, "Todas"), options(data.categories))),
        h(Field, { label: "Alerta" }, h(Select, { value: filters.status, onChange: (e) => setFilters({ ...filters, status: e.target.value }) },
          h("option", { value: "" }, "Todos"),
          h("option", { value: "normal" }, "Normal"),
          h("option", { value: "baixo" }, "Baixo"),
          h("option", { value: "zerado" }, "Zerado")
        ))
      )
    ),
    h(DataTable, {
      headers: ["Produto", "Categoria", "Unidade", "Saldo", "Último custo", "Última mov.", "Alerta"],
      rows: filtered.map((row) => [
        row.product,
        findName(data.categories, row.categoryId),
        row.unit,
        h("strong", null, row.balance),
        money(row.lastCost),
        row.lastMovement ? brDate(row.lastMovement) : "-",
        h(StockBadge, { row })
      ]),
      empty: "Nenhum item de estoque encontrado."
    }),
    h(Card, null,
      h("h3", { className: "mb-3 font-black" }, "Histórico de movimentações"),
      h(SimpleTable, {
        headers: ["Data", "Tipo", "Produto", "Qtd", "Responsável", "Origem", "Valor"],
        rows: movements.slice(0, 80).map((move) => [brDate(move.date), move.type, move.product, `${move.quantity} ${move.unit}`, move.person, move.origin, move.value ? money(move.value) : "-"]),
        empty: "Sem movimentações."
      })
    )
  );
}

function Registries({ data, updateData }) {
  return h(Section, { title: "Cadastros" },
    h("div", { className: "grid gap-4 lg:grid-cols-2" },
      h(RegistryBox, { title: "Fornecedores", fields: ["name", "contact", "phone"], labels: ["Nome", "Contato", "Telefone"], rows: data.suppliers, onSave: (rows) => updateData({ ...data, suppliers: rows }, "Fornecedores atualizados.") }),
      h(ProductRegistry, { data, updateData }),
      h(RegistryBox, { title: "Categorias", fields: ["name"], labels: ["Nome"], rows: data.categories, onSave: (rows) => updateData({ ...data, categories: rows }, "Categorias atualizadas.") }),
      h(RegistryBox, { title: "Setores", fields: ["name"], labels: ["Nome"], rows: data.sectors, onSave: (rows) => updateData({ ...data, sectors: rows }, "Setores atualizados.") }),
      h(RegistryBox, { title: "Funcionários", fields: ["name", "role"], labels: ["Nome", "Função"], rows: data.employees, onSave: (rows) => updateData({ ...data, employees: rows }, "Funcionários atualizados.") })
    )
  );
}

function ProductRegistry({ data, updateData }) {
  const blank = { id: "", name: "", categoryId: data.categories[0]?.id || "", unit: "kg", minStock: 0 };
  const [form, setForm] = useState(blank);
  const save = () => {
    if (!form.name || !form.categoryId) return alert("Preencha nome e categoria.");
    const product = { ...form, id: form.id || id(), minStock: num(form.minStock) };
    const products = form.id ? data.products.map((item) => item.id === product.id ? product : item) : [...data.products, product];
    updateData({ ...data, products }, "Produtos atualizados.");
    setForm(blank);
  };
  const remove = (productId) => {
    const inUse = data.entries.some((entry) => entry.items.some((item) => item.productId === productId)) || data.requisitions.some((req) => req.productId === productId);
    if (inUse) return alert("Produto em uso não pode ser excluído. Edite o cadastro se necessário.");
    updateData({ ...data, products: data.products.filter((item) => item.id !== productId) }, "Produto excluído.");
  };
  return h(Card, null,
    h("h3", { className: "mb-3 text-lg font-black" }, "Produtos"),
    h("div", { className: "grid gap-2 md:grid-cols-5" },
      h(Input, { placeholder: "Nome", value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }),
      h(Select, { value: form.categoryId, onChange: (e) => setForm({ ...form, categoryId: e.target.value }) }, options(data.categories)),
      h(Select, { value: form.unit, onChange: (e) => setForm({ ...form, unit: e.target.value }) }, units.map((unit) => h("option", { key: unit, value: unit }, unit))),
      h(Input, { type: "number", step: "0.01", placeholder: "Mínimo", value: form.minStock, onChange: (e) => setForm({ ...form, minStock: e.target.value }) }),
      h(Button, { onClick: save }, form.id ? "Atualizar" : "Adicionar")
    ),
    h("div", { className: "mt-3 max-h-80 overflow-auto" },
      h(SimpleTable, {
        headers: ["Produto", "Categoria", "Un.", "Mín.", "Ações"],
        rows: data.products.map((product) => [
          product.name,
          findName(data.categories, product.categoryId),
          product.unit,
          product.minStock,
          h("div", { className: "flex gap-2" }, h(Button, { variant: "light", onClick: () => setForm(product) }, "Editar"), h(Button, { variant: "danger", onClick: () => remove(product.id) }, "Excluir"))
        ])
      })
    )
  );
}

function RegistryBox({ title, fields, labels, rows, onSave }) {
  const blank = Object.fromEntries(fields.map((field) => [field, ""]));
  const [form, setForm] = useState({ id: "", ...blank });
  const save = () => {
    if (!form[fields[0]]) return alert("Preencha o nome.");
    const item = { ...form, id: form.id || id() };
    onSave(form.id ? rows.map((row) => row.id === item.id ? item : row) : [...rows, item]);
    setForm({ id: "", ...blank });
  };
  return h(Card, null,
    h("h3", { className: "mb-3 text-lg font-black" }, title),
    h("div", { className: `grid gap-2 md:grid-cols-${Math.min(fields.length + 1, 4)}` },
      fields.map((field, index) => h(Input, { key: field, placeholder: labels[index], value: form[field] || "", onChange: (e) => setForm({ ...form, [field]: e.target.value }) })),
      h(Button, { onClick: save }, form.id ? "Atualizar" : "Adicionar")
    ),
    h("div", { className: "mt-3 max-h-72 overflow-auto" },
      h(SimpleTable, {
        headers: [...labels, "Ações"],
        rows: rows.map((row) => [
          ...fields.map((field) => row[field] || "-"),
          h("div", { className: "flex gap-2" },
            h(Button, { variant: "light", onClick: () => setForm(row) }, "Editar"),
            h(Button, { variant: "danger", onClick: () => onSave(rows.filter((item) => item.id !== row.id)) }, "Excluir")
          )
        ])
      })
    )
  );
}

function DataTable({ headers, rows, empty }) {
  return h(Card, { className: "overflow-hidden p-0" },
    h("div", { className: "overflow-x-auto" },
      h("table", { className: "w-full min-w-[760px] text-left text-sm" },
        h("thead", { className: "bg-nori text-white" }, h("tr", null, headers.map((head) => h("th", { key: head, className: "px-3 py-3 font-black" }, head)))),
        h("tbody", null,
          rows.length ? rows.map((row, index) => h("tr", { key: index, className: "border-b border-steel last:border-0" }, row.map((cell, i) => h("td", { key: i, className: "px-3 py-3 align-top" }, cell)))) :
            h("tr", null, h("td", { className: "px-3 py-6 text-center text-sumi/60", colSpan: headers.length }, empty || "Sem registros."))
        )
      )
    )
  );
}

function SimpleTable({ headers, rows, empty }) {
  return h("div", { className: "overflow-x-auto" },
    h("table", { className: "w-full min-w-[520px] text-left text-sm" },
      h("thead", null, h("tr", { className: "border-b border-steel" }, headers.map((head) => h("th", { key: head, className: "py-2 pr-3 font-black text-sumi/70" }, head)))),
      h("tbody", null,
        rows?.length ? rows.map((row, index) => h("tr", { key: index, className: "border-b border-steel/70 last:border-0" }, row.map((cell, i) => h("td", { key: i, className: "py-2 pr-3 align-top" }, cell)))) :
          h("tr", null, h("td", { className: "py-5 text-center text-sumi/55", colSpan: headers.length }, empty || "Sem registros."))
      )
    )
  );
}

function FilterBar({ filters, setFilters, data, supplier, product }) {
  return h(Card, null,
    h("div", { className: "grid gap-3 md:grid-cols-5" },
      h(Field, { label: "Busca rápida" }, h(Input, { value: filters.q, onChange: (e) => setFilters({ ...filters, q: e.target.value }), placeholder: "Documento, pessoa..." })),
      supplier && h(Field, { label: "Fornecedor" }, h(Select, { value: filters.supplier, onChange: (e) => setFilters({ ...filters, supplier: e.target.value }) }, h("option", { value: "" }, "Todos"), options(data.suppliers))),
      product && h(Field, { label: "Produto" }, h(Select, { value: filters.product, onChange: (e) => setFilters({ ...filters, product: e.target.value }) }, h("option", { value: "" }, "Todos"), options(data.products))),
      h(Field, { label: "Data inicial" }, h(Input, { type: "date", value: filters.start, onChange: (e) => setFilters({ ...filters, start: e.target.value }) })),
      h(Field, { label: "Data final" }, h(Input, { type: "date", value: filters.end, onChange: (e) => setFilters({ ...filters, end: e.target.value }) }))
    )
  );
}

function RequisitionFilters({ filters, setFilters, data }) {
  return h(Card, null,
    h("div", { className: "grid gap-3 md:grid-cols-4 lg:grid-cols-7" },
      h(Field, { label: "Busca" }, h(Input, { value: filters.q, onChange: (e) => setFilters({ ...filters, q: e.target.value }) })),
      h(Field, { label: "Produto" }, h(Select, { value: filters.product, onChange: (e) => setFilters({ ...filters, product: e.target.value }) }, h("option", { value: "" }, "Todos"), options(data.products))),
      h(Field, { label: "Setor" }, h(Select, { value: filters.sector, onChange: (e) => setFilters({ ...filters, sector: e.target.value }) }, h("option", { value: "" }, "Todos"), options(data.sectors))),
      h(Field, { label: "Quem tirou" }, h(Input, { value: filters.requestedBy, onChange: (e) => setFilters({ ...filters, requestedBy: e.target.value }) })),
      h(Field, { label: "Conferiu" }, h(Input, { value: filters.checkedBy, onChange: (e) => setFilters({ ...filters, checkedBy: e.target.value }) })),
      h(Field, { label: "Início" }, h(Input, { type: "date", value: filters.start, onChange: (e) => setFilters({ ...filters, start: e.target.value }) })),
      h(Field, { label: "Fim" }, h(Input, { type: "date", value: filters.end, onChange: (e) => setFilters({ ...filters, end: e.target.value }) }))
    )
  );
}

function ProductionFilters({ filters, setFilters, data }) {
  return h(Card, null,
    h("div", { className: "grid gap-3 md:grid-cols-5" },
      h(Field, { label: "Busca" }, h(Input, { value: filters.q, onChange: (e) => setFilters({ ...filters, q: e.target.value }), placeholder: "Item ou responsável" })),
      h(Field, { label: "Setor" }, h(Select, { value: filters.sector, onChange: (e) => setFilters({ ...filters, sector: e.target.value }) }, h("option", { value: "" }, "Todos"), options(data.sectors))),
      h(Field, { label: "Responsável" }, h(Input, { value: filters.responsible, onChange: (e) => setFilters({ ...filters, responsible: e.target.value }) })),
      h(Field, { label: "Início" }, h(Input, { type: "date", value: filters.start, onChange: (e) => setFilters({ ...filters, start: e.target.value }) })),
      h(Field, { label: "Fim" }, h(Input, { type: "date", value: filters.end, onChange: (e) => setFilters({ ...filters, end: e.target.value }) }))
    )
  );
}

function PersonSelect({ data, value, onChange }) {
  return h("div", { className: "grid gap-2" },
    h(Select, { value: value || "", onChange: (e) => onChange(e.target.value) }, h("option", { value: "" }, "Selecione"), data.employees.map((emp) => h("option", { key: emp.id, value: emp.name }, emp.name))),
    h(Input, { value: value || "", onChange: (e) => onChange(e.target.value), placeholder: "Ou digite outro nome" })
  );
}

function StatusBadge({ status }) {
  const cls = status === "finalizado" ? "bg-green-100 text-green-800" : status === "em produção" ? "bg-yellow-100 text-yellow-800" : "bg-slate-100 text-slate-700";
  return h("span", { className: `inline-flex rounded px-2 py-1 text-xs font-black ${cls}` }, status);
}

function StockBadge({ row }) {
  const status = stockStatus(row);
  const cls = status === "zerado" ? "bg-tuna text-white" : status === "baixo" ? "bg-yellow-100 text-yellow-900" : "bg-green-100 text-green-800";
  return h("span", { className: `inline-flex rounded px-2 py-1 text-xs font-black uppercase ${cls}` }, status);
}

function stockStatus(row) {
  if (row.balance <= 0) return "zerado";
  if (row.balance <= row.minStock) return "baixo";
  return "normal";
}

function blankEntryItem(data) {
  const product = data.products[0] || { id: "", categoryId: "", unit: "kg" };
  return { id: "", productId: product.id, categoryId: product.categoryId, quantity: "", unit: product.unit, unitCost: "" };
}

function options(list) {
  return list.map((item) => h("option", { key: item.id, value: item.id }, item.name));
}

function findName(list, idValue) {
  return list.find((item) => item.id === idValue)?.name || "-";
}

function inPeriod(date, start, end) {
  return (!start || date >= start) && (!end || date <= end);
}

function brDate(date) {
  if (!date) return "-";
  return date.split("-").reverse().join("/");
}

function exportEntries(data, entries) {
  downloadCsv("entradas.csv", [
    ["Data", "Fornecedor", "Documento", "Recebido por", "Produto", "Categoria", "Quantidade", "Unidade", "Custo unitario", "Total"],
    ...entries.flatMap((entry) => entry.items.map((item) => [entry.date, findName(data.suppliers, entry.supplierId), entry.document, entry.receivedBy, findName(data.products, item.productId), findName(data.categories, item.categoryId), item.quantity, item.unit, item.unitCost, num(item.quantity) * num(item.unitCost)]))
  ]);
}

function exportRequisitions(data, reqs) {
  downloadCsv("requisicoes.csv", [
    ["Data", "Produto", "Quantidade", "Unidade", "Quem tirou", "Quem conferiu", "Setor", "Observacao"],
    ...reqs.map((req) => [req.date, findName(data.products, req.productId), req.quantity, req.unit, req.requestedBy, req.checkedBy, findName(data.sectors, req.sectorId), req.note || ""])
  ]);
}

function exportProduction(data, items) {
  downloadCsv("producao.csv", [
    ["Data", "Setor", "Item", "Programado", "Produzido", "Unidade", "Responsavel", "Conferiu", "Status", "Perda", "Observacao"],
    ...items.map((item) => [item.date, findName(data.sectors, item.sectorId), item.item, item.plannedQuantity, item.producedQuantity, item.unit, item.responsible, item.checkedBy, item.status, item.loss, item.note || ""])
  ]);
}

function exportInventory(data, rows) {
  downloadCsv("estoque-atual.csv", [
    ["Produto", "Categoria", "Unidade", "Saldo", "Ultimo custo", "Ultima movimentacao", "Alerta"],
    ...rows.map((row) => [row.product, findName(data.categories, row.categoryId), row.unit, row.balance, row.lastCost, row.lastMovement, stockStatus(row)])
  ]);
}

function exportMovements(rows) {
  downloadCsv("historico-movimentacoes.csv", [
    ["Data", "Tipo", "Produto", "Quantidade", "Unidade", "Responsavel", "Origem", "Valor"],
    ...rows.map((row) => [row.date, row.type, row.product, row.quantity, row.unit, row.person, row.origin, row.value])
  ]);
}

createRoot(document.getElementById("root")).render(h(App));
