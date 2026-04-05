import { getTeams } from "@/lib/queries";
import { TeamsContent } from "@/app/teams/teams-content";
import { serialize } from "@/lib/utils";

export default async function TeamsPage() {
  const teams = await getTeams();
  return <TeamsContent teams={serialize(teams)} />;
}
