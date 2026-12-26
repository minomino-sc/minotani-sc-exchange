
import {
  auth,
  googleProvider,
  db,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "./firebase.js";

import {
  doc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const main = document.querySelector("main");

main.innerHTML = "";

const appArea = document.createElement("section");
appArea.style.cssText = `
  background: white;
  margin-top: 20px;
  padding: 20px 16px;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
`;

main.appendChild(appArea);

let currentUser = null;
let isAdmin = false;
let editingId = null;

function element(tag, text = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function makeButton(text, color = "#14532d") {
  const button = element("button", text);
  button.type = "button";
  button.style.cssText = `
    background: ${color};
    color: white;
    border: none;
    padding: 12px 18px;
    border-radius: 6px;
    font-size: 15px;
    margin: 5px 5px 5px 0;
    cursor: pointer;
  `;
  return button;
}

function makeInput(labelText, name, type = "text") {
  const wrapper = document.createElement("div");
  wrapper.style.marginBottom = "14px";

  const label = element("label", labelText);
  label.style.cssText = `
    display: block;
    font-weight: bold;
    margin-bottom: 6px;
    font-size: 14px;
  `;

  const input = document.createElement("input");
  input.name = name;
  input.type = type;
  input.style.cssText = `
    width: 100%;
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 6px;
    font-size: 16px;
  `;

  wrapper.append(label, input);
  return { wrapper, input };
}

function showLogin() {
  appArea.innerHTML = "";

  appArea.appendChild(element("h2", "交流チーム管理"));

  const message = element("p", "箕谷SCの関係者専用システムです。");
  appArea.appendChild(message);

  const loginButton = makeButton("Googleでログイン");
  loginButton.addEventListener("click", async () => {
    loginButton.disabled = true;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      alert("ログインできませんでした：" + error.code);
      loginButton.disabled = false;
    }
  });

  appArea.appendChild(loginButton);
}

async function showTeamPage() {
  appArea.innerHTML = "";

  const heading = element("h2", "交流チーム一覧");
  heading.style.color = "#14532d";
  appArea.appendChild(heading);

  const account = element(
    "p",
    `ログイン中：${currentUser.displayName || currentUser.email}`
  );
  account.style.fontSize = "13px";
  account.style.color = "#666";
  appArea.appendChild(account);

  const status = element(
    "p",
    isAdmin ? "管理者" : "承認済みメンバー"
  );
  status.style.fontWeight = "bold";
  appArea.appendChild(status);

  const logoutButton = makeButton("ログアウト", "#666");
  logoutButton.addEventListener("click", async () => {
    await signOut(auth);
  });
  appArea.appendChild(logoutButton);

  appArea.appendChild(document.createElement("hr"));

  const formTitle = element("h3", "新しいチームを登録");
  appArea.appendChild(formTitle);

  const fields = [
    makeInput("チーム名（必須）", "teamName"),
    makeInput("活動地域", "area"),
    makeInput("担当者名", "contactName"),
    makeInput("電話番号", "phone", "tel"),
    makeInput("メールアドレス", "email", "email"),
    makeInput("備考", "notes")
  ];

  const form = document.createElement("form");
  form.noValidate = false;

  fields.forEach((field) => {
    form.appendChild(field.wrapper);
  });

  fields[0].input.required = true;

  const saveButton = makeButton("チームを登録");
  saveButton.type = "submit";

  const cancelButton = makeButton("編集をキャンセル", "#666");
  cancelButton.style.display = "none";
  cancelButton.addEventListener("click", () => {
    editingId = null;
    showTeamPage();
  });

  form.append(saveButton, cancelButton);
  appArea.appendChild(form);

  const message = element("p", "");
  message.style.color = "#14532d";
  appArea.appendChild(message);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const teamName = fields[0].input.value.trim();

    if (!teamName) {
      alert("チーム名を入力してください。");
      return;
    }

    const data = {
      teamName,
      area: fields[1].input.value.trim(),
      contactName: fields[2].input.value.trim(),
      phone: fields[3].input.value.trim(),
      email: fields[4].input.value.trim(),
      notes: fields[5].input.value.trim(),
      updatedAt: serverTimestamp(),
      updatedBy: currentUser.email || ""
    };

    saveButton.disabled = true;

    try {
      if (editingId) {
        await updateDoc(doc(db, "exchange_teams", editingId), data);
        message.textContent = "チーム情報を更新しました。";
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || "";
        await addDoc(collection(db, "exchange_teams"), data);
        message.textContent = "チームを登録しました。";
      }

      editingId = null;
      await showTeamPage();

    } catch (error) {
      console.error(error);
      alert("保存できませんでした：" + error.code);
      saveButton.disabled = false;
    }
  });

  appArea.appendChild(document.createElement("hr"));

  const listHeading = element("h3", "登録済みチーム");
  appArea.appendChild(listHeading);

  const listArea = element("div");
  appArea.appendChild(listArea);

  try {
    const teamsQuery = query(
      collection(db, "exchange_teams"),
      orderBy("teamName")
    );

    const snapshot = await getDocs(teamsQuery);

    if (snapshot.empty) {
      listArea.appendChild(
        element("p", "まだチームは登録されていません。")
      );
    }

    snapshot.forEach((teamDoc) => {
      const team = teamDoc.data();

      const card = document.createElement("div");
      card.style.cssText = `
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 14px;
        margin: 12px 0;
        background: #fafafa;
      `;

      const name = element("h3", team.teamName || "名称未設定");
      name.style.cssText = "margin: 0 0 10px; color: #14532d;";
      card.appendChild(name);

      const details = [
        ["活動地域", team.area],
        ["担当者", team.contactName],
        ["電話番号", team.phone],
        ["メールアドレス", team.email],
        ["備考", team.notes]
      ];

      details.forEach(([label, value]) => {
        if (value) {
          const line = element("p", `${label}：${value}`);
          line.style.cssText = "font-size: 14px; margin: 6px 0;";
          card.appendChild(line);
        }
      });

      const editButton = makeButton("編集", "#2563eb");
      editButton.addEventListener("click", () => {
        editingId = teamDoc.id;

        fields[0].input.value = team.teamName || "";
        fields[1].input.value = team.area || "";
        fields[2].input.value = team.contactName || "";
        fields[3].input.value = team.phone || "";
        fields[4].input.value = team.email || "";
        fields[5].input.value = team.notes || "";

        formTitle.textContent = "チーム情報を編集";
        saveButton.textContent = "変更を保存";
        cancelButton.style.display = "inline-block";

        form.scrollIntoView({ behavior: "smooth" });
      });

      card.appendChild(editButton);

      if (isAdmin) {
        const deleteButton = makeButton("削除", "#b91c1c");
        deleteButton.addEventListener("click", async () => {
          if (!confirm(`「${team.teamName}」を削除しますか？`)) {
            return;
          }

          try {
            await deleteDoc(doc(db, "exchange_teams", teamDoc.id));
            await showTeamPage();
          } catch (error) {
            alert("削除できませんでした：" + error.code);
          }
        });

        card.appendChild(deleteButton);
      }

      listArea.appendChild(card);
    });

  } catch (error) {
    console.error(error);
    listArea.appendChild(
      element("p", "チーム一覧を読み込めませんでした：" + error.code)
    );
  }
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  isAdmin = false;

  if (!user) {
    showLogin();
    return;
  }

  appArea.innerHTML = "利用承認を確認しています。";

  try {
    const memberRef = doc(db, "exchange_members", user.uid);
    const memberSnap = await getDoc(memberRef);

    if (!memberSnap.exists() ||
        memberSnap.data().status !== "approved") {
      appArea.innerHTML = "";
      appArea.appendChild(element("h2", "利用承認待ち"));
      appArea.appendChild(
        element("p", "管理者による利用承認が必要です。")
      );

      const logoutButton = makeButton("ログアウト", "#666");
      logoutButton.addEventListener("click", () => signOut(auth));
      appArea.appendChild(logoutButton);
      return;
    }

    isAdmin = memberSnap.data().role === "admin";
    await showTeamPage();

  } catch (error) {
    console.error(error);
    appArea.innerHTML = "";
    appArea.appendChild(
      element("p", "利用者情報を確認できませんでした：" + error.code)
    );
  }
});
