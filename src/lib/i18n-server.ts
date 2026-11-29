import { cookies } from "next/headers";
import { LANG_COOKIE, normalizeLang, type Lang } from "./i18n";

export async function getServerLang(): Promise<Lang> {
  try {
    const store = await cookies();
    return normalizeLang(store.get(LANG_COOKIE)?.value);
  } catch {
    return "fr";
  }
}
