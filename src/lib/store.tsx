import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { seedWorkspace, emptyWorkspace } from "./demo";
import type { Workspace } from "./types";
const KEY = "vyntex-local-demo-v1";
type Toast = {
  id: number;
  message: string;
  kind: "success" | "error" | "info";
};
type Store = {
  workspace: Workspace;
  retailers: {id:string; name:string}[];
  activeId: string;
  switchRetailer: (id:string)=>void;
  addRetailer: (name:string, owner:string)=>void;
  update: (fn: (old: Workspace) => Workspace) => boolean;
  replace: (w: Workspace) => void;
  notify: (message: string, kind?: Toast["kind"]) => void;
  toasts: Toast[];
  dismiss: (id: number) => void;
};
const Context = createContext<Store | null>(null);
function init(): Workspace {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (
        v?.version === 1 &&
        Array.isArray(v.products) &&
        Array.isArray(v.sales) &&
        Array.isArray(v.credit) &&
        Array.isArray(v.purchases) &&
        Array.isArray(v.movements) &&
        Array.isArray(v.customers) &&
        v.shop
      )
        return v;
    }
  } catch {}
  return seedWorkspace();
}
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [registry, setRegistry] = useState<{active:string; shops:Record<string,Workspace>}>(()=>{
    try { const saved=JSON.parse(localStorage.getItem("vyntex-retailers-v2")||"null"); if(saved?.shops?.[saved.active]) return saved; } catch {}
    const first=init();
    const second=seedWorkspace(); second.shop={...second.shop,name:"Himalayan Kirana"}; second.sales=second.sales.filter((_,i)=>i%2===0); second.products=second.products.map(p=>({...p,stock:p.stock*2})); second.credit=[];
    const third=emptyWorkspace("Demo owner","Valley Fresh"); third.fixture=true; third.products=[{id:"fresh1",name:"Apples 1kg",sku:"FRESH-01",category:"Produce",purchasePrice:120,sellingPrice:160,stock:45,minStock:10},{id:"fresh2",name:"Potatoes 1kg",sku:"FRESH-02",category:"Produce",purchasePrice:35,sellingPrice:50,stock:80,minStock:20}];
    return {active:"everest",shops:{everest:{...first,shop:{...first.shop,name:first.fixture?"Everest Mart":first.shop.name}},himalayan:second,valley:third}};
  });
  const registryRef=useRef(registry);
  const workspace=registry.shops[registry.active];
  const current=useRef(workspace);
  function commit(next:typeof registry){localStorage.setItem("vyntex-retailers-v2",JSON.stringify(next));registryRef.current=next;current.current=next.shops[next.active];setRegistry(next);}
  function setWorkspace(w:Workspace){const r=registryRef.current;commit({...r,shops:{...r.shops,[r.active]:w}});}
  function switchRetailer(id:string){const r=registryRef.current;if(r.shops[id])try{commit({...r,active:id});}catch{notify("Unable to save workspace", "error");}}
  function addRetailer(name:string,owner:string){const r=registryRef.current;const id=crypto.randomUUID();try{commit({active:id,shops:{...r.shops,[id]:emptyWorkspace(owner,name)}});notify("Retailer created");}catch{notify("Unable to save retailer","error");}}
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) =>
    setToasts((t) => t.filter((x) => x.id !== id));
  const notify = (message: string, kind: Toast["kind"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, message, kind }]);
    window.setTimeout(() => dismiss(id), 4500);
  };
  const update = (fn: (w: Workspace) => Workspace) => {
    try {
      const result = fn(current.current);
      setWorkspace(result);
      return true;
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Could not complete action.",
        "error",
      );
      return false;
    }
  };
  const replace = (w: Workspace) => {
    setWorkspace(w);
  };
  return (
    <Context.Provider
      value={{ workspace, update, replace, notify, toasts, dismiss, activeId:registry.active, retailers:Object.entries(registry.shops).map(([id,w])=>({id,name:w.shop.name})), switchRetailer, addRetailer }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkspace() {
  const v = useContext(Context);
  if (!v) throw new Error("WorkspaceProvider is missing");
  return v;
}
