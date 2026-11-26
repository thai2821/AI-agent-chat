// Gửi tin nhắn qua Messenger Send API + các tiện ích của Facebook.
import crypto from "node:crypto";

const GRAPH = () => `https://graph.facebook.com/${process.env.GRAPH_VERSION || "v23.0"}`;

async function callSendApi(body) {
  const res = await fetch(`${GRAPH()}/me/messages?access_token=${process.env.PAGE_ACCESS_TOKEN}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error("[facebook] Send API lỗi:", res.status, await res.text());
  }
}

export async function sendTyping(psid, on = true) {
  await callSendApi({ recipient: { id: psid }, sender_action: on ? "typing_on" : "typing_off" });
}

// Messenger giới hạn 2000 ký tự/tin -> tự cắt theo đoạn.
function splitMessage(text, limit = 1900) {
  const parts = [];
  let rest = text.trim();
  while (rest.length > limit) {
    let cut = rest.lastIndexOf("\n", limit);
    if (cut < limit / 2) cut = rest.lastIndexOf(" ", limit);
    if (cut <= 0) cut = limit;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

export async function sendText(psid, text) {
  for (const part of splitMessage(text)) {
    await callSendApi({
      recipient: { id: psid },
      messaging_type: "RESPONSE", // trả lời trong cửa sổ 24 giờ
      message: { text: part },
    });
  }
}

// Xác thực webhook thật sự đến từ Facebook (header X-Hub-Signature-256).
export function verifySignature(req) {
  const secret = process.env.APP_SECRET;
  if (!secret) return true; // chưa cấu hình thì bỏ qua (CHỈ nên dùng khi thử nghiệm)
  const signature = req.get("x-hub-signature-256") || "";
  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(req.rawBody || "").digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// (Tuỳ chọn) Báo nhân viên qua Telegram.
export async function notifyStaff(text) {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.log("[thông báo nhân viên]", text);
    return;
  }
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text }),
    });
  } catch (err) {
    console.error("[telegram] lỗi:", err.message);
  }
}
