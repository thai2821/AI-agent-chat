// Lưu lịch sử chat, trạng thái "nhân viên đang xử lý" và khách tiềm năng vào file JSON.
// Đủ dùng cho 1 Fanpage vừa và nhỏ. Khi lớn hơn, thay bằng Redis/Postgres với cùng các hàm.
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve("data");
fs.mkdirSync(DATA_DIR, { recursive: true });

function load(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf8"));
  } catch {
    return fallback;
  }
}

function save(file, data) {
  const full = path.join(DATA_DIR, file);
  fs.writeFileSync(full + ".tmp", JSON.stringify(data, null, 2));
  fs.renameSync(full + ".tmp", full);
}

const conversations = load("conversations.json", {});
const leads = load("leads.json", []);

// Cuộc trò chuyện im lặng quá lâu (hoặc quá dài) thì bắt đầu lại từ đầu.
const RESET_AFTER_MS = 24 * 60 * 60 * 1000; // 24 giờ
const MAX_MESSAGES = 60;

export function getConversation(psid) {
  const conv = conversations[psid];
  const now = Date.now();
  if (!conv || now - conv.updatedAt > RESET_AFTER_MS || conv.messages.length > MAX_MESSAGES) {
    conversations[psid] = { messages: [], updatedAt: now, pausedUntil: conv?.pausedUntil ?? 0 };
  }
  return conversations[psid];
}

export function saveConversation(psid) {
  conversations[psid].updatedAt = Date.now();
  save("conversations.json", conversations);
}

export function pauseBot(psid, minutes) {
  const conv = getConversation(psid);
  conv.pausedUntil = Date.now() + minutes * 60 * 1000;
  saveConversation(psid);
}

export function isPaused(psid) {
  return (conversations[psid]?.pausedUntil ?? 0) > Date.now();
}

export function addLead(lead) {
  leads.push({ ...lead, createdAt: new Date().toISOString() });
  save("leads.json", leads);
}

export function findOrders(query) {
  // Ví dụ: đọc từ data/orders.json. Thay bằng API Haravan/Sapo/KiotViet/Google Sheets của bạn.
  const orders = load("orders.json", []);
  const q = String(query).replace(/\s/g, "").toLowerCase();
  return orders.filter(
    (o) =>
      String(o.ma_don).toLowerCase() === q ||
      String(o.so_dien_thoai).replace(/\s/g, "") === q,
  );
}
