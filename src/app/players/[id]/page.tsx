import { notFound } from "next/navigation";
import { getPlayerDetail } from "@/lib/queries";
import { PlayerDetailContent } from "./player-detail-content";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PlayerDetailPage({ params }: PageProps) {
  const { id } = await params;

  const [player, ownerInfo] = await Promise.all([
    getPlayerDetail(id),
    findOwnerOfPlayer(id),
  ]);

  if (!player) {
    notFound();
  }

  const { serialize } = await import("@/lib/utils");

  return (
    <PlayerDetailContent
      player={serialize(player)}
      ownerInfo={serialize(ownerInfo)}
    />
  );
}

async function findOwnerOfPlayer(playerId: string) {
  try {
    const { dbConnect } = await import("@/lib/db");
    const FantasyTeamModel = (await import("@/lib/models/FantasyTeam")).default;
    await dbConnect();

    const team: any = await FantasyTeamModel.findOne({
      "players.player": playerId,
    })
      .populate("ownerId", "name")
      .select("name ownerId jerseyColor")
      .lean();

    if (!team) return null;

    return {
      teamId: team._id?.toString(),
      teamName: team.name,
      ownerName: team.ownerId?.name || "",
      jerseyColor: team.jerseyColor || "",
    };
  } catch {
    return null;
  }
}
