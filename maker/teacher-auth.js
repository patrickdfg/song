// 주문서와 관리자 화면이 같은 구글 로그인 세션을 사용하도록 연결한다.
import { url, publicKey } from "./config.js";

let client;

export async function getSongClient() {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/+esm");
  client ??= createClient(url, publicKey, {
    auth: { flowType: "pkce", storage: sessionStorage, storageKey: "song-maker-admin" }
  });
  return client;
}

export async function googleLogin(client, returnUrl) {
  const { error } = await client.auth.signInWithOAuth({
    provider: "google", options: { redirectTo: returnUrl.href, queryParams: { prompt: "select_account" } }
  });
  if (error) throw error;
}
