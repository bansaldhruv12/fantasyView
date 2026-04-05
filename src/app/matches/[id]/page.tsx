import { getMatchDetail, getMatches } from "@/lib/queries";
import MatchDetailContent from "./match-detail-content";
import { serialize } from "@/lib/utils";

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [data, allMatches] = await Promise.all([
    getMatchDetail(id),
    getMatches(),
  ]);
  return (
    <MatchDetailContent data={serialize(data)} allMatches={serialize(allMatches)} currentId={id} />
  );
}
