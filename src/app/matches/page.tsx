import { getMatches } from "@/lib/queries";
import MatchesContent from "./matches-content";
import { serialize } from "@/lib/utils";

export const revalidate = 300;

export default async function MatchesPage() {
  const matches = await getMatches();
  return <MatchesContent matches={serialize(matches)} />;
}
