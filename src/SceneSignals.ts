import {createContext,useContext,useEffect} from 'react';
import type {ProjectKey} from './ProjectCatalog';
export type SceneSignal={id:ProjectKey;active?:number[];count?:number;values?:number[];query?:number[];points?:number[][];labels?:string[];mode?:string;phase?:number;detail?:string};
export const SceneSignalContext=createContext<((s:SceneSignal)=>void)|null>(null);
export function useSceneSignal(signal:SceneSignal){
 const send=useContext(SceneSignalContext);const serialized=JSON.stringify(signal);
 useEffect(()=>{if(send)send(JSON.parse(serialized) as SceneSignal)},[send,serialized]);
}
