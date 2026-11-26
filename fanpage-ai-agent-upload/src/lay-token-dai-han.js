// Đổi token ngắn hạn (1–2 giờ, lấy từ Graph API Explorer) thành Page token KHÔNG HẾT HẠN.
// Cách dùng:
//   1. Điền FB_APP_ID và APP_SECRET vào .env
//   2. Dán token TÀI KHOẢN ngắn hạn (User token từ Graph API Explorer) vào dòng PAGE_ACCESS_TOKEN trong .env
//   3. Chạy:  npm run lay-token -- <PAGE_ID>
// Script tự ghi token dài hạn vào .env, không in token ra màn hình.
import "dotenv/config";
import fs from "node:fs";

const G = `https://graph.facebook.com/${process.env.GRAPH_VERSION || "v23.0"}`;
const { FB_APP_ID, APP_SECRET } = process.env;
// Ưu tiên User token lưu ở FB_USER_TOKEN; nếu không có thì dùng dòng PAGE_ACCESS_TOKEN.
const PAGE_ACCESS_TOKEN = process.env.FB_USER_TOKEN || process.env.PAGE_ACCESS_TOKEN;
const pageId = process.argv[2];

if (!FB_APP_ID || !APP_SECRET || !PAGE_ACCESS_TOKEN || !pageId) {
  console.log("Thiếu FB_APP_ID / APP_SECRET / PAGE_ACCESS_TOKEN trong .env, hoặc thiếu PAGE_ID.");
  console.log("Cách chạy: npm run lay-token -- 1416458954887578");
  process.exit(1);
}

const get = async (url) => {
  const res = await (await fetch(url)).json();
  if (res.error) throw new Error(res.error.message);
  return res;
};

try {
  // 1) Token ngắn hạn -> token tài khoản dài hạn (~60 ngày)
  const long = await get(
    `${G}/oauth/access_token?grant_type=fb_exchange_token&client_id=${FB_APP_ID}` +
      `&client_secret=${APP_SECRET}&fb_exchange_token=${PAGE_ACCESS_TOKEN}`,
  );
  // 2) Token tài khoản dài hạn -> Page token không hết hạn
  const acc = await get(`${G}/me/accounts?fields=id,name,access_token&access_token=${long.access_token}`);
  const page = acc.data.find((p) => p.id === pageId);
  if (!page) throw new Error("Tài khoản này không quản lý Page " + pageId);

  // 3) Kiểm tra hạn
  const appToken = `${FB_APP_ID}|${APP_SECRET}`;
  const dbg = await get(`${G}/debug_token?input_token=${page.access_token}&access_token=${appToken}`);
  const exp = dbg.data.expires_at;

  let env = fs.readFileSync(".env", "utf8");
  env = env.replace(/^PAGE_ACCESS_TOKEN=.*$/m, `PAGE_ACCESS_TOKEN=${page.access_token}`);
  fs.writeFileSync(".env", env);

  console.log(`✅ Đã ghi Page token dài hạn cho "${page.name}" vào .env`);
  console.log("   Hết hạn:", exp === 0 ? "KHÔNG hết hạn" : new Date(exp * 1000).toLocaleString("vi-VN"));
} catch (err) {
  console.error("❌ Lỗi:", err.message);
  console.error("   Nếu báo token hết hạn: lấy token mới trong Graph API Explorer rồi chạy lại ngay.");
}
