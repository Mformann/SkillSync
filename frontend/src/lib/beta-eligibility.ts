import type { Session } from "@supabase/supabase-js";

export const betaTermsVersion = "2026-12-22";
export const closureEmail = "mailto:mann@akyrastudios.com?subject=Close%20my%20SkillSync%20account";

export function hasBetaDeclaration(session: Session): boolean {
  // updateUser fires before refreshSession issues a token carrying the new declaration.
  // This only controls the UI. The API checks the claim on its verified token.
  try {
    const payload = session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).user_metadata?.adult_beta_terms === betaTermsVersion;
  } catch {
    return false;
  }
}
