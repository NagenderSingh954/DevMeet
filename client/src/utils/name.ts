export const iconImag=(s:string):string=>{
    return s.slice(0,2)
}
export function getCurrentUser():string | null{
    let name=sessionStorage.getItem("devmeet_name")
    return name;
}