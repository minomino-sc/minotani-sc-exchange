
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
  setDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// ========================================
// 基本設定
// ========================================

const main = document.querySelector("main");
main.innerHTML = "";

const appArea = document.createElement("section");
appArea.className = "app-area";
main.appendChild(appArea);

let currentUser = null;
let isAdmin = false;

const GREEN = "#14532d";
const BLUE = "#2563eb";
const GRAY = "#666";
const RED = "#b91c1c";

const fields = [
  { name:"teamName", label:"チーム名", required:true, group:"基本情報" },
  { name:"area", label:"地区・活動地域", group:"基本情報" },
  { name:"category", label:"カテゴリー（U-12・U-11など）", group:"基本情報" },

  { name:"representativeName", label:"代表者名", group:"担当者" },
  { name:"coachName", label:"コーチ名", group:"担当者" },
  { name:"contactName", label:"連絡担当者名", group:"担当者" },

  { name:"phone", label:"電話番号", type:"tel", group:"連絡先" },
  { name:"email", label:"メールアドレス", type:"email", group:"連絡先" },
  { name:"lineName", label:"LINE表示名", group:"連絡先" },
  { name:"lineId", label:"LINE ID", group:"連絡先" },
  { name:"lineUrl", label:"LINE連絡先URL", type:"url", group:"連絡先" },

  { name:"instagramAccount", label:"Instagramアカウント", group:"SNS・ホームページ" },
  { name:"instagramUrl", label:"Instagram URL", type:"url", group:"SNS・ホームページ" },
  { name:"website", label:"ホームページURL", type:"url", group:"SNS・ホームページ" },

  { name:"notes", label:"備考", textarea:true, group:"備考・引き継ぎ" },
  { name:"handoverNotes", label:"引き継ぎメモ", textarea:true, group:"備考・引き継ぎ" }
];

const logFields = [
  { name:"contactDate", label:"連絡日", type:"date", required:true },
  { name:"contactPerson", label:"連絡した相手" },
  { name:"method", label:"連絡方法" },
  { name:"content", label:"連絡内容", textarea:true, required:true },
  { name:"result", label:"結果・相手からの回答", textarea:true },
  { name:"nextAction", label:"次回対応・確認事項", textarea:true }
];

// ========================================
// 共通デザイン
// ========================================

const style = document.createElement("style");

