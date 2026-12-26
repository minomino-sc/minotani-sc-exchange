
import {
  auth,
  googleProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "./firebase.js";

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

loginButton.addEventListener("click", async () => {
  loginButton.disabled = true;
  statusText.textContent = "Googleログインを実行しています。";

  try {
    const result = await signInWithPopup(auth, googleProvider);

    statusText.textContent =
      `ログイン中：${result.user.displayName || result.user.email}`;

    noticeText.textContent =
      "現在、メンバーの利用承認を準備しています。チーム情報はまだ利用できません。";

  } catch (error) {
    console.error("Googleログインエラー:", error);

    statusText.textContent =
      "ログインできませんでした。";

    noticeText.textContent =
      `エラーコード：${error.code || "不明"}`;

    loginButton.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error(error);
    statusText.textContent = "ログアウトに失敗しました。";
  }
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    statusText.textContent =
      `ログイン中：${user.displayName || user.email}`;

    loginButton.style.display = "none";
    logoutButton.style.display = "inline-block";

    noticeText.textContent =
      "現在、メンバーの利用承認を準備しています。チーム情報はまだ利用できません。";

  } else {
    statusText.textContent = "ログインしていません。";

    loginButton.style.display = "inline-block";
    loginButton.disabled = false;
    logoutButton.style.display = "none";

    noticeText.textContent =
      "箕谷SCの関係者専用システムです。";
  }
});
