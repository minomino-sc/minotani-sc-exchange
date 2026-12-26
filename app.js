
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
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const main = document.querySelector("main");
main.innerHTML = "";

const appArea = document.createElement("section");
appArea.style.cssText = `
  background:white;
  margin-top:20px;
  padding:20px 16px;
  border-radius:10px;
  box-shadow:0 2px 8px rgba(0,0,0,0.06);
`;
main.appendChild(appArea);

let currentUser = null;
let isAdmin = false;
let editingId = null;
let editingLogId = null;

const fields = [
  { name:"teamName", label:"チーム名", required:true },
  { name:"area", label:"地区・活動地域" },
  { name:"category", label:"カテゴリー（U-12・U-11など）" },
  { name:"representativeName", label:"代表者名" },
  { name:"coachName", label:"コーチ名" },
  { name:"contactName", label:"連絡担当者名" },
  { name:"phone", label:"電話番号", type:"tel" },
  { name:"email", label:"メールアドレス", type:"email" },
  { name:"lineName", label:"LINE表示名" },
  { name:"lineId", label:"LINE ID" },
  { name:"lineUrl", label:"LINE連絡先URL", type:"url" },
  { name:"instagramAccount", label:"Instagramアカウント" },
  { name:"instagramUrl", label:"Instagram URL", type:"url" },
  { name:"website", label:"ホームページURL", type:"url" },
  { name:"notes", label:"備考", textarea:true },
  { name:"handoverNotes", label:"引き継ぎメモ", textarea:true }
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
    cursor:pointer;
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
    ${field.textarea ? "min-height:90px;" : ""}
  `;

  wrapper.append(label, input);
  return wrapper;
}

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 10);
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
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || "";

        await addDoc(collection(db, "exchange_teams"), data);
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
    const snapshot = await getDocs(
      collection(db, "exchange_teams")
    );

    const teams = snapshot.docs.sort((a, b) =>
      (a.data().teamName || "").localeCompare(
        b.data().teamName || "",
        "ja"
      )
    );

    if (teams.length === 0) {
      listArea.appendChild(el("p", "まだチームは登録されていません。"));
    }

    teams.forEach(teamDoc => {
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
      name.style.color = "#14532d";
      card.appendChild(name);

      if (team.area) {
        card.appendChild(el("p", "地区・活動地域：" + team.area));
      }

      if (team.category) {
        card.appendChild(el("p", "カテゴリー：" + team.category));
      }

      const detailButton = button("詳細・連絡履歴を見る");
      detailButton.addEventListener("click", () => {
        showTeamDetail(teamDoc.id);
      });
      card.appendChild(detailButton);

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

        form.scrollIntoView({ behavior:"smooth" });
      });
      card.appendChild(editButton);

      if (isAdmin) {
        const deleteButton = button("削除", "#b91c1c");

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
      el("p", "チーム一覧を読み込めませんでした：" + error.code)
    );
  }
}

async function showTeamDetail(teamId) {
  appArea.innerHTML = "チーム情報を読み込んでいます。";

  try {
    const teamRef = doc(db, "exchange_teams", teamId);
    const teamSnap = await getDoc(teamRef);

    if (!teamSnap.exists()) {
      appArea.innerHTML = "";
      appArea.appendChild(el("p", "チーム情報が見つかりません。"));
      return;
    }

    const team = teamSnap.data();
    appArea.innerHTML = "";

    const backButton = button("← チーム一覧に戻る", "#666");
    backButton.addEventListener("click", showTeamPage);
    appArea.appendChild(backButton);

    const heading = el("h2", team.teamName);
    heading.style.color = "#14532d";
    appArea.appendChild(heading);

    const detailFields = [
      ["地区・活動地域", "area"],
      ["カテゴリー", "category"],
      ["代表者名", "representativeName"],
      ["コーチ名", "coachName"],
      ["連絡担当者名", "contactName"],
      ["電話番号", "phone"],
      ["メールアドレス", "email"],
      ["LINE表示名", "lineName"],
      ["LINE ID", "lineId"],
      ["LINE連絡先URL", "lineUrl"],
      ["Instagramアカウント", "instagramAccount"],
      ["Instagram URL", "instagramUrl"],
      ["ホームページ", "website"],
      ["備考", "notes"],
      ["引き継ぎメモ", "handoverNotes"]
    ];

    detailFields.forEach(([label, key]) => {
      if (team[key]) {
        const line = el("p", `${label}：${team[key]}`);
        line.style.cssText = `
          font-size:14px;
          line-height:1.7;
          overflow-wrap:anywhere;
        `;
        appArea.appendChild(line);
      }
    });

    appArea.appendChild(document.createElement("hr"));
    appArea.appendChild(el("h3", "連絡履歴を登録"));

    const logForm = document.createElement("form");

    const logFields = [
      { name:"contactDate", label:"連絡日", type:"date", required:true },
      { name:"contactPerson", label:"連絡した相手" },
      { name:"method", label:"連絡方法" },
      { name:"content", label:"連絡内容", textarea:true, required:true },
      { name:"result", label:"結果・相手からの回答", textarea:true },
      { name:"nextAction", label:"次回対応・確認事項", textarea:true }
    ];

    const logInputs = {};

    logFields.forEach(field => {
      const wrapper = document.createElement("div");
      wrapper.style.marginBottom = "14px";

      const label = el("label", field.label + (field.required ? "（必須）" : ""));
      label.style.cssText = `
        display:block;
        font-weight:bold;
        font-size:14px;
        margin-bottom:6px;
      `;

      let input;

      if (field.name === "method") {
        input = document.createElement("select");

        [
          "LINE",
          "電話",
          "メール",
          "Instagram",
          "対面",
          "その他"
        ].forEach(value => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = value;
          input.appendChild(option);
        });

      } else {
        input = document.createElement(
          field.textarea ? "textarea" : "input"
        );
        input.type = field.type || "text";
      }

      input.name = field.name;
      input.required = !!field.required;

      input.style.cssText = `
        width:100%;
        box-sizing:border-box;
        padding:12px;
        border:1px solid #ccc;
        border-radius:6px;
        font-size:16px;
        ${field.textarea ? "min-height:85px;" : ""}
      `;

      if (field.name === "contactDate") {
        input.value = localDate();
      }

      logInputs[field.name] = input;
      wrapper.append(label, input);
      logForm.appendChild(wrapper);
    });

    const logSaveButton = button("連絡履歴を保存");
    logSaveButton.type = "submit";

    const logCancelButton = button("編集をキャンセル", "#666");
    logCancelButton.style.display = "none";
    logCancelButton.addEventListener("click", () => {
      editingLogId = null;
      showTeamDetail(teamId);
    });

    logForm.append(logSaveButton, logCancelButton);
    appArea.appendChild(logForm);

    logForm.addEventListener("submit", async event => {
      event.preventDefault();

      const data = {};

      logFields.forEach(field => {
        data[field.name] = logInputs[field.name].value.trim();
      });

      if (!data.contactDate || !data.content) {
        alert("連絡日と連絡内容を入力してください。");
        return;
      }

      data.teamId = teamId;
      data.teamName = team.teamName;
      data.updatedAt = serverTimestamp();
      data.updatedBy = currentUser.email || "";

      logSaveButton.disabled = true;

      try {
        if (editingLogId) {
          await updateDoc(
            doc(db, "exchange_logs", editingLogId),
            data
          );
        } else {
          data.createdAt = serverTimestamp();
          data.createdBy = currentUser.email || "";

          await addDoc(collection(db, "exchange_logs"), data);
        }

        editingLogId = null;
        await showTeamDetail(teamId);

      } catch (error) {
        console.error(error);
        alert("履歴を保存できませんでした：" + error.code);
        logSaveButton.disabled = false;
      }
    });

    appArea.appendChild(document.createElement("hr"));
    appArea.appendChild(el("h3", "過去の連絡履歴"));

    const historyArea = document.createElement("div");
    appArea.appendChild(historyArea);

    const historySnapshot = await getDocs(
      query(
        collection(db, "exchange_logs"),
        where("teamId", "==", teamId)
      )
    );

    const logs = historySnapshot.docs.sort((a, b) =>
      (b.data().contactDate || "").localeCompare(
        a.data().contactDate || ""
      )
    );

    if (logs.length === 0) {
      historyArea.appendChild(
        el("p", "まだ連絡履歴はありません。")
      );
    }

    logs.forEach(logDoc => {
      const log = logDoc.data();

      const card = document.createElement("div");
      card.style.cssText = `
        border:1px solid #ddd;
        border-radius:8px;
        padding:14px;
        margin:12px 0;
        background:#fafafa;
      `;

      const dateHeading = el("h4", log.contactDate || "日付未登録");
      dateHeading.style.color = "#14532d";
      card.appendChild(dateHeading);

      const historyFields = [
        ["連絡した相手", "contactPerson"],
        ["連絡方法", "method"],
        ["連絡内容", "content"],
        ["結果・回答", "result"],
        ["次回対応", "nextAction"],
        ["記録者", "createdBy"]
      ];

      historyFields.forEach(([label, key]) => {
        if (log[key]) {
          const line = el("p", `${label}：${log[key]}`);
          line.style.cssText = `
            font-size:14px;
            line-height:1.7;
            overflow-wrap:anywhere;
            white-space:pre-wrap;
          `;
          card.appendChild(line);
        }
      });

      const editButton = button("履歴を編集", "#2563eb");
      editButton.addEventListener("click", () => {
        editingLogId = logDoc.id;

        logFields.forEach(field => {
          logInputs[field.name].value = log[field.name] || "";
        });

        logSaveButton.textContent = "変更を保存";
        logCancelButton.style.display = "inline-block";

        logForm.scrollIntoView({ behavior:"smooth" });
      });
      card.appendChild(editButton);

      if (isAdmin) {
        const deleteButton = button("履歴を削除", "#b91c1c");

        deleteButton.addEventListener("click", async () => {
          if (!confirm("この連絡履歴を削除しますか？")) {
            return;
          }

          try {
            await deleteDoc(doc(db, "exchange_logs", logDoc.id));
            await showTeamDetail(teamId);
          } catch (error) {
            alert("削除できませんでした：" + error.code);
          }
        });

        card.appendChild(deleteButton);
      }

      historyArea.appendChild(card);
    });

  } catch (error) {
    console.error(error);
    appArea.innerHTML = "";
    appArea.appendChild(
      el("p", "チーム詳細を読み込めませんでした：" + error.code)
    );

    const backButton = button("一覧に戻る", "#666");
    backButton.addEventListener("click", showTeamPage);
    appArea.appendChild(backButton);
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
    const memberSnap = await getDoc(
      doc(db, "exchange_members", user.uid)
    );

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