style.textContent = `
  .app-area {
    background: transparent;
    margin: 20px auto;
    padding: 0 12px;
    max-width: 760px;
  }

  .page-panel {
    background: white;
    padding: 20px 16px;
    border: 1px solid #e2e8e4;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,.04);
  }

  .page-title {
    color: ${GREEN};
    font-size: 22px;
    margin: 4px 0 8px;
  }

  .page-description {
    color: #666;
    font-size: 13px;
    line-height: 1.7;
    margin-bottom: 20px;
  }

  .menu-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 20px;
  }

  .menu-card {
    background: white;
    border: 1px solid #dce5df;
    border-radius: 8px;
    padding: 18px 12px;
    text-align: left;
    min-height: 105px;
    cursor: pointer;
  }

  .menu-card strong {
    display: block;
    color: ${GREEN};
    font-size: 16px;
    margin-bottom: 8px;
  }

  .menu-card span {
    color: #666;
    font-size: 12px;
    line-height: 1.5;
  }

  .menu-card:active {
    background: #f0f7f2;
  }

  .action-button {
    border: 0;
    border-radius: 5px;
    padding: 11px 15px;
    font-size: 14px;
    color: white;
    cursor: pointer;
    margin: 4px 5px 4px 0;
  }

  .action-button:disabled {
    opacity: .55;
  }

  .green { background: ${GREEN}; }
  .blue { background: ${BLUE}; }
  .gray { background: ${GRAY}; }
  .red { background: ${RED}; }

  .top-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 18px;
    flex-wrap: wrap;
  }

  .team-card, .history-card, .member-card {
    border: 1px solid #e0e5e1;
    border-radius: 7px;
    padding: 14px;
    margin: 12px 0;
    background: #fff;
  }

  .team-card h3 {
    color: ${GREEN};
    font-size: 18px;
    margin: 0 0 8px;
  }

  .team-card p, .history-card p, .member-card p {
    font-size: 13px;
    line-height: 1.7;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    margin: 5px 0;
  }

  .section-box {
    border-top: 1px solid #e5e7eb;
    padding: 14px 0;
  }

  .section-box h3 {
    color: ${GREEN};
    font-size: 16px;
    margin: 0 0 12px;
  }

  .field-wrapper {
    margin-bottom: 15px;
  }

  .field-wrapper label {
    display: block;
    font-weight: 600;
    font-size: 13px;
    margin-bottom: 6px;
  }

  .field-wrapper input,
  .field-wrapper textarea,
  .field-wrapper select,
  .search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 12px;
    border: 1px solid #cbd5ce;
    border-radius: 5px;
    font-size: 16px;
    background: white;
  }

  .field-wrapper textarea {
    min-height: 90px;
    resize: vertical;
  }

  .detail-line {
    font-size: 14px;
    line-height: 1.8;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    margin: 7px 0;
  }

  .detail-label {
    color: #666;
    font-size: 12px;
    display: block;
  }

  .detail-value {
    color: #222;
  }

  .search-input {
    margin: 8px 0 14px;
  }

  .back-button {
    margin-bottom: 15px;
  }

  .status-label {
    display: inline-block;
    background: #e8f3eb;
    color: ${GREEN};
    padding: 4px 8px;
    border-radius: 3px;
    font-size: 12px;
  }

  @media(max-width: 420px) {
    .menu-grid {
      gap: 8px;
    }
    .menu-card {
      padding: 14px 10px;
    }
  }
`;

document.head.appendChild(style);

// ========================================
// 共通部品
// ========================================

function el(tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(text, color = "green", action = null) {
  const node = el("button", text);
  node.type = "button";
  node.className = "action-button " + color;

  if (action) {
    node.addEventListener("click", action);
  }

  return node;
}

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 10);
}

function showMessage(message) {
  appArea.innerHTML = "";
  const panel = document.createElement("div");
  panel.className = "page-panel";
  panel.appendChild(el("p", message));
  appArea.appendChild(panel);
}

function makePanel(title, description = "") {
  appArea.innerHTML = "";

  const panel = document.createElement("div");
  panel.className = "page-panel";

  if (title) {
    const heading = el("h2", title);
    heading.className = "page-title";
    panel.appendChild(heading);
  }

  if (description) {
    const desc = el("p", description);
    desc.className = "page-description";
    panel.appendChild(desc);
  }

  appArea.appendChild(panel);
  return panel;
}

function addTopActions(panel, showMenu = true) {
  const area = document.createElement("div");
  area.className = "top-actions";

  if (showMenu) {
    area.appendChild(
      button("← メインメニュー", "gray", showMenuPage)
    );
  } else {
    area.appendChild(el("span", "箕谷SC 交流チーム管理"));
  }

  const logout = button("ログアウト", "gray", () => signOut(auth));
  area.appendChild(logout);

  panel.prepend(area);
}

function addField(parent, field, value = "") {
  const wrapper = document.createElement("div");
  wrapper.className = "field-wrapper";

  const label = el(
    "label",
    field.label + (field.required ? "（必須）" : "")
  );

  const input = document.createElement(
    field.textarea ? "textarea" : "input"
  );

  if (!field.textarea) {
    input.type = field.type || "text";
  }

  input.name = field.name;
  input.required = !!field.required;
  input.value = value || "";

  wrapper.append(label, input);
  parent.appendChild(wrapper);

  return input;
}

function addDetailLine(parent, label, value) {
  if (!value) return;

  const line = document.createElement("div");
  line.className = "detail-line";

  const labelNode = el("span", label);
  labelNode.className = "detail-label";

  const valueNode = el("span", value);
  valueNode.className = "detail-value";

  line.append(labelNode, valueNode);
  parent.appendChild(line);
}

