import AdminGuard from "../../../components/AdminGuard";
import FanWorkspace from "../../../components/FanWorkspace";
export const metadata={title:"Autori e articoli dei tifosi",robots:{index:false,follow:false}};
export default function FansAdmin(){return <AdminGuard><main className="ac1899-home min-h-screen"><FanWorkspace admin/></main></AdminGuard>;}
