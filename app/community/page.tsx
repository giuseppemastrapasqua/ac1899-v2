import type { Metadata } from "next";
import RabdoCommunity from "../../components/RabdoCommunity";
import styles from "../../components/rabdo-community.module.css";

export const metadata: Metadata = { title: "RABDO Community", description: "Vota il sondaggio, partecipa ai pronostici gratuiti e proponi una domanda a RABDO.", alternates: { canonical: "/community" } };
export default function CommunityPage() {
  return <main className={styles.communityPage}><RabdoCommunity /></main>;
}