function addSection(parent, title) {
  const section = document.createElement("section");
  section.className = "section-box";
  section.appendChild(el("h3", title));
  parent.appendChild(section);
  return section;
}

// ========================================
// ログイン・承認
// ========================================

function showLogin() {
  const panel = makePanel(
    "交流チーム管理",
    "箕谷SCの関係者専用システムです。"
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

  panel.appendChild(loginButton);
}

function showApprovalWait() {
  const panel = makePanel(
    "利用承認待ち",
    "管理者による利用承認が必要です。"
  );

  panel.appendChild(el("p", "あなたのユーザーID（UID）："));

  const uid = document.createElement("p");
  uid.style.cssText = "font-size:12px;overflow-wrap:anywhere;";
  uid.textContent = currentUser.uid;
  panel.appendChild(uid);

  panel.appendChild(
    button("ログアウト", "gray", () => signOut(auth))
  );
}

// ========================================
// メインメニュー
// ========================================

function showMenuPage() {
  const panel = makePanel(
    "メインメニュー",
    "利用する機能を選択してください。"
  );

  addTopActions(panel, false);

  panel.appendChild(
    el(
      "p",
      `ログイン中：${currentUser.displayName || currentUser.email || ""}`
    )
  );

  const role = el(
    "span",
    isAdmin ? "管理者" : "承認済みメンバー"
  );
  role.className = "status-label";
  panel.appendChild(role);

  const grid = document.createElement("div");
  grid.className = "menu-grid";

  const items = [
    {
      title:"チーム一覧",
      description:"登録されている交流チームを検索・確認",
      action:showTeamPage
    },
    {
      title:"チーム新規登録",
      description:"新しい交流チームの情報を登録",
      action:() => showTeamForm()
    },
    {
      title:"連絡・交流履歴",
      description:"これまでの連絡や交流の記録を確認",
      action:showAllHistory
    }
  ];

  if (isAdmin) {
    items.push({
      title:"メンバー管理",
      description:"利用メンバーの承認・権限を管理",
      action:showMembers
    });
  }

  items.forEach(item => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "menu-card";

    const title = el("strong", item.title);
    const desc = el("span", item.description);

    card.append(title, desc);
    card.addEventListener("click", item.action);
    grid.appendChild(card);
  });

  panel.appendChild(grid);
}

// ========================================
// チーム一覧
// ========================================

async function showTeamPage() {
  const panel = makePanel(
    "チーム一覧",
    "登録されている交流チームを確認できます。"
  );

  addTopActions(panel);

  panel.appendChild(
    button("＋ 新しいチームを登録", "green", () => showTeamForm())
  );

  const search = document.createElement("input");
  search.className = "search-input";
  search.placeholder = "チーム名・地区・カテゴリーで検索";
  panel.appendChild(search);

  const listArea = document.createElement("div");
  panel.appendChild(listArea);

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

    function renderList() {
      listArea.innerHTML = "";

      const keyword = search.value.trim().toLowerCase();

      const filtered = teams.filter(item => {
        const data = item.data();

        const text = [
          data.teamName,
          data.area,
          data.category
        ].join(" ").toLowerCase();

        return text.includes(keyword);
      });

      if (filtered.length === 0) {
        listArea.appendChild(
          el("p", "該当するチームはありません。")
        );
        return;
      }

      filtered.forEach(teamDoc => {
        const team = teamDoc.data();

        const card = document.createElement("div");
        card.className = "team-card";

        card.appendChild(
          el("h3", team.teamName || "名称未設定")
        );

        if (team.area) {
          card.appendChild(el("p", "地区：" + team.area));
        }

        if (team.category) {
          card.appendChild(el("p", "カテゴリー：" + team.category));
        }

        card.appendChild(
          button("詳細を見る", "green", () => showTeamDetail(teamDoc.id))
        );

        card.appendChild(
          button("編集", "blue", () => showTeamForm(teamDoc.id))
        );

        if (isAdmin) {
          card.appendChild(
            button("削除", "red", async () => {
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
            })
          );
        }

        listArea.appendChild(card);
      });
    }

    search.addEventListener("input", renderList);
    renderList();

  } catch (error) {
    console.error(error);
    listArea.appendChild(
      el("p", "チーム一覧を読み込めませんでした：" + error.code)
    );
  }
}

