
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

const fields = [
  { name: "teamName", label: "チーム名", required: true },
  { name: "area", label: "地区・活動地域" },
  { name: "category", label: "カテゴリー（U-12・U-11など）" },
  { name: "representativeName", label: "代表者名" },
  { name: "coachName", label: "コーチ名" },
  { name: "contactName", label: "連絡担当者名" },
  { name: "phone", label: "電話番号", type: "tel" },
  { name: "email", label: "メールアドレス", type: "email" },
  { name: "lineName", label: "LINE表示名" },
  { name: "lineId", label: "LINE ID" },
  { name: "lineUrl", label: "LINE連絡先URL", type: "url" },
  { name: "instagramAccount", label: "Instagramアカウント" },
  { name: "instagramUrl", label: "Instagram URL", type: "url" },
  { name: "website", label: "ホームページURL", type: "url" },
  { name: "notes", label: "備考", textarea: true },
  { name: "handoverNotes", label: "引き継ぎメモ", textarea: true }
];

function el(tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(text, color = "#14532d") {
  const node = el("button", text);
  node.type = "button";
  node.style.cssText = `
    background:${color};
    color:white;
    border:0;
    padding:12px 18px;
    border-radius:6px;
    font-size:15px;
    margin:5px 5px 5px 0;
  `;
  return node;
}

function createField(field) {
  const wrapper = document.createElement("div");
  wrapper.style.marginBottom = "14px";

  const label = el(
    "label",
    field.label + (field.required ? "（必須）" : "")
  );
  label.style.cssText = `
    display:block;
    font-weight:bold;
    font-size:14px;
    margin-bottom:6px;
  `;

  const input = document.createElement(
    field.textarea ? "textarea" : "input"
  );

  if (!field.textarea) {
    input.type = field.type || "text";
  }

  input.name = field.name;
  input.required = !!field.required;

  input.style.cssText = `
    width:100%;
    padding:12px;
    border:1px solid #ccc;
    border-radius:6px;
    font-size:16px;
    box-sizing:border-box;
    ${field.textarea ? "min-height:90px; resize:vertical;" : ""}
  `;

  wrapper.append(label, input);
  return wrapper;
}

function showLogin() {
  appArea.innerHTML = "";
  appArea.appendChild(el("h2", "交流チーム管理"));

  appArea.appendChild(
    el("p", "箕谷SCの関係者専用システムです。")
  );

  const loginButton = button("Googleでログイン");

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

  const heading = el("h2", "交流チーム一覧");
  heading.style.color = "#14532d";
  appArea.appendChild(heading);

  appArea.appendChild(
    el("p", `ログイン中：${currentUser.displayName || currentUser.email}`)
  );

  appArea.appendChild(
    el("p", isAdmin ? "管理者" : "承認済みメンバー")
  );

  const logoutButton = button("ログアウト", "#666");
  logoutButton.addEventListener("click", () => signOut(auth));
  appArea.appendChild(logoutButton);

  appArea.appendChild(document.createElement("hr"));

  const formTitle = el("h3", "交流チーム登録");
  appArea.appendChild(formTitle);

  const form = document.createElement("form");
  form.noValidate = false;

  fields.forEach(field => {
    form.appendChild(createField(field));
  });

  const saveButton = button("チームを登録");
  saveButton.type = "submit";

  const cancelButton = button("編集をキャンセル", "#666");
  cancelButton.style.display = "none";

  cancelButton.addEventListener("click", () => {
    editingId = null;
    showTeamPage();
  });

  form.append(saveButton, cancelButton);
  appArea.appendChild(form);

  const message = el("p", "");
  message.style.color = "#14532d";
  appArea.appendChild(message);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const data = {};

    fields.forEach(field => {
      data[field.name] = form.elements[field.name].value.trim();
    });

    if (!data.teamName) {
      alert("チーム名を入力してください。");
      return;
    }

    data.updatedAt = serverTimestamp();
    data.updatedBy = currentUser.email || "";

    saveButton.disabled = true;

    try {
      if (editingId) {
        await updateDoc(
          doc(db, "exchange_teams", editingId),
          data
        );
        message.textContent = "チーム情報を更新しました。";
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || "";

        await addDoc(
          collection(db, "exchange_teams"),
          data
        );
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
  appArea.appendChild(el("h3", "登録済みチーム"));

  const listArea = document.createElement("div");
  appArea.appendChild(listArea);

  try {
    const teamsQuery = query(
      collection(db, "exchange_teams"),
      orderBy("teamName")
    );

    const snapshot = await getDocs(teamsQuery);

    if (snapshot.empty) {
      listArea.appendChild(
        el("p", "まだチームは登録されていません。")
      );
    }

    snapshot.forEach(teamDoc => {
      const team = teamDoc.data();

      const card = document.createElement("div");
      card.style.cssText = `
        border:1px solid #ddd;
        border-radius:8px;
        padding:14px;
        margin:12px 0;
        background:#fafafa;
      `;

      const name = el("h3", team.teamName || "名称未設定");
      name.style.cssText = "color:#14532d;margin-top:0;";
      card.appendChild(name);

      const displayFields = [
        ["地区・活動地域", "area"],
        ["カテゴリー", "category"],
        ["代表者", "representativeName"],
        ["コーチ", "coachName"],
        ["連絡担当者", "contactName"],
        ["電話番号", "phone"],
        ["メールアドレス", "email"],
        ["LINE表示名", "lineName"],
        ["LINE ID", "lineId"],
        ["LINE URL", "lineUrl"],
        ["Instagram", "instagramAccount"],
        ["Instagram URL", "instagramUrl"],
        ["ホームページ", "website"],
        ["備考", "notes"],
        ["引き継ぎメモ", "handoverNotes"]
      ];

      displayFields.forEach(([label, key]) => {
        if (team[key]) {
          const line = el("p", `${label}：${team[key]}`);
          line.style.cssText = `
            font-size:14px;
            line-height:1.6;
            margin:6px 0;
            overflow-wrap:anywhere;
          `;
          card.appendChild(line);
        }
      });

      const editButton = button("編集", "#2563eb");

      editButton.addEventListener("click", () => {
        editingId = teamDoc.id;

        fields.forEach(field => {
          form.elements[field.name].value =
            team[field.name] || "";
        });

        formTitle.textContent = "チーム情報を編集";
        saveButton.textContent = "変更を保存";
        cancelButton.style.display = "inline-block";

        form.scrollIntoView({ behavior: "smooth" });
      });

      card.appendChild(editButton);

      if (isAdmin) {
        const deleteButton = button("削除", "#b91c1c");

        deleteButton.addEventListener("click", async () => {
          if (!confirm(`「${team.teamName}」を削除しますか？`)) {
            return;
          }

          try {
            await deleteDoc(
              doc(db, "exchange_teams", teamDoc.id)
            );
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
      el("p", "チーム一覧を読み込めませんでした：" + error.code)
    );
  }
}

onAuthStateChanged(auth, async user => {
  currentUser = user;
  isAdmin = false;

  if (!user) {
    showLogin();
    return;
  }

  appArea.textContent = "利用承認を確認しています。";

  try {
    const memberRef = doc(db, "exchange_members", user.uid);
    const memberSnap = await getDoc(memberRef);

    if (
      !memberSnap.exists() ||
      memberSnap.data().status !== "approved"
    ) {
      appArea.innerHTML = "";
      appArea.appendChild(el("h2", "利用承認待ち"));
      appArea.appendChild(
        el("p", "管理者による利用承認が必要です。")
      );

      const logoutButton = button("ログアウト", "#666");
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
      el("p", "利用者情報を確認できませんでした：" + error.code)
    );
  }
});
