// Chat thử với bot ngay trong terminal, KHÔNG cần Facebook. Chạy: npm run test-chat
import "dotenv/config";
import readline from "node:readline/promises";
import { handleMessage } from "./agent.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const psid = "test-" + Date.now();
console.log("Gõ tin nhắn như khách hàng (gõ 'thoat' để dừng)\n");

while (true) {
  const text = (await rl.question("Khách: ")).trim();
  if (!text) continue;
  if (text.toLowerCase() === "thoat") break;
  const { reply, handoff } = await handleMessage(psid, text);
  console.log(`Bot:   ${reply}${handoff ? "\n       [đã chuyển nhân viên]" : ""}\n`);
}
rl.close();