// ========================================
// チーム登録・編集
// ========================================

async function showTeamForm(teamId = null) {
  const panel = makePanel(
    teamId ? "チーム情報の編集" : "チーム新規登録",
    "項目ごとに分けて入力できます。"
  );

  addTopActions(panel);

  panel.appendChild(
    button("チーム一覧に戻る", "gray", showTeamPage)
  );

  let existing = {};

  if (teamId) {
    try {
      const snap = await getDoc(
        doc(db, "exchange_teams", teamId)
      );

      if (!snap.exists()) {
        alert("チーム情報が見つかりません。");
        showTeamPage();
        return;
      }

      existing = snap.data();

    } catch (error) {
      alert("チーム情報を読み込めませんでした：" + error.code);
      return;
    }
  }

  const form = document.createElement("form");
  const inputs = {};

  const groups = [
    "基本情報",
    "担当者",
    "連絡先",
    "SNS・ホームページ",
    "備考・引き継ぎ"
  ];

  groups.forEach(groupName => {
    const section = addSection(form, groupName);

    fields
      .filter(field => field.group === groupName)
      .forEach(field => {
        inputs[field.name] = addField(
          section,
          field,
          existing[field.name]
        );
      });
  });

  const saveButton = button(
    teamId ? "変更を保存" : "チームを登録"
  );
  saveButton.type = "submit";

  form.appendChild(saveButton);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const data = {};

    fields.forEach(field => {
      data[field.name] = inputs[field.name].value.trim();
    });

    if (!data.teamName) {
      alert("チーム名を入力してください。");
      return;
    }

    data.updatedAt = serverTimestamp();
    data.updatedBy = currentUser.email || "";

    saveButton.disabled = true;

    try {
      if (teamId) {
        await updateDoc(
          doc(db, "exchange_teams", teamId),
          data
        );
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || "";

        await addDoc(
          collection(db, "exchange_teams"),
          data
        );
      }

      alert("チーム情報を保存しました。");
      await showTeamPage();

    } catch (error) {
      console.error(error);
      alert("保存できませんでした：" + error.code);
      saveButton.disabled = false;
    }
  });

  panel.appendChild(form);
}

// ========================================
// チーム詳細
// ========================================

