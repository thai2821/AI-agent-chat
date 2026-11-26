// Chạy thử tự động vài câu hỏi mẫu (không cần Facebook). Chạy: node src/test-auto.js
import "dotenv/config";
import { handleMessage } from "./agent.js";

const psid = "auto-test-" + Date.now();
const questions = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["Chào shop, shop bán gì vậy?", "Đơn sđt 0901234567 tới đâu rồi?"];

for (const q of questions) {
  console.log("Khách:", q);
  const t = Date.now();
  const { reply, handoff } = await handleMessage(psid, q);
  console.log(`Bot:   ${reply}${handoff ? "  [đã chuyển nhân viên]" : ""}  (${((Date.now() - t) / 1000).toFixed(1)}s)\n`);
}
