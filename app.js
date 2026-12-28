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
  { name:"contactMethods", label:"連絡可能な方法（資料記載）", group:"連絡先" },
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
  .app-area { background:transparent; margin:20px auto; padding:0 12px; max-width:760px; }
  .page-panel { background:#fff; padding:20px 16px; border:1px solid #e2e8e4; border-radius:8px; box-shadow:0 2px 8px rgba(0,0,0,.04); }
  .page-title { color:${GREEN}; font-size:22px; margin:4px 0 8px; }
  .page-description { color:#666; font-size:13px; line-height:1.7; margin-bottom:20px; }
  .menu-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:20px; }
  .menu-card { background:#fff; border:1px solid #dce5df; border-radius:8px; padding:18px 12px; text-align:left; min-height:105px; cursor:pointer; }
  .menu-card strong { display:block; color:${GREEN}; font-size:16px; margin-bottom:8px; }
  .menu-card span { color:#666; font-size:12px; line-height:1.5; }
  .menu-card:active { background:#f0f7f2; }
  .action-button { border:0; border-radius:5px; padding:10px 13px; font-size:14px; color:#fff; cursor:pointer; margin:4px 5px 4px 0; }
  .action-button:disabled { opacity:.55; }
  .green { background:${GREEN}; } .blue { background:${BLUE}; } .gray { background:${GRAY}; } .red { background:${RED}; }
  .top-actions { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:18px; flex-wrap:wrap; }
  .team-card,.history-card,.member-card { border:1px solid #e0e5e1; border-radius:7px; padding:14px; margin:12px 0; background:#fff; }
  .team-card h3 { color:${GREEN}; font-size:18px; margin:0 0 8px; }
  .team-card p,.history-card p,.member-card p { font-size:13px; line-height:1.7; overflow-wrap:anywhere; white-space:pre-wrap; margin:5px 0; }
  .section-box { border-top:1px solid #e5e7eb; padding:14px 0; }
  .section-box h3 { color:${GREEN}; font-size:16px; margin:0 0 12px; }
  .field-wrapper { margin-bottom:15px; }
  .field-wrapper label { display:block; font-weight:600; font-size:13px; margin-bottom:6px; }
  .field-wrapper input,.field-wrapper textarea,.field-wrapper select,.search-input,.filter-select { width:100%; box-sizing:border-box; padding:12px; border:1px solid #cbd5ce; border-radius:5px; font-size:16px; background:#fff; }
  .field-wrapper textarea { min-height:90px; resize:vertical; }
  .detail-line { font-size:14px; line-height:1.8; overflow-wrap:anywhere; white-space:pre-wrap; margin:7px 0; }
  .detail-label { color:#666; font-size:12px; display:block; }
  .detail-value { color:#222; }
  .search-input { margin:8px 0 12px; }
  .back-button { margin-bottom:15px; }
  .status-label { display:inline-block; background:#e8f3eb; color:${GREEN}; padding:4px 8px; border-radius:3px; font-size:12px; }
  .filter-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin-bottom:12px; }
  .filter-label { display:block; color:#555; font-size:12px; margin:0 0 4px; }
  .team-table-wrap { width:100%; overflow-x:auto; border:1px solid #e1e7e3; border-radius:6px; }
  .team-table { width:100%; border-collapse:collapse; min-width:850px; font-size:13px; }
  .team-table th { background:#f0f5f1; color:#244b31; text-align:left; padding:11px 9px; white-space:nowrap; }
  .team-table td { border-top:1px solid #e5e9e6; padding:10px 9px; vertical-align:middle; }
  .team-table tr:hover td { background:#fafcfb; }
  .team-name-button { border:0; padding:0; background:none; color:${GREEN}; font-weight:700; font-size:14px; text-align:left; text-decoration:underline; cursor:pointer; }
  .team-actions { white-space:nowrap; }
  .team-actions .action-button { margin:2px; padding:7px 9px; font-size:12px; }
  .team-mobile-list { display:none; }
  .team-mobile-row { border-bottom:1px solid #e4e9e5; padding:12px 2px; }
  .team-mobile-row:last-child { border-bottom:0; }
  .team-mobile-name { border:0; padding:0; background:none; color:${GREEN}; font-weight:700; font-size:16px; text-align:left; cursor:pointer; }
  .team-mobile-meta { color:#555; font-size:12px; line-height:1.7; margin:5px 0 7px; overflow-wrap:anywhere; }
  .contact-links {
    display:flex;
    flex-wrap:wrap;
    align-items:stretch;
    gap:7px;
    margin:8px 0;
  }

  .contact-link,
  .contact-links .action-button {
    display:inline-flex;
    align-items:center;
    justify-content:center;
    box-sizing:border-box;
    min-height:40px;
    line-height:1.2;
    vertical-align:middle;
    margin:0;
    padding:8px 12px;
    font-size:13px;
    border-radius:5px;
    white-space:normal;
  }

  .contact-link {
    border:1px solid #cbd5ce;
    color:${GREEN};
    text-decoration:none;
    background:#fff;
  }

  .contact-link:active {
    background:#edf5ef;
  }

  .audit-info { color:#777; font-size:11px; line-height:1.7; margin-top:8px; }
  .empty-note { color:#666; font-size:13px; padding:12px 0; }
  @media(max-width:700px) {
    .filter-grid { grid-template-columns:1fr; }
    .team-table-wrap { display:none; }
    .team-mobile-list { display:block; }
    .page-panel { padding:17px 13px; }
  }
  @media(max-width:420px) { .menu-grid { gap:8px; } .menu-card { padding:14px 10px; } }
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
  if (action) node.addEventListener("click", action);
  return node;
}

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function showMessage(message) {
  appArea.style.maxWidth = "760px";
  appArea.innerHTML = "";
  const panel = document.createElement("div");
  panel.className = "page-panel";
  panel.appendChild(el("p", message));
  appArea.appendChild(panel);
}

function makePanel(title, description = "") {
  appArea.style.maxWidth = "760px";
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
  if (showMenu) area.appendChild(button("← メインメニュー", "gray", showMenuPage));
  else area.appendChild(el("span", "箕谷SC 交流チーム管理"));
  area.appendChild(button("ログアウト", "gray", () => signOut(auth)));
  panel.prepend(area);
}

function addField(parent, field, value = "") {
  const wrapper = document.createElement("div");
  wrapper.className = "field-wrapper";
  const label = el("label", field.label + (field.required ? "（必須）" : ""));
  const input = document.createElement(field.textarea ? "textarea" : "input");
  if (!field.textarea) input.type = field.type || "text";
  input.name = field.name;
  input.required = !!field.required;
  input.value = value || "";
  wrapper.append(label, input);
  parent.appendChild(wrapper);
  return input;
}

function addDetailLine(parent, label, value) {
  if (value === undefined || value === null || value === "") return;
  const line = document.createElement("div");
  line.className = "detail-line";
  const labelNode = el("span", label);
  labelNode.className = "detail-label";
  const valueNode = el("span", String(value));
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

function safeWebUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function addContactLink(parent, label, href) {
  if (!href) return;
  const link = document.createElement("a");
  link.className = "contact-link";
  link.textContent = label;
  link.href = href;
  if (href.startsWith("http://") || href.startsWith("https://")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  parent.appendChild(link);
}

function addAuditInfo(parent, data) {
  const parts = [];
  if (data.createdBy) parts.push("登録者：" + data.createdBy);
  if (data.createdAt?.toDate) parts.push("登録日時：" + data.createdAt.toDate().toLocaleString("ja-JP"));
  if (data.updatedBy) parts.push("最終更新者：" + data.updatedBy);
  if (data.updatedAt?.toDate) parts.push("最終更新日時：" + data.updatedAt.toDate().toLocaleString("ja-JP"));
  if (!parts.length) return;
  const node = el("p", parts.join(" ／ "));
  node.className = "audit-info";
  parent.appendChild(node);
}

function csvCell(value) {
  let text = value === undefined || value === null ? "" : String(value);
  text = text.replace(/\r\n|\r|\n/g, " ");
  return '"' + text.replace(/"/g, '""') + '"';
}

function timestampText(value) {
  if (value?.toDate) return value.toDate().toLocaleString("ja-JP");
  return "";
}

function downloadCsv(filename, headers, rows) {
  const csv = "\uFEFF" + [headers, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type:"text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function contactMethodLabels(team) {
  const methods = [];
  if (team.lineUrl || team.lineId || String(team.contactMethods || "").includes("LINE")) methods.push("LINE");
  if (team.phone) methods.push("電話");
  if (team.email || String(team.contactMethods || "").includes("メール")) methods.push("メール");
  if (team.instagramUrl || team.instagramAccount || String(team.contactMethods || "").includes("Instagram")) methods.push("Instagram");
  return methods;
}

function latestContactMap(logDocs) {
  const latest = new Map();
  logDocs.forEach(logDoc => {
    const log = logDoc.data();
    if (!log.teamId || !log.contactDate) return;
    const previous = latest.get(log.teamId) || "";
    if (log.contactDate > previous) latest.set(log.teamId, log.contactDate);
  });
  return latest;
}

function exportTeamsCsv(teams, latestDates) {
  const headers = [
    "チーム名","地区・活動地域","カテゴリー","代表者名","コーチ名","連絡担当者名",
    "電話番号","メールアドレス","LINE表示名","LINE ID","LINE連絡先URL","連絡可能な方法",
    "Instagramアカウント","Instagram URL","ホームページURL","備考","引き継ぎメモ",
    "最終連絡日","登録者","登録日時","最終更新者","最終更新日時"
  ];
  const rows = teams.map(item => {
    const d = item.data();
    return [
      d.teamName,d.area,d.category,d.representativeName,d.coachName,d.contactName,
      d.phone,d.email,d.lineName,d.lineId,d.lineUrl,d.contactMethods,d.instagramAccount,d.instagramUrl,
      d.website,d.notes,d.handoverNotes,latestDates.get(item.id) || "",
      d.createdBy,timestampText(d.createdAt),d.updatedBy,timestampText(d.updatedAt)
    ];
  });
  downloadCsv("箕谷SC_交流チーム一覧_" + localDate() + ".csv", headers, rows);
}

// ========================================
// ログイン・承認
// ========================================
function showLogin() {
  const panel = makePanel("交流チーム管理", "箕谷SCの関係者専用システムです。");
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
  const panel = makePanel("利用承認待ち", "管理者による利用承認が必要です。");
  panel.appendChild(el("p", "あなたのユーザーID（UID）："));
  const uid = document.createElement("p");
  uid.style.cssText = "font-size:12px;overflow-wrap:anywhere;";
  uid.textContent = currentUser.uid;
  panel.appendChild(uid);
  panel.appendChild(button("ログアウト", "gray", () => signOut(auth)));
}


// ========================================
// PDF資料から交流チーム50件を一括登録（管理者専用）
// ========================================
const pdfTeamImportData = [
  {
    "area": "神戸東地区",
    "teamName": "鶴甲SC",
    "coachName": "佐藤コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "王子FC",
    "coachName": "甲田コーチ",
    "contactMethods": "LINE、メール",
    "email": "koda.tomohisa619@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "西灘FC",
    "coachName": "松浦コーチ",
    "contactMethods": "メール",
    "email": "nisinada8008@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "本庄FC",
    "coachName": "竹内コーチ",
    "contactMethods": "メール",
    "email": "honjofc1985@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "なぎさFC",
    "coachName": "藤田コーチ",
    "contactMethods": "メール",
    "email": "magsfut222@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "神戸コスモFC",
    "coachName": "村尾コーチ",
    "contactMethods": "メール",
    "email": "kdar02@yafoo.co.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "灘JFC",
    "coachName": "窪コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "東灘SSD",
    "coachName": "森島コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸東地区",
    "teamName": "FC成徳",
    "coachName": "吉田コーチ",
    "contactMethods": "LINE、メール",
    "email": "damadama0815@gmail.com",
    "lineId": "damadama392",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "学園FC",
    "coachName": "原田コーチ",
    "contactMethods": "LINE、メール",
    "email": "haradastillbetter-oyl8@i.softbank.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "西神中央FC",
    "coachName": "真部コーチ",
    "contactMethods": "メール",
    "email": "g1b.manabe@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "マリノFC",
    "coachName": "三浦コーチ",
    "contactMethods": "メール",
    "email": "masayoshimiura198206@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "井吹台SC",
    "coachName": "田代コーチ／中野コーチ",
    "contactMethods": "LINE、メール",
    "email": "kankichi.0131@ezweb.ne.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "FC玉津",
    "coachName": "興津コーチ",
    "contactMethods": "メール",
    "email": "motto6@ezweb.ne.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "つつじが丘FS",
    "coachName": "下吉コーチ",
    "contactMethods": "メール",
    "email": "shimo_yoshi@zeus.eonet.ne.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸西地区",
    "teamName": "新多聞SC",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "田中コーチ経由で連絡"
  },
  {
    "area": "神戸西地区",
    "teamName": "有瀬SC",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "松岡コーチ経由で連絡"
  },
  {
    "area": "神戸西地区",
    "teamName": "東舞子SC",
    "coachName": "夘野コーチ",
    "contactMethods": "メール",
    "email": "mizuhibi777@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "多井畑FC",
    "coachName": "藤本コーチ",
    "contactMethods": "メール",
    "email": "tour.dargent.23@gmail.com",
    "lineId": "tour.dargent.23",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "西須磨SC",
    "coachName": "藤原コーチ",
    "contactMethods": "メール",
    "email": "t.k.k.i.m@icloud.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "SNSC",
    "coachName": "加藤コーチ／北浦コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "駒ヶ林FC",
    "coachName": "松永コーチ",
    "contactMethods": "メール",
    "email": "komafc@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "だいちSC",
    "coachName": "稲田コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "板宿SC",
    "coachName": "魚家コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "若草SSC",
    "coachName": "三木コーチ",
    "contactMethods": "メール",
    "email": "ryo.ka.sa.ka.m@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "神の谷FC",
    "coachName": "山根コーチ",
    "contactMethods": "メール",
    "email": "m09034293571@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸南地区",
    "teamName": "ヨーケンFC",
    "coachName": "石川コーチ",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "1/18交換予定"
  },
  {
    "area": "神戸北地区",
    "teamName": "有野SC",
    "coachName": "岩田コーチ",
    "contactMethods": "メール",
    "email": "keiji-iwata@i.softbank.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸北地区",
    "teamName": "鹿の子台FC",
    "coachName": "大杉コーチ",
    "contactMethods": "LINE、メール",
    "email": "fqgdq@icloud.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸北地区",
    "teamName": "木津SC",
    "coachName": "寺尾コーチ",
    "contactMethods": "LINE、メール",
    "email": "teraonobuaki@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸北地区",
    "teamName": "夢野の丘SC",
    "coachName": "中田コーチ",
    "contactMethods": "メール",
    "email": "ko--u._.u--0830@softbank.ne.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸北地区",
    "teamName": "FCウイングス",
    "coachName": "佐々木コーチ",
    "contactMethods": "メール",
    "email": "ssk10pixy@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸北地区",
    "teamName": "アスコットFA",
    "coachName": "作山コーチ／松田コーチ",
    "contactMethods": "メール",
    "email": "afa.kobe.junior@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "神戸",
    "teamName": "エベイユFC",
    "coachName": "松田コーチ／木村コーチ",
    "contactMethods": "LINE、メール",
    "email": "matsuda@direspo.co.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "明石",
    "teamName": "人丸FC",
    "coachName": "岡本コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "明石",
    "teamName": "明石少年FC",
    "coachName": "山田コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "明石",
    "teamName": "西明石セントラル",
    "coachName": "山口コーチ",
    "contactMethods": "メール",
    "email": "pochi-kai-hana@ezweb.ne.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "三木",
    "teamName": "三樹平田SC",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "梶原コーチ経由で連絡"
  },
  {
    "area": "三木",
    "teamName": "M SERIO FC",
    "coachName": "秋田コーチ",
    "contactMethods": "",
    "email": "s0-ma.kaede-papa14@docomo.ne.jp",
    "lineId": "",
    "notes": "名刺手渡し済み"
  },
  {
    "area": "三田",
    "teamName": "藍SC",
    "coachName": "谷口コーチ",
    "contactMethods": "メール",
    "email": "akira112878@gmail.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "三田",
    "teamName": "FCソレイユ",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "名刺手渡し済み"
  },
  {
    "area": "三田",
    "teamName": "FC THUNDERS",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "名刺手渡し済み"
  },
  {
    "area": "伊丹",
    "teamName": "伊丹少年SC",
    "coachName": "野澤コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "加古川",
    "teamName": "平岡北SC",
    "coachName": "木村コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "加古川",
    "teamName": "ひおかSC",
    "coachName": "室瀬コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "姫路",
    "teamName": "大津茂SC",
    "coachName": "山﨑コーチ／岩鼻コーチ",
    "contactMethods": "メール",
    "email": "yamasaki@otsumosc.com",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "淡路島",
    "teamName": "ダイナマイト W.F.C.Jr",
    "coachName": "住村コーチ",
    "contactMethods": "メール",
    "email": "worldstone@seagreen.ocn.ne.jp",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "淡路島",
    "teamName": "シエロFC",
    "coachName": "和田コーチ",
    "contactMethods": "LINE",
    "email": "",
    "lineId": "",
    "notes": ""
  },
  {
    "area": "淡路島",
    "teamName": "FC SIROCCO",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "名刺手渡し済み"
  },
  {
    "area": "淡路島",
    "teamName": "東浦FC",
    "coachName": "",
    "contactMethods": "",
    "email": "",
    "lineId": "",
    "notes": "名刺手渡し済み"
  }
];

async function showPdfImportPage() {
  if (!isAdmin) return;
  const panel = makePanel("交流チーム一覧PDFの一括取り込み", "PDF資料に記載された50チームを確認し、未登録のチームだけを追加します。既存データは上書きしません。");
  addTopActions(panel);
  panel.appendChild(button("メインメニューに戻る", "gray", showMenuPage));
  const info = el("p", "資料の掲載件数：" + pdfTeamImportData.length + "チーム");
  info.className = "page-description";
  panel.appendChild(info);

  const preview = document.createElement("div");
  preview.className = "team-table-wrap";
  const table = document.createElement("table");
  table.className = "team-table";
  const head = document.createElement("tr");
  ["地域","チーム","担当者","連絡方法","メールアドレス","備考"].forEach(v => head.appendChild(el("th", v)));
  const thead = document.createElement("thead");
  thead.appendChild(head);
  const tbody = document.createElement("tbody");
  pdfTeamImportData.forEach(item => {
    const tr = document.createElement("tr");
    [item.area,item.teamName,item.coachName,item.contactMethods,item.email,item.notes].forEach(v => {
      const td = document.createElement("td");
      td.textContent = v || "－";
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.append(thead,tbody);
  preview.appendChild(table);
  panel.appendChild(preview);

  const mobile = document.createElement("div");
  mobile.className = "team-mobile-list";
  pdfTeamImportData.forEach(item => {
    const row = document.createElement("div");
    row.className = "team-mobile-row";
    row.appendChild(el("strong", item.teamName));
    row.appendChild(el("p", [item.area,item.coachName,item.contactMethods,item.email,item.notes].filter(Boolean).join(" ／ ") || "連絡先情報なし"));
    mobile.appendChild(row);
  });
  panel.appendChild(mobile);

  const runButton = button("未登録チームを一括登録する", "green", async () => {
    if (!confirm("PDFの50チームを確認し、まだ登録されていないチームだけを追加します。既存チームは変更しません。よろしいですか？")) return;
    runButton.disabled = true;
    runButton.textContent = "登録中...";
    try {
      const snapshot = await getDocs(collection(db, "exchange_teams"));
      const existingNames = new Set(snapshot.docs.map(d => String(d.data().teamName || "").trim()));
      const targets = pdfTeamImportData.filter(item => !existingNames.has(item.teamName));
      let added = 0;
      for (const item of targets) {
        const data = {
          teamName:item.teamName,
          area:item.area,
          coachName:item.coachName,
          contactMethods:item.contactMethods,
          email:item.email,
          lineId:item.lineId,
          notes:item.notes,
          category:"",
          representativeName:"",
          contactName:"",
          phone:"",
          lineName:"",
          lineUrl:"",
          instagramAccount:"",
          instagramUrl:"",
          website:"",
          handoverNotes:"",
          createdAt:serverTimestamp(),
          createdBy:currentUser.email || currentUser.displayName || "",
          updatedAt:serverTimestamp(),
          updatedBy:currentUser.email || currentUser.displayName || "",
          importedFrom:"交流チーム一覧.pdf"
        };
        await addDoc(collection(db, "exchange_teams"), data);
        added++;
      }
      alert(`一括登録が完了しました。\\n新規登録：${added}チーム\\n既存のためスキップ：${pdfTeamImportData.length - targets.length}チーム`);
      await showTeamPage();
    } catch (error) {
      console.error(error);
      alert("一括登録中にエラーが発生しました：" + (error.code || error.message || "不明なエラー") + "\\n途中まで登録されている場合があります。再実行すると登録済みチームはスキップされます。");
      runButton.disabled = false;
      runButton.textContent = "未登録チームを一括登録する";
    }
  });
  runButton.style.marginTop = "16px";
  panel.appendChild(runButton);
  const warning = el("p", "※ LINE ID・メールアドレスなど、資料に記載がない情報は空欄です。連絡方法の○は「連絡可能な方法（資料記載）」として保存します。");
  warning.className = "audit-info";
  panel.appendChild(warning);
}

// ========================================
// メインメニュー
// ========================================
function showMenuPage() {
  const panel = makePanel("メインメニュー", "利用する機能を選択してください。");
  addTopActions(panel, false);
  panel.appendChild(el("p", `ログイン中：${currentUser.displayName || currentUser.email || ""}`));
  const role = el("span", isAdmin ? "管理者" : "承認済みメンバー");
  role.className = "status-label";
  panel.appendChild(role);

  const grid = document.createElement("div");
  grid.className = "menu-grid";
  const items = [
    { title:"チーム一覧", description:"登録されている交流チームを検索・確認", action:showTeamPage },
    { title:"チーム新規登録", description:"新しい交流チームの情報を登録", action:() => showTeamForm() },
    { title:"連絡・交流履歴", description:"これまでの連絡や交流の記録を確認", action:showAllHistory }
  ];
  if (isAdmin) items.push({ title:"メンバー管理", description:"利用メンバーの承認・権限を管理", action:showMembers });

  items.forEach(item => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "menu-card";
    card.append(el("strong", item.title), el("span", item.description));
    card.addEventListener("click", item.action);
    grid.appendChild(card);
  });
  panel.appendChild(grid);
}

// ========================================
// チーム一覧（PC：表／スマートフォン：行リスト）
// ========================================
async function showTeamPage() {
  const panel = makePanel("チーム一覧", "検索・絞り込みを使って交流チームを確認できます。");
  appArea.style.maxWidth = "1180px";
  addTopActions(panel);
  panel.appendChild(button("＋ 新しいチームを登録", "green", () => showTeamForm()));

  const search = document.createElement("input");
  search.className = "search-input";
  search.placeholder = "チーム名・地区・カテゴリー・コーチ名・担当者名で検索";
  search.setAttribute("aria-label", "チーム検索");
  panel.appendChild(search);

  const filters = document.createElement("div");
  filters.className = "filter-grid";
  const areaWrap = document.createElement("div");
  const methodWrap = document.createElement("div");
  const sortWrap = document.createElement("div");
  [ [areaWrap,"地区で絞り込み"], [methodWrap,"連絡方法で絞り込み"], [sortWrap,"並び順"] ].forEach(([wrap,label]) => {
    wrap.appendChild(el("label", label)).className = "filter-label";
  });

  const areaSelect = document.createElement("select");
  areaSelect.className = "filter-select";
  areaSelect.append(new Option("すべての地区", ""));
  areaWrap.appendChild(areaSelect);

  const methodSelect = document.createElement("select");
  methodSelect.className = "filter-select";
  [ ["","すべての連絡方法"],["LINE","LINEあり"],["電話","電話あり"],["メール","メールあり"],["Instagram","Instagramあり"] ].forEach(([v,t]) => methodSelect.add(new Option(t,v)));
  methodWrap.appendChild(methodSelect);

  const sortSelect = document.createElement("select");
  sortSelect.className = "filter-select";
  [ ["name","チーム名順"],["area","地区順"],["latest","最終連絡日が新しい順"] ].forEach(([v,t]) => sortSelect.add(new Option(t,v)));
  sortWrap.appendChild(sortSelect);
  filters.append(areaWrap, methodWrap, sortWrap);
  panel.appendChild(filters);

  const resultCount = el("p", "読み込み中...");
  resultCount.className = "page-description";
  panel.appendChild(resultCount);

  const tableWrap = document.createElement("div");
  tableWrap.className = "team-table-wrap";
  const table = document.createElement("table");
  table.className = "team-table";
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  ["チーム名","地区","カテゴリー","コーチ","連絡方法","最終連絡日","操作"].forEach(label => headerRow.appendChild(el("th", label)));
  thead.appendChild(headerRow);
  const tbody = document.createElement("tbody");
  table.append(thead, tbody);
  tableWrap.appendChild(table);
  panel.appendChild(tableWrap);

  const mobileList = document.createElement("div");
  mobileList.className = "team-mobile-list";
  panel.appendChild(mobileList);

  let teams = [];
  let latestDates = new Map();
  try {
    const [teamSnapshot, logSnapshot] = await Promise.all([
      getDocs(collection(db, "exchange_teams")),
      getDocs(collection(db, "exchange_logs"))
    ]);
    teams = teamSnapshot.docs;
    latestDates = latestContactMap(logSnapshot.docs);

    const areas = [...new Set(teams.map(item => (item.data().area || "").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b,"ja"));
    areas.forEach(area => areaSelect.add(new Option(area, area)));

    function renderList() {
      tbody.innerHTML = "";
      mobileList.innerHTML = "";
      const keyword = search.value.trim().toLocaleLowerCase("ja");
      let filtered = teams.filter(item => {
        const d = item.data();
        const searchable = [d.teamName,d.area,d.category,d.coachName,d.representativeName,d.contactName].join(" ").toLocaleLowerCase("ja");
        if (keyword && !searchable.includes(keyword)) return false;
        if (areaSelect.value && (d.area || "").trim() !== areaSelect.value) return false;
        if (methodSelect.value && !contactMethodLabels(d).includes(methodSelect.value)) return false;
        return true;
      });

      filtered.sort((a,b) => {
        const da = a.data();
        const dbb = b.data();
        if (sortSelect.value === "area") return (da.area || "").localeCompare(dbb.area || "","ja") || (da.teamName || "").localeCompare(dbb.teamName || "","ja");
        if (sortSelect.value === "latest") return (latestDates.get(b.id) || "").localeCompare(latestDates.get(a.id) || "") || (da.teamName || "").localeCompare(dbb.teamName || "","ja");
        return (da.teamName || "").localeCompare(dbb.teamName || "","ja");
      });

      resultCount.textContent = `${filtered.length}チーム表示 ／ 登録合計 ${teams.length}チーム`;
      if (!filtered.length) {
        const empty = el("p", "該当するチームはありません。");
        empty.className = "empty-note";
        tbody.appendChild(document.createElement("tr")).appendChild(document.createElement("td")).textContent = "該当するチームはありません。";
        mobileList.appendChild(empty);
        return;
      }

      filtered.forEach(teamDoc => {
        const d = teamDoc.data();
        const tr = document.createElement("tr");
        const nameCell = document.createElement("td");
        const nameButton = el("button", d.teamName || "名称未設定");
        nameButton.type = "button";
        nameButton.className = "team-name-button";
        nameButton.addEventListener("click", () => showTeamDetail(teamDoc.id));
        nameCell.appendChild(nameButton);
        tr.append(nameCell, el("td", d.area || "－"), el("td", d.category || "－"), el("td", d.coachName || "－"), el("td", contactMethodLabels(d).join("・") || "－"), el("td", latestDates.get(teamDoc.id) || "未連絡"));
        const actionCell = document.createElement("td");
        actionCell.className = "team-actions";
        actionCell.append(button("詳細", "green", () => showTeamDetail(teamDoc.id)), button("編集", "blue", () => showTeamForm(teamDoc.id)));
        if (isAdmin) actionCell.appendChild(button("削除", "red", () => deleteTeam(teamDoc.id, d.teamName)));
        tr.appendChild(actionCell);
        tbody.appendChild(tr);

        const row = document.createElement("div");
        row.className = "team-mobile-row";
        const mobileName = el("button", d.teamName || "名称未設定");
        mobileName.type = "button";
        mobileName.className = "team-mobile-name";
        mobileName.addEventListener("click", () => showTeamDetail(teamDoc.id));
        row.appendChild(mobileName);
        const meta = el("p", `地区：${d.area || "未登録"}　／　カテゴリー：${d.category || "未登録"}\nコーチ：${d.coachName || "未登録"}\n連絡方法：${contactMethodLabels(d).join("・") || "未登録"}\n最終連絡日：${latestDates.get(teamDoc.id) || "未連絡"}`);
        meta.className = "team-mobile-meta";
        row.appendChild(meta);
        row.append(button("詳細を見る", "green", () => showTeamDetail(teamDoc.id)), button("編集", "blue", () => showTeamForm(teamDoc.id)));
        if (isAdmin) row.appendChild(button("削除", "red", () => deleteTeam(teamDoc.id, d.teamName)));
        mobileList.appendChild(row);
      });
    }

    [search, areaSelect, methodSelect, sortSelect].forEach(control => control.addEventListener(control === search ? "input" : "change", renderList));
    renderList();

    panel.insertBefore(button("CSV出力", "blue", () => exportTeamsCsv(teams, latestDates)), resultCount);
    const note = el("p", "※ 最終連絡日は、連絡履歴のうち最も新しい連絡日を自動表示しています。履歴を編集・削除すると一覧にも反映されます。");
    note.className = "audit-info";
    panel.appendChild(note);
  } catch (error) {
    console.error(error);
    resultCount.textContent = "チーム一覧を読み込めませんでした：" + (error.code || "不明なエラー");
  }
}

async function deleteTeam(teamId, teamName) {
  if (!isAdmin) return;
  if (!confirm(`「${teamName || "このチーム"}」を削除しますか？\n※連絡履歴は自動削除されません。`)) return;
  try {
    await deleteDoc(doc(db, "exchange_teams", teamId));
    await showTeamPage();
  } catch (error) {
    alert("削除できませんでした：" + error.code);
  }
}

// ========================================
// チーム登録・編集
// ========================================
async function showTeamForm(teamId = null) {
  const panel = makePanel(teamId ? "チーム情報の編集" : "チーム新規登録", "項目ごとに分けて入力できます。");
  addTopActions(panel);
  panel.appendChild(button("チーム一覧に戻る", "gray", showTeamPage));
  let existing = {};

  if (teamId) {
    try {
      const snap = await getDoc(doc(db, "exchange_teams", teamId));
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
  ["基本情報","担当者","連絡先","SNS・ホームページ","備考・引き継ぎ"].forEach(groupName => {
    const section = addSection(form, groupName);
    fields.filter(field => field.group === groupName).forEach(field => {
      inputs[field.name] = addField(section, field, existing[field.name]);
    });
  });

  const saveButton = button(teamId ? "変更を保存" : "チームを登録");
  saveButton.type = "submit";
  form.appendChild(saveButton);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = {};
    fields.forEach(field => data[field.name] = inputs[field.name].value.trim());
    if (!data.teamName) {
      alert("チーム名を入力してください。");
      return;
    }
    data.updatedAt = serverTimestamp();
    data.updatedBy = currentUser.email || currentUser.displayName || "";
    saveButton.disabled = true;
    try {
      if (teamId) {
        await updateDoc(doc(db, "exchange_teams", teamId), data);
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || currentUser.displayName || "";
        await addDoc(collection(db, "exchange_teams"), data);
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
    const teamSnap = await getDoc(doc(db, "exchange_teams", teamId));
    if (!teamSnap.exists()) {
      alert("チーム情報が見つかりません。");
      showTeamPage();
      return;
    }
    const team = teamSnap.data();
    const panel = makePanel(team.teamName || "チーム詳細", "チームの基本情報と連絡履歴を確認できます。");
    addTopActions(panel);
    panel.append(button("チーム一覧に戻る", "gray", showTeamPage), button("チーム情報を編集", "blue", () => showTeamForm(teamId)));

    const historySnapshot = await getDocs(query(collection(db, "exchange_logs"), where("teamId", "==", teamId)));
    const logs = historySnapshot.docs.sort((a,b) => (b.data().contactDate || "").localeCompare(a.data().contactDate || ""));
    addDetailLine(panel, "最終連絡日", logs[0]?.data().contactDate || "まだ連絡履歴はありません");

    const groups = [
      { title:"基本情報", keys:[["地区・活動地域","area"],["カテゴリー","category"]] },
      { title:"担当者", keys:[["代表者名","representativeName"],["コーチ名","coachName"],["連絡担当者名","contactName"]] },
      { title:"連絡先", keys:[["電話番号","phone"],["メールアドレス","email"],["LINE表示名","lineName"],["LINE ID","lineId"],["LINE連絡先URL","lineUrl"],["連絡可能な方法（資料記載）","contactMethods"]] },
      { title:"SNS・ホームページ", keys:[["Instagramアカウント","instagramAccount"],["Instagram URL","instagramUrl"],["ホームページ","website"]] },
      { title:"備考・引き継ぎ", keys:[["備考","notes"],["引き継ぎメモ","handoverNotes"]] }
    ];
    groups.forEach(group => {
      const section = addSection(panel, group.title);
      group.keys.forEach(([label,key]) => addDetailLine(section, label, team[key]));
      if (group.title === "連絡先") {
        const links = document.createElement("div");
        links.className = "contact-links";

        // 電話
        if (team.phone) {
          addContactLink(
            links,
            "電話する",
            "tel:" + String(team.phone).replace(/[^0-9+*#,;]/g, "")
          );
        }

        // メール
        if (team.email) {
          const email = String(team.email).trim();

          // 利用者の端末に設定されているメールアプリを開く
          addContactLink(
            links,
            "メールアプリで開く",
            "mailto:" + email
          );

          // メールアドレスをコピー
          const copyEmail = button(
            "メールアドレスをコピー",
            "gray",
            async () => {
              try {
                await navigator.clipboard.writeText(email);
                alert("メールアドレスをコピーしました。");
              } catch {
                window.prompt(
                  "メールアドレスをコピーしてください。",
                  email
                );
              }
            }
          );

          links.appendChild(copyEmail);
        }

        // LINE
        const lineId = String(team.lineId || "").trim();
        const lineUrl = safeWebUrl(team.lineUrl);

        // LINEを開く
        if (lineUrl) {
          addContactLink(links, "LINEを開く", lineUrl);
        }

        // LINE IDをコピー
        if (lineId) {
          const copyLine = button(
            "LINE IDをコピー",
            "gray",
            async () => {
              try {
                await navigator.clipboard.writeText(lineId);
                alert("LINE IDをコピーしました。");
              } catch {
                window.prompt(
                  "LINE IDをコピーしてください。",
                  lineId
                );
              }
            }
          );

          links.appendChild(copyLine);
        }

        // LINE URLがない場合の案内
        if (lineId && !lineUrl) {
          addDetailLine(
            section,
            "LINEについて",
            "LINE連絡先URLが未登録のため、LINE IDをコピーして検索してください。"
          );
        }

        // 連絡先ボタンを画面に表示
        section.appendChild(links);
      
      }
      if (group.title === "SNS・ホームページ") {
        const links = document.createElement("div");
        links.className = "contact-links";
        let instagramUrl = safeWebUrl(team.instagramUrl);
        if (!instagramUrl && team.instagramAccount) {
          const account = String(team.instagramAccount).trim().replace(/^@/, "");
          if (/^[A-Za-z0-9._]+$/.test(account)) instagramUrl = "https://www.instagram.com/" + encodeURIComponent(account) + "/";
        }
        addContactLink(links, "Instagramを開く", instagramUrl);
        addContactLink(links, "ホームページを開く", safeWebUrl(team.website));
        section.appendChild(links);
      }
    });
    addAuditInfo(panel, team);

    const historySection = addSection(panel, "連絡履歴");
    historySection.appendChild(button("＋ 連絡履歴を追加", "green", () => showLogForm(teamId)));
    const historyArea = document.createElement("div");
    historySection.appendChild(historyArea);
    if (!logs.length) historyArea.appendChild(el("p", "まだ連絡履歴はありません。"));

    logs.forEach(logDoc => {
      const log = logDoc.data();
      const card = document.createElement("div");
      card.className = "history-card";
      const date = el("h4", log.contactDate || "日付未登録");
      date.style.color = GREEN;
      card.appendChild(date);
      [["連絡した相手","contactPerson"],["連絡方法","method"],["連絡内容","content"],["結果・回答","result"],["次回対応","nextAction"]].forEach(([label,key]) => addDetailLine(card,label,log[key]));
      addAuditInfo(card, log);
      card.appendChild(button("履歴を編集", "blue", () => showLogForm(teamId, logDoc.id)));
      if (isAdmin) {
        card.appendChild(button("履歴を削除", "red", async () => {
          if (!confirm("この連絡履歴を削除しますか？")) return;
          try {
            await deleteDoc(doc(db, "exchange_logs", logDoc.id));
            await showTeamDetail(teamId);
          } catch (error) {
            alert("削除できませんでした：" + error.code);
          }
        }));
      }
      historyArea.appendChild(card);
    });
  } catch (error) {
    console.error(error);
    const panel = makePanel("読み込みエラー", "チーム詳細を読み込めませんでした：" + (error.code || "不明なエラー"));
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
    const teamSnap = await getDoc(doc(db, "exchange_teams", teamId));
    if (!teamSnap.exists()) {
      alert("チーム情報が見つかりません。");
      showTeamPage();
      return;
    }
    team = teamSnap.data();
    if (logId) {
      const logSnap = await getDoc(doc(db, "exchange_logs", logId));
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

  const panel = makePanel(logId ? "連絡履歴の編集" : "連絡履歴の登録", "対象チーム：" + team.teamName);
  addTopActions(panel);
  panel.appendChild(button("チーム詳細に戻る", "gray", () => showTeamDetail(teamId)));
  const form = document.createElement("form");
  const inputs = {};
  logFields.forEach(field => {
    const wrapper = document.createElement("div");
    wrapper.className = "field-wrapper";
    const label = el("label", field.label + (field.required ? "（必須）" : ""));
    let input;
    if (field.name === "method") {
      input = document.createElement("select");
      ["","LINE","電話","メール","Instagram","対面","その他"].forEach(value => input.add(new Option(value || "選択してください", value)));
    } else {
      input = document.createElement(field.textarea ? "textarea" : "input");
      if (!field.textarea) input.type = field.type || "text";
    }
    input.name = field.name;
    input.required = !!field.required;
    input.value = existing[field.name] || (field.name === "contactDate" ? localDate() : "");
    wrapper.append(label, input);
    form.appendChild(wrapper);
    inputs[field.name] = input;
  });
  const saveButton = button(logId ? "変更を保存" : "連絡履歴を保存");
  saveButton.type = "submit";
  form.appendChild(saveButton);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = {};
    logFields.forEach(field => data[field.name] = inputs[field.name].value.trim());
    if (!data.contactDate || !data.content) {
      alert("連絡日と連絡内容を入力してください。");
      return;
    }
    data.teamId = teamId;
    data.teamName = team.teamName;
    data.updatedAt = serverTimestamp();
    data.updatedBy = currentUser.email || currentUser.displayName || "";
    saveButton.disabled = true;
    try {
      if (logId) {
        await updateDoc(doc(db, "exchange_logs", logId), data);
      } else {
        data.createdAt = serverTimestamp();
        data.createdBy = currentUser.email || currentUser.displayName || "";
        await addDoc(collection(db, "exchange_logs"), data);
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
  const panel = makePanel("連絡・交流履歴", "登録されている全チームの連絡履歴です。");
  addTopActions(panel);
  const area = document.createElement("div");
  panel.appendChild(area);
  try {
    const snapshot = await getDocs(collection(db, "exchange_logs"));
    const logs = snapshot.docs.sort((a,b) => (b.data().contactDate || "").localeCompare(a.data().contactDate || ""));
    panel.insertBefore(button("履歴CSVを出力", "blue", () => {
      const headers = ["チーム名","連絡日","連絡した相手","連絡方法","連絡内容","結果・回答","次回対応","記録者","登録日時","最終更新者","最終更新日時"];
      const rows = logs.map(item => {
        const d = item.data();
        return [d.teamName,d.contactDate,d.contactPerson,d.method,d.content,d.result,d.nextAction,d.createdBy,timestampText(d.createdAt),d.updatedBy,timestampText(d.updatedAt)];
      });
      downloadCsv("箕谷SC_連絡交流履歴_" + localDate() + ".csv", headers, rows);
    }), area);
    if (!logs.length) {
      area.appendChild(el("p", "連絡履歴はありません。"));
      return;
    }
    logs.forEach(logDoc => {
      const log = logDoc.data();
      const card = document.createElement("div");
      card.className = "history-card";
      const heading = el("h3", log.teamName || "チーム名未登録");
      heading.style.color = GREEN;
      card.appendChild(heading);
      addDetailLine(card, "連絡日", log.contactDate || "未登録");
      addDetailLine(card, "連絡した相手", log.contactPerson);
      addDetailLine(card, "連絡方法", log.method);
      addDetailLine(card, "内容", log.content);
      addDetailLine(card, "結果・回答", log.result);
      addDetailLine(card, "次回対応", log.nextAction);
      addAuditInfo(card, log);
      card.appendChild(button("チーム詳細を見る", "blue", () => {
        if (log.teamId) showTeamDetail(log.teamId);
        else alert("この履歴にはチームIDが登録されていません。");
      }));
      area.appendChild(card);
    });
  } catch (error) {
    console.error(error);
    area.appendChild(el("p", "履歴を読み込めませんでした：" + error.code));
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
  const panel = makePanel("メンバー管理", "利用メンバーの承認状態と権限を管理します。");
  addTopActions(panel);
  panel.appendChild(el("p", "新しいメンバーを登録する場合は、本人が一度Googleログインした後、表示されたUIDを入力してください。"));
  const form = document.createElement("form");
  const uidInput = addField(form, { name:"uid", label:"ユーザーUID", required:true });
  const emailInput = addField(form, { name:"email", label:"メールアドレス" });
  const roleWrapper = document.createElement("div");
  roleWrapper.className = "field-wrapper";
  roleWrapper.appendChild(el("label", "権限"));
  const roleInput = document.createElement("select");
  [["member","一般メンバー"],["admin","管理者"]].forEach(([value,label]) => roleInput.add(new Option(label,value)));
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
      await setDoc(doc(db, "exchange_members", uid), {
        email:emailInput.value.trim(), role:roleInput.value, status:"approved", updatedAt:serverTimestamp()
      }, { merge:true });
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
    const snapshot = await getDocs(collection(db, "exchange_members"));
    snapshot.docs.forEach(memberDoc => {
      const member = memberDoc.data();
      const card = document.createElement("div");
      card.className = "member-card";
      card.append(el("strong", member.email || "メールアドレス未登録"), el("p", "UID：" + memberDoc.id), el("p", "状態：" + (member.status || "未設定")), el("p", "権限：" + (member.role || "member")));
      const statusButton = button(member.status === "approved" ? "利用を停止" : "利用を承認", member.status === "approved" ? "red" : "green", async () => {
        const nextStatus = member.status === "approved" ? "pending" : "approved";
        try {
          await updateDoc(doc(db, "exchange_members", memberDoc.id), { status:nextStatus, updatedAt:serverTimestamp() });
          await showMembers();
        } catch (error) {
          alert("変更できませんでした：" + error.code);
        }
      });
      card.appendChild(statusButton);
      const roleButton = button(member.role === "admin" ? "一般メンバーに変更" : "管理者に変更", "blue", async () => {
        const nextRole = member.role === "admin" ? "member" : "admin";
        if (!confirm(`${member.email || memberDoc.id} の権限を変更しますか？`)) return;
        try {
          await updateDoc(doc(db, "exchange_members", memberDoc.id), { role:nextRole, updatedAt:serverTimestamp() });
          await showMembers();
        } catch (error) {
          alert("変更できませんでした：" + error.code);
        }
      });
      card.appendChild(roleButton);
      list.appendChild(card);
    });
    if (snapshot.empty) list.appendChild(el("p", "登録メンバーはいません。"));
  } catch (error) {
    console.error(error);
    list.appendChild(el("p", "メンバー情報を読み込めませんでした：" + error.code));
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
    const memberSnap = await getDoc(doc(db, "exchange_members", user.uid));
    if (!memberSnap.exists() || memberSnap.data().status !== "approved") {
      showApprovalWait();
      return;
    }
    isAdmin = memberSnap.data().role === "admin";
    showMenuPage();
  } catch (error) {
    console.error(error);
    const panel = makePanel("確認エラー", "利用者情報を確認できませんでした：" + error.code);
    panel.appendChild(button("ログアウト", "gray", () => signOut(auth)));
  }
});