async function showTeamDetail(teamId) {
  showMessage("チーム情報を読み込んでいます。");

  try {
    const teamSnap = await getDoc(
      doc(db, "exchange_teams", teamId)
    );

    if (!teamSnap.exists()) {
      alert("チーム情報が見つかりません。");
      showTeamPage();
      return;
    }

    const team = teamSnap.data();

    const panel = makePanel(
      team.teamName || "チーム詳細",
      "チームの基本情報と連絡履歴を確認できます。"
    );

    addTopActions(panel);

    panel.appendChild(
      button("チーム一覧に戻る", "gray", showTeamPage)
    );

    panel.appendChild(
      button("チーム情報を編集", "blue", () => showTeamForm(teamId))
    );

    const groups = [
      {
        title:"基本情報",
        keys:[
          ["地区・活動地域","area"],
          ["カテゴリー","category"]
        ]
      },
      {
        title:"担当者",
        keys:[
          ["代表者名","representativeName"],
          ["コーチ名","coachName"],
          ["連絡担当者名","contactName"]
        ]
      },
      {
        title:"連絡先",
        keys:[
          ["電話番号","phone"],
          ["メールアドレス","email"],
          ["LINE表示名","lineName"],
          ["LINE ID","lineId"],
          ["LINE連絡先URL","lineUrl"]
        ]
      },
      {
        title:"SNS・ホームページ",
        keys:[
          ["Instagramアカウント","instagramAccount"],
          ["Instagram URL","instagramUrl"],
          ["ホームページ","website"]
        ]
      },
      {
        title:"備考・引き継ぎ",
        keys:[
          ["備考","notes"],
          ["引き継ぎメモ","handoverNotes"]
        ]
      }
    ];

    groups.forEach(group => {
      const section = addSection(panel, group.title);

      group.keys.forEach(([label, key]) => {
        addDetailLine(section, label, team[key]);
      });
    });

    const historySection = addSection(panel, "連絡履歴");

    historySection.appendChild(
      button(
        "＋ 連絡履歴を追加",
        "green",
        () => showLogForm(teamId)
      )
    );

    const historyArea = document.createElement("div");
    historySection.appendChild(historyArea);

    const snapshot = await getDocs(
      query(
        collection(db, "exchange_logs"),
        where("teamId", "==", teamId)
      )
    );

    const logs = snapshot.docs.sort((a, b) =>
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
      card.className = "history-card";

      const date = el(
        "h4",
        log.contactDate || "日付未登録"
      );
      date.style.color = GREEN;
      card.appendChild(date);

      [
        ["連絡した相手","contactPerson"],
        ["連絡方法","method"],
        ["連絡内容","content"],
        ["結果・回答","result"],
        ["次回対応","nextAction"],
        ["記録者","createdBy"]
      ].forEach(([label,key]) => {
        addDetailLine(card, label, log[key]);
      });

      card.appendChild(
        button(
          "履歴を編集",
          "blue",
          () => showLogForm(teamId, logDoc.id)
        )
      );

      if (isAdmin) {
        card.appendChild(
          button("履歴を削除", "red", async () => {
            if (!confirm("この連絡履歴を削除しますか？")) {
              return;
            }

            try {
              await deleteDoc(
                doc(db, "exchange_logs", logDoc.id)
              );
              await showTeamDetail(teamId);
            } catch (error) {
              alert("削除できませんでした：" + error.code);
            }
          })
        );
      }

      historyArea.appendChild(card);
    });

  } catch (error) {
    console.error(error);
    const panel = makePanel(
      "読み込みエラー",
      "チーム詳細を読み込めませんでした：" + error.code
    );

    addTopActions(panel);
  }
}

// ========================================
// 連絡履歴の登録・編集
// ========================================

async function showLogForm(teamId, logId = null) {
  let team = {};
  let existing = {};

  try {
    const teamSnap = await getDoc(
      doc(db, "exchange_teams", teamId)
    );

    if (!teamSnap.exists()) {
      alert("チーム情報が見つかりません。");
      showTeamPage();
      return;
    }

    team = teamSnap.data();

    if (logId) {
      const logSnap = await getDoc(
        doc(db, "exchange_logs", logId)
      );

      if (!logSnap.exists()) {
        alert("連絡履歴が見つかりません。");
        showTeamDetail(teamId);
        return;
      }

      existing = logSnap.data();
    }

  } catch (error) {
    alert("情報を読み込めませんでした：" + error.code);
    return;
  }

  const panel = makePanel(
    logId ? "連絡履歴の編集" : "連絡履歴の登録",
    "対象チーム：" + team.teamName
  );

  addTopActions(panel);

  panel.appendChild(
    button("チーム詳細に戻る", "gray", () => showTeamDetail(teamId))
  );

  const form = document.createElement("form");
  const inputs = {};

  logFields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.className = "field-wrapper";

    const label = el(
      "label",
      field.label + (field.required ? "（必須）" : "")
    );

    let input;

    if (field.name === "method") {
      input = document.createElement("select");

      [
        "",
        "LINE",
        "電話",
        "メール",
        "Instagram",
        "対面",
        "その他"
      ].forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value || "選択してください";
        input.appendChild(option);
      });

    } else {
      input = document.createElement(
        field.textarea ? "textarea" : "input"
      );

      if (!field.textarea) {
        input.type = field.type || "text";
      }
    }

    input.name = field.name;
    input.required = !!field.required;
    input.value = existing[field.name] ||
      (field.name === "contactDate" ? localDate() : "");

    wrapper.append(label, input);
    form.appendChild(wrapper);
    inputs[field.name] = input;
  });

  const saveButton = button(
    logId ? "変更を保存" : "連絡履歴を保存"
  );
  saveButton.type = "submit";
  form.appendChild(saveButton);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const data = {};

    logFields.forEach(field => {
      data[field.name] = inputs[field.name].value.trim();
    });

    if (!data.contactDate || !data.content) {
      alert("連絡日と連絡内容を入力してください。");
      return;
    }

    data.teamId = teamId;
    data.teamName = team.teamName;
    data.updatedAt = serverTimestamp();
    data.updatedBy = currentUser.email || "";

    saveButton.disabled = true;

    try {
      if (logId) {
        await updateDoc(
          doc(db, "exchange_logs", logId),
          data
        );
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || "";

        await addDoc(
          collection(db, "exchange_logs"),
          data
        );
      }

      alert("連絡履歴を保存しました。");
      await showTeamDetail(teamId);

    } catch (error) {
      console.error(error);
      alert("保存できませんでした：" + error.code);
      saveButton.disabled = false;
    }
  });

  panel.appendChild(form);
}

