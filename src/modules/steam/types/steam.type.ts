export interface SteamProfileResult {
  provider: "steam",
  _json: any,
  id: string,
  displayName: string,
  photos: Array<{ value: string }>; //[0] - small, [1] - medium, [2] - large
}