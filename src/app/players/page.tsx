import { getPlayers } from "@/lib/queries";
import PlayersContent from "./players-content";
import { serialize } from "@/lib/utils";

export const revalidate = 300;

export default async function PlayersPage() {
  const players = await getPlayers();
  return <PlayersContent players={serialize(players)} />;
}