// ========================================
// 全チームの連絡・交流履歴
// ========================================

async function showAllHistory() {
  const panel = makePanel(
    "連絡・交流履歴",
    "登録されている全チームの連絡履歴です。"
  );

  addTopActions(panel);

  const area = document.createElement("div");
  panel.appendChild(area);

  try {
    const snapshot = await getDocs(
      collection(db, "exchange_logs")
    );

    const logs = snapshot.docs.sort((a, b) =>
      (b.data().contactDate || "").localeCompare(
        a.data().contactDate || ""
      )
    );

    if (logs.length === 0) {
      area.appendChild(el("p", "連絡履歴はありません。"));
      return;
    }

    logs.forEach(logDoc => {
      const log = logDoc.data();

      const card = document.createElement("div");
      card.className = "history-card";

      const heading = el(
        "h3",
        log.teamName || "チーム名未登録"
      );
      heading.style.color = GREEN;
      card.appendChild(heading);

      card.appendChild(
        el("p", "連絡日：" + (log.contactDate || "未登録"))
      );

      if (log.method) {
        card.appendChild(el("p", "連絡方法：" + log.method));
      }

      if (log.content) {
        card.appendChild(el("p", "内容：" + log.content));
      }

      card.appendChild(
        button(
          "チーム詳細を見る",
          "blue",
          () => showTeamDetail(log.teamId)
        )
      );

      area.appendChild(card);
    });

  } catch (error) {
    console.error(error);
    area.appendChild(
      el("p", "履歴を読み込めませんでした：" + error.code)
    );
  }
}

// ========================================
// メンバー管理（管理者のみ）
// ========================================

