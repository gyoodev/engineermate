// The signed-in Cloud Drive URL contains the writable node handle. A public
// /folder/...#... share link has a different handle and must never be saved.
export function megaFolderId(value: string) {
  const input = value.trim();
  if (!input) return "";
  return /^(?:https:\/\/(?:www\.)?mega\.(?:nz|io)\/fm\/)?([\w-]{8})\/?$/.exec(input)?.[1] ?? null;
}
