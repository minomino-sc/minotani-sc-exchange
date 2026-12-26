
import {
  auth,
  googleProvider,
  signInWithRedirect,
  onAuthStateChanged,
  signOut
} from "./firebase.js";

// 画面表示用の領域を作成
const main = document.querySelector("main");

const loginArea = document.createElement("section");
loginArea.style.cssText = `
  background: white;
  margin-top: 20px;
  padding: 24px 18px;
  border-radius: 10px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
`;

const statusText = document.createElement("p");
statusText.textContent = "ログイン状態を確認しています。";

const loginButton = document.createElement("button");
loginButton.textContent = "Googleでログイン";
loginButton.style.cssText = `
  background: #14532d;
  color: white;
  border: none;
  padding: 13px 24px;
  border-radius: 6px;
  font-size: 16px;
  margin: 10px;
`;

const logoutButton = document.createElement("button");
logoutButton.textContent = "ログアウト";
logoutButton.style.cssText = `
  background: #666;
  color: white;
  border: none;
  padding: 13px 24px;
  border-radius: 6px;
  font-size: 16px;
  margin: 10px;
  display: none;
`;

const noticeText = document.createElement("p");
noticeText.style.cssText = `
  font-size: 13px;
  color: #666;
  line-height: 1.7;
`;

loginArea.append(
  statusText,
  loginButton,
  logoutButton,
  noticeText
);

main.appendChild(loginArea);

// Googleログイン
loginButton.addEventListener("click", async () => {
  loginButton.disabled = true;
  statusText.textContent = "Googleログイン画面へ移動します。";

  try {
    await signInWithRedirect(auth, googleProvider);
  } catch (error) {
    console.error(error);
    statusText.textContent =
      "ログインできませんでした。時間をおいて再度お試しください。";
    loginButton.disabled = false;
  }
});

// ログアウト
logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    statusText.textContent = "ログアウトに失敗しました。";
  }
});

// ログイン状態の確認
onAuthStateChanged(auth, (user) => {
  if (user) {
    statusText.textContent =
      `ログイン中：${user.displayName || user.email}`;

    loginButton.style.display = "none";
    logoutButton.style.display = "inline-block";

    noticeText.textContent =
      "現在、メンバーの利用承認を準備しています。承認とアクセス制限の設定が完了するまでは、チーム情報は利用できません。";
  } else {
    statusText.textContent = "ログインしていません。";

    loginButton.style.display = "inline-block";
    loginButton.disabled = false;
    logoutButton.style.display = "none";

    noticeText.textContent =
      "箕谷SCの関係者専用システムです。";
  }
});
