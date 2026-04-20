export type Unit = "kg" | "g" | "un" | "cx" | "l" | "ml" | "pacote";
export type ProductionStatus = "pendente" | "em produção" | "finalizado";

export type Supplier = { id: string; name: string; phone?: string; contact?: string };
export type Category = { id: string; name: string };
export type Sector = { id: string; name: string };
export type Employee = { id: string; name: string; role?: string };
export type Product = {
  id: string;
  name: string;
  categoryId: string;
  unit: Unit;
  minStock: number;
};

export type EntryItem = {
  id: string;
  productId: string;
  categoryId: string;
  quantity: number;
  unit: Unit;
  unitCost: number;
};

export type Entry = {
  id: string;
  supplierId: string;
  document: string;
  date: string;
  receivedBy: string;
  items: EntryItem[];
};

export type Requisition = {
  id: string;
  productId: string;
  quantity: number;
  unit: Unit;
  date: string;
  requestedBy: string;
  checkedBy: string;
  sectorId: string;
  note?: string;
};

export type Production = {
  id: string;
  date: string;
  sectorId: string;
  item: string;
  plannedQuantity: number;
  producedQuantity: number;
  unit: Unit;
  responsible: string;
  checkedBy: string;
  status: ProductionStatus;
  loss: number;
  note?: string;
};
