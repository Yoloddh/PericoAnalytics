import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function database(filename){
 const db=new DatabaseSync(filename);
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='comparisons'").get())db.exec(readFileSync(new URL('../drizzle/0000_comparisons.sql',import.meta.url),'utf8'));
 return {prepare(sql){return {bind(...args){return {run:()=>db.prepare(sql).run(...args),first:()=>db.prepare(sql).get(...args)}}}}};
}
