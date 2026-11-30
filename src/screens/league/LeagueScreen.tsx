/**
 * League_Screen (32, `#league`): the Leaderboard, which now lives under Compete beside Races (UI review).
 * The route stays so Today's ranking chip, Inbox lines and links keep working: it opens Compete on the
 * Leaderboard tab.
 */
import { RacesScreen } from '../race/RacesScreen';

export function LeagueScreen() {
  return <RacesScreen initialTab="board" testID="screen-league" />;
}
