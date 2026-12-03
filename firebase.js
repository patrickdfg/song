// 노래 주문서와 선생님 페이지가 함께 쓰는 Firebase 실시간 DB 연결 코드
import { FIREBASE_CONFIG } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2";
let conn = null;

export const configured = !!FIREBASE_CONFIG;

export function roomCode() {
  const r = new URLSearchParams(location.search).get("room") || "basic";
  return r.replace(/[^0-9A-Za-z가-힣_-]/g, "").slice(0, 20) || "basic";
}

export function connect() {
  if (!configured) return Promise.reject(new Error("no-config"));
  if (!conn) {
    conn = (async () => {
      const { initializeApp } = await import(`${SDK}/firebase-app.js`);
      const d = await import(`${SDK}/firebase-database.js`);
      const app = initializeApp(FIREBASE_CONFIG, "song");
      return { d, db: d.getDatabase(app) };
    })();
  }
  return conn;
}

export function ordersPath(room) {
  return `songOrders/${room}`;
}
