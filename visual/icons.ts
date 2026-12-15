import raw from "./operator-icons.json";
const icons:Readonly<Record<string,string>>=raw;
export function operatorIcon(kind:string):string{return Object.hasOwn(icons,kind)?icons[kind]!:icons["unknown"]!;}
