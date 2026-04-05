import { getLeaderboard, getMatches } from "@/lib/queries";
import { HomeContent } from "@/app/home-content";
import { serialize } from "@/lib/utils";

export default async function HomePage() {
  const [leaderboard, matches] = await Promise.all([
    getLeaderboard(),
    getMatches(),
  ]);

  return <HomeContent leaderboard={serialize(leaderboard)} matches={serialize(matches)} />;
}
