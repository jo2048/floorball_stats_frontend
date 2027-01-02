import { Config } from "../config.js"

/** Address of the logo of a club, if it has one */
function getClubLogo(club: Club | null): string | null {
  if (!club?.logo) return null
  // a path is relative to the root of the official site, one level above the API
  return club.logo.startsWith("data:") ? club.logo : new URL("../" + club.logo, Config.getInstance().baseUrl).href
}


class ClubRegistry {

  static clubCache: Map<number, Club> = new Map()

  static getOrRegisterClub(clubData: Club): Club {
    if (!this.clubCache.has(clubData.id)) {
      clubData.getNameFormatted = () => { return clubData.name }
      clubData.halls.forEach(hall => HallRegistry.getOrRegisterSporthall(hall))
      this.clubCache.set(clubData.id, clubData)
    }
    return this.clubCache.get(clubData.id)
  }

  static getClubById(clubId: number): Club | null {
    if (this.clubCache.has(clubId)) 
      return this.clubCache.get(clubId)
    return null
  }
}

class HallRegistry {
  static cache: Map<number, SportHall> = new Map()

  static getOrRegisterSporthall(data: SportHall): SportHall {
    if (!this.cache.has(data.id)) {
      this.cache.set(data.id, data)
    }
    return this.cache.get(data.id)
  }

  static getSporthallById(sportHallId: number): SportHall {
    if (!this.cache.has(sportHallId)) {
      return {
        id: sportHallId,
        city: "No data",
        name: "No data",
        postcode: 0,
        streetaddress: "No data"
      }
    }
    return this.cache.get(sportHallId)
  }
}

export { ClubRegistry, HallRegistry, getClubLogo }