// Server nhận webhook từ Facebook Messenger.
import "dotenv/config";
import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import { handleMessage } from "./agent.js";
import { sendText, sendTyping, verifySignature } from "./facebook.js";
import { isPaused, pauseBot } from "./store.js";
import { privacyPage, dataDeletionPage } from "./pages.js";

const app = express();
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf; // cần bản gốc để kiểm tra chữ ký
    },
  }),
);

app.get("/", (_req, res) => res.send("Fanpage AI agent đang chạy ✅"));
app.get("/privacy", (_req, res) => res.type("html").send(privacyPage()));
app.get("/xoa-du-lieu", (_req, res) => res.type("html").send(dataDeletionPage()));

// Bước 1: Facebook gọi GET để xác minh webhook khi bạn bấm "Xác minh và lưu".
app.get("/webhook", (req, res) => {
  if (
    req.query["hub.mode"] === "subscribe" &&
    req.query["hub.verify_token"] === process.env.VERIFY_TOKEN
  ) {
    console.log("✅ Webhook đã được Facebook xác minh");
    return res.status(200).send(req.query["hub.challenge"]);
  }
  res.sendStatus(403);
});

// Xử lý tuần tự theo từng khách (tránh 2 câu trả lời chồng nhau khi khách nhắn liên tục).
const queues = new Map();
function enqueue(psid, job) {
  const prev = queues.get(psid) || Promise.resolve();
  const next = prev.then(job).catch((err) => console.error("[queue] lỗi:", err));
  queues.set(psid, next);
  next.finally(() => queues.get(psid) === next && queues.delete(psid));
}

// Thời điểm khách nhắn gần nhất, để phân biệt trả lời tự động với nhân viên thật.
const lastCustomerAt = new Map();
const AUTO_REPLY_WINDOW_MS = 10_000;

// Chống xử lý trùng khi Facebook gửi lại cùng một tin.
const seen = new Set();
function isDuplicate(mid) {
  if (!mid) return false;
  if (seen.has(mid)) return true;
  seen.add(mid);
  if (seen.size > 5000) seen.delete(seen.values().next().value);
  return false;
}

// Bước 2: Facebook gọi POST mỗi khi có tin nhắn.
app.post("/webhook", (req, res) => {
  if (!verifySignature(req)) {
    console.warn("⚠️  Webhook bị từ chối: chữ ký không khớp (kiểm tra APP_SECRET)");
    return res.sendStatus(401);
  }
  console.log(`📩 Nhận webhook: ${(req.body.entry || []).reduce((n, e) => n + (e.messaging?.length || 0), 0)} sự kiện`);
  if (req.body.object !== "page") return res.sendStatus(404);

  res.sendStatus(200); // trả lời Facebook NGAY, xử lý AI chạy nền

  for (const entry of req.body.entry || []) {
    for (const event of entry.messaging || []) {
      const msg = event.message;

      // Tin do Page gửi đi (echo). Nếu không phải do bot gửi -> nhân viên đang chat -> bot im lặng.
      if (msg?.is_echo) {
        // Tin bot gửi có app_id = App của bạn; tin nhân viên gửi từ hộp thư Page có app_id khác.
        if (String(msg.app_id ?? "") !== String(process.env.FB_APP_ID ?? "")) {
          const customer = event.recipient.id;
          // Tin gửi đi chỉ vài giây sau tin của khách = trả lời tự động (Meta/tool khác), không phải người thật.
          if (Date.now() - (lastCustomerAt.get(customer) || 0) < AUTO_REPLY_WINDOW_MS) {
            console.log(`🤖 Bỏ qua trả lời tự động của công cụ khác gửi ${customer}`);
            continue;
          }
          pauseBot(customer, Number(process.env.HUMAN_PAUSE_MINUTES || 60));
          console.log(`👤 Nhân viên đang trả lời ${customer} -> bot tạm dừng`);
        }
        continue;
      }

      const psid = event.sender?.id;
      if (!psid || !msg || isDuplicate(msg.mid)) continue;
      lastCustomerAt.set(psid, Date.now());

      let text = msg.text;
      if (!text && msg.attachments?.length) {
        const kinds = msg.attachments.map((a) => a.type).join(", ");
        text = `[Khách gửi ${kinds}, không kèm chữ]`;
      }
      if (!text) continue;

      enqueue(psid, () => processMessage(psid, text));
    }
  }
});

async function processMessage(psid, text) {
  if (isPaused(psid)) {
    console.log(`⏸  Bỏ qua ${psid} (nhân viên đang xử lý)`);
    return;
  }
  console.log(`💬 ${psid}: ${text}`);
  await sendTyping(psid, true);
  try {
    const { reply } = await handleMessage(psid, text);
    await sendText(psid, reply);
    console.log(`🤖 -> ${psid}: ${reply}`);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      console.error("[claude] quá giới hạn tốc độ:", err.message);
    } else if (err instanceof Anthropic.AuthenticationError) {
      console.error("[claude] API key sai hoặc thiếu!");
    } else if (err instanceof Anthropic.APIError) {
      console.error(`[claude] lỗi API ${err.status}:`, err.message);
    } else {
      console.error("[agent] lỗi:", err);
    }
    await sendText(psid, "Dạ hệ thống đang bận chút xíu, anh/chị đợi em vài phút nhé ạ 🙏");
  } finally {
    await sendTyping(psid, false);
  }
}

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`🚀 Server chạy tại http://localhost:${port}`));

// Render gói miễn phí cho server "ngủ" sau 15 phút không có truy cập.
// Tự gọi vào địa chỉ công khai mỗi 10 phút để bot luôn thức, trả lời khách ngay.
const PUBLIC_URL = process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL;
if (PUBLIC_URL) {
  setInterval(() => {
    fetch(`${PUBLIC_URL}/`).catch((err) => console.warn("[keep-alive] lỗi:", err.message));
  }, 10 * 60 * 1000);
  console.log(`⏰ Giữ thức: tự ping ${PUBLIC_URL} mỗi 10 phút`);
}
