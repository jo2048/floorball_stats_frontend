import { CACHE_CONFIG } from "../cache.config.ts";
import { apiRequest, forSeason } from "./api.ts";
import type { PlayerGame } from "./game.js";

const { currentSeason } = CACHE_CONFIG.durations;

async function playersRequest(payload: object, isValid?: (data: any) => boolean): Promise<[number, any]> {
  try {
    return [200, await apiRequest("public_players_get.php", payload, currentSeason, isValid)];
  } catch (error: any) {
    console.error(`Error fetching player data: ${error.message}`);
    return [500, null];
  }
}

function searchPlayerByName(playerName: string) {
  return playersRequest({ text: playerName, command: "search" });
}

// command = get or match
function fetchPlayerData(playerId: number, command: string) {
  const isValid = command === "get" ? (data: any) => !!data?.id : (data: any) => Array.isArray(data?.list_match);
  return playersRequest({ id: playerId, command: command }, isValid);
}


const teamPlayersCache: Map<number, any> = new Map()

async function getTeamPlayers(teamId: number): Promise<any> {
  if (!teamPlayersCache.has(teamId)) {
    const players = await fetchTeamPlayers(teamId)
    teamPlayersCache.set(teamId, players[1])
  }
  return teamPlayersCache.get(teamId)
}

function fetchTeamPlayers(teamId: number) {
  return playersRequest({ id: teamId, command: "team" });
}

interface GetGamePlayersResult {
  "assist": number,
  "fault": number,
  "firstname": string,
  "goal": number,
  "goal_conceed": boolean,
  "has_fullstats": boolean,
  "has_stats": any,
  "id": number,
  "iscaptain": number,
  "isgoalkeeper": number,
  "isprivate": number,
  "lastname": string,
  "matchid": number,
  "mvp": number,
  "number": number,
  "pc_saves"?: null,
  "photo": string,
  "saves"?: number,
  "sex": string,
  "teamid": number
}

function gamePlayerResultToGameParticipation(gamePlayerResult: GetGamePlayersResult): GameParticipation {
  return {
    playerId: gamePlayerResult.id,
    teamId: gamePlayerResult.teamid
  }
}

/** Ids of the players who were with (or against) the player in a game, or null if the lineup is unavailable */
async function getGamePlayersFilteredByTeam(game: PlayerGame, playerId: number, sameTeam = true): Promise<number[] | null> {
  try {
    const lineup: Array<GetGamePlayersResult> = await apiRequest(
      "public_mt_match_get.php",
      { id: game.id, command: "player", old: true },
      (_, storedAt) => forSeason(game.getSeason(), storedAt)
    );
    const participations = lineup.map(gamePlayerResultToGameParticipation);
    const teamId = participations.find(p => p.playerId == playerId)?.teamId;
    if (teamId === undefined) return null;
    return participations.filter(p => sameTeam ? p.teamId == teamId : p.teamId != teamId).map(p => p.playerId);
  } catch (error: any) {
    console.error(`Error fetching lineup: ${error.message}`);
    return null;
  }
}

export { searchPlayerByName, fetchPlayerData, getTeamPlayers, getGamePlayersFilteredByTeam };
