import { createContext, useContext, useState, type ReactNode } from "react";
import { clearSession, signIn, type Row } from "./api";
import { tr, type Lang } from "./locale";
const C=createContext({user:null as Row|null, login:async(_u:string,_p:string)=>({} as Row), logout:()=>{},lang:"en" as Lang,t:(s:string)=>s,toggle:()=>{}});
export function LiveProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<Row|null>(null);
 const [lang,setLang]=useState<Lang>(()=>localStorage.getItem("vyntex-live-language")==="ne"?"ne":"en");
 return <C.Provider value={{user,login:async(u,p)=>{const x=await signIn(u,p);setUser(x);return x;},logout:()=>{clearSession();setUser(null)},lang,t:s=>tr(s,lang),toggle:()=>setLang(v=>{const n=v==="en"?"ne":"en";localStorage.setItem("vyntex-live-language",n);return n;})}}>{children}</C.Provider>
}
export const useLive=()=>useContext(C);
