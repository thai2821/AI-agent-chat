// Cài webhook cho App và gắn App vào Page, dùng thông tin trong .env.
// Chạy: npm run cai-webhook -- https://dia-chi-server-cua-ban
// (Chạy lại mỗi khi địa chỉ server thay đổi, ví dụ link cloudflared mới.)
import "dotenv/config";

const G = `https://graph.facebook.com/${process.env.GRAPH_VERSION || "v23.0"}`;
const { FB_APP_ID, APP_SECRET, PAGE_ACCESS_TOKEN, VERIFY_TOKEN } = process.env;
const base = (process.argv[2] || "").replace(/\/+$/, "");
const FIELDS = "messages,messaging_postbacks,message_echoes";

if (!base.startsWith("https://") || !FB_APP_ID || !APP_SECRET || !PAGE_ACCESS_TOKEN || !VERIFY_TOKEN) {
  console.log("Cách chạy: npm run cai-webhook -- https://dia-chi-server  (cần đủ FB_APP_ID, APP_SECRET, PAGE_ACCESS_TOKEN, VERIFY_TOKEN trong .env)");
  process.exit(1);
}

async function post(url, params) {
  const res = await (await fetch(url, { method: "POST", body: new URLSearchParams(params) })).json();
  if (res.error) throw new Error(res.error.message);
  return res;
}

try {
  // 1) Đăng ký webhook cho App (Facebook sẽ gọi GET /webhook để xác minh ngay lúc này)
  await post(`${G}/${FB_APP_ID}/subscriptions`, {
    object: "page",
    callback_url: `${base}/webhook`,
    verify_token: VERIFY_TOKEN,
    fields: FIELDS,
    include_values: "true",
    access_token: `${FB_APP_ID}|${APP_SECRET}`,
  });
  console.log(`✅ Webhook App -> ${base}/webhook`);

  // 2) Gắn App vào Page để Page gửi tin nhắn về webhook
  await post(`${G}/me/subscribed_apps`, { subscribed_fields: FIELDS, access_token: PAGE_ACCESS_TOKEN });
  const s = await (await fetch(`${G}/me/subscribed_apps?access_token=${PAGE_ACCESS_TOKEN}`)).json();
  console.log("✅ App gắn với Page:", s.data.map((a) => `${a.name} [${a.subscribed_fields.join(", ")}]`).join("; "));
} catch (err) {
  console.error("❌ Lỗi:", err.message);
}
