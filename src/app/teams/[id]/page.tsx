import { getTeamDetail, getMatches } from "@/lib/queries";
import TeamDetailContent from "./team-detail-content";
import { notFound } from "next/navigation";
import { serialize } from "@/lib/utils";

export default async function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [team, matches] = await Promise.all([getTeamDetail(id), getMatches()]);

  if (!team) notFound();

  return <TeamDetailContent team={serialize(team)} allMatches={serialize(matches)} />;
}