async function showMembers() {
  if (!isAdmin) {
    showMenuPage();
    return;
  }

  const panel = makePanel(
    "メンバー管理",
    "利用メンバーの承認状態と権限を管理します。"
  );

  addTopActions(panel);

  panel.appendChild(
    el("p", "新しいメンバーを登録する場合は、本人が一度Googleログインした後、表示されたUIDを入力してください。")
  );

  const form = document.createElement("form");

  const uidInput = addField(
    form,
    { name:"uid", label:"ユーザーUID", required:true }
  );

  const emailInput = addField(
    form,
    { name:"email", label:"メールアドレス" }
  );

  const roleWrapper = document.createElement("div");
  roleWrapper.className = "field-wrapper";
  roleWrapper.appendChild(el("label", "権限"));

  const roleInput = document.createElement("select");

  [
    ["member","一般メンバー"],
    ["admin","管理者"]
  ].forEach(([value,label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    roleInput.appendChild(option);
  });

  roleWrapper.appendChild(roleInput);
  form.appendChild(roleWrapper);

  const addButton = button("メンバーを登録・承認");
  addButton.type = "submit";
  form.appendChild(addButton);

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const uid = uidInput.value.trim();

    if (!uid) {
      alert("ユーザーUIDを入力してください。");
      return;
    }

    addButton.disabled = true;

    try {
      await setDoc(
        doc(db, "exchange_members", uid),
        {
          email: emailInput.value.trim(),
          role: roleInput.value,
          status: "approved",
          updatedAt: serverTimestamp()
        },
        { merge:true }
      );

      alert("メンバーを登録・承認しました。");
      await showMembers();

    } catch (error) {
      console.error(error);
      alert("登録できませんでした：" + error.code);
      addButton.disabled = false;
    }
  });

  panel.appendChild(form);

  const section = addSection(panel, "登録済みメンバー");
  const list = document.createElement("div");
  section.appendChild(list);

  try {
    const snapshot = await getDocs(
      collection(db, "exchange_members")
    );

    snapshot.docs.forEach(memberDoc => {
      const member = memberDoc.data();

      const card = document.createElement("div");
      card.className = "member-card";

      card.appendChild(
        el("strong", member.email || "メールアドレス未登録")
      );

      card.appendChild(
        el("p", "UID：" + memberDoc.id)
      );

      card.appendChild(
        el("p", "状態：" + (member.status || "未設定"))
      );

      card.appendChild(
        el("p", "権限：" + (member.role || "member"))
      );

      const statusButton = button(
        member.status === "approved" ? "利用を停止" : "利用を承認",
        member.status === "approved" ? "red" : "green",
        async () => {
          const nextStatus =
            member.status === "approved" ? "pending" : "approved";

          try {
            await updateDoc(
              doc(db, "exchange_members", memberDoc.id),
              {
                status: nextStatus,
                updatedAt: serverTimestamp()
              }
            );

            await showMembers();

          } catch (error) {
            alert("変更できませんでした：" + error.code);
          }
        }
      );

      card.appendChild(statusButton);

      const roleButton = button(
        member.role === "admin" ? "一般メンバーに変更" : "管理者に変更",
        "blue",
        async () => {
          const nextRole =
            member.role === "admin" ? "member" : "admin";

          if (
            !confirm(
              `${member.email || memberDoc.id} の権限を変更しますか？`
            )
          ) {
            return;
          }

          try {
            await updateDoc(
              doc(db, "exchange_members", memberDoc.id),
              {
                role: nextRole,
                updatedAt: serverTimestamp()
              }
            );

            await showMembers();

          } catch (error) {
            alert("変更できませんでした：" + error.code);
          }
        }
      );

      card.appendChild(roleButton);
      list.appendChild(card);
    });

    if (snapshot.empty) {
      list.appendChild(el("p", "登録メンバーはいません。"));
    }

  } catch (error) {
    console.error(error);
    list.appendChild(
      el("p", "メンバー情報を読み込めませんでした：" + error.code)
    );
  }
}

// ========================================
// ログイン状態・利用権限の確認
// ========================================

onAuthStateChanged(auth, async user => {
  currentUser = user;
  isAdmin = false;

  if (!user) {
    showLogin();
    return;
  }

  showMessage("利用承認を確認しています。");

  try {
    const memberSnap = await getDoc(
      doc(db, "exchange_members", user.uid)
    );

    if (
      !memberSnap.exists() ||
      memberSnap.data().status !== "approved"
    ) {
      showApprovalWait();
      return;
    }

    isAdmin = memberSnap.data().role === "admin";

    showMenuPage();

  } catch (error) {
    console.error(error);

    const panel = makePanel(
      "確認エラー",
      "利用者情報を確認できませんでした：" + error.code
    );

    panel.appendChild(
      button("ログアウト", "gray", () => signOut(auth))
    );
  }
});
