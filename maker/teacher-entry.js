// 학생 주문서 상단에서 구글 로그인과 관리자 페이지 이동을 처리한다.
import { getSongClient, googleLogin } from "./teacher-auth.js";

const login = document.getElementById("teacherLogin");
const admin = document.getElementById("teacherLink");
const status = document.getElementById("teacherStatus");
const room = new URLSearchParams(location.search).get("room");
const adminUrl = new URL("admin.html", location.href);
if (room) adminUrl.searchParams.set("room", room);
admin.href = adminUrl.href;

let revision = 0;
let subscribed = false;

async function showSession(client, session) {
  const current = ++revision;
  admin.hidden = true;
  login.hidden = false;
  if (!session) return;
  try {
    const { data, error } = await client.rpc("song_maker_is_teacher");
    if (current !== revision) return;
    if (error) throw error;
    login.hidden = data === true;
    admin.hidden = !login.hidden;
    status.textContent = login.hidden ? "" : "관리자 계정으로 다시 로그인해 주세요.";
  } catch {
    if (current === revision) status.textContent = "관리자 권한을 확인하지 못했어요. 다시 로그인해 주세요.";
  }
}

async function restore() {
  try {
    const client = await getSongClient();
    if (!subscribed) {
      client.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => showSession(client, session), 0);
      });
      subscribed = true;
    } else {
      const { data } = await client.auth.getSession();
      await showSession(client, data.session);
    }
  } catch {
    status.textContent = "로그인 서비스를 불러오지 못했어요. 다시 눌러 주세요.";
  }
}

login.addEventListener("click", async () => {
  login.disabled = true;
  status.textContent = "";
  try {
    const returnUrl = new URL("./", location.href);
    if (room) returnUrl.searchParams.set("room", room);
    await googleLogin(await getSongClient(), returnUrl);
  } catch {
    status.textContent = "구글 로그인을 시작하지 못했어요. 다시 눌러 주세요.";
  } finally {
    login.disabled = false;
  }
});

const params = new URLSearchParams(location.search);
if (params.has("error") || /[#&]error=/.test(location.hash)) {
  status.textContent = "로그인을 마치지 못했어요. 다시 눌러 주세요.";
}
function hasSession() {
  try { return !!sessionStorage.getItem("song-maker-admin"); }
  catch { return false; }
}
if (params.has("code") || hasSession()) restore();
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  status.textContent = "";
  ++revision;
  admin.hidden = true;
  login.hidden = false;
  if (hasSession()) restore();
});
