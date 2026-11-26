// Bộ não của chatbot: gọi Claude, cho Claude tự dùng công cụ, trả về câu trả lời.
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { TOOLS, runTool } from "./tools.js";
import { getConversation, saveConversation } from "./store.js";

const client = new Anthropic(); // đọc ANTHROPIC_API_KEY từ biến môi trường

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const EFFORT = process.env.CLAUDE_EFFORT || "low";
const MAX_TOOL_ROUNDS = 5;

// Khi bộ lọc an toàn của model chính từ chối (hiếm), API tự chạy lại trên model dự phòng.
// Haiku không có tính năng này nên chỉ bật cho Opus/Sonnet/Fable.
const USE_FALLBACK = !MODEL.includes("haiku");

// System prompt được dựng MỘT LẦN lúc khởi động -> giữ nguyên từng byte để prompt caching hoạt động
// (phần kiến thức lặp lại ở mọi tin nhắn sẽ được tính giá rẻ hơn nhiều).
const SYSTEM_PROMPT = fs
  .readFileSync("knowledge/prompt.md", "utf8")
  .replace("{{TEN_SHOP}}", process.env.SHOP_NAME || "cửa hàng")
  .replace("{{KIEN_THUC}}", fs.readFileSync("knowledge/shop.md", "utf8"));

/**
 * Xử lý 1 tin nhắn của khách, trả về { reply, handoff }.
 * @param {string} psid  ID của khách trên Page (Facebook cung cấp)
 * @param {string} text  Nội dung khách nhắn
 */
export async function handleMessage(psid, text) {
  const conv = getConversation(psid);
  const ctx = { psid, handoff: false };

  // Lịch sử chỉ được NỐI THÊM, không sửa tin cũ (yêu cầu của model đời mới).
  conv.messages.push({ role: "user", content: text });

  let reply = "";
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages: conv.messages,
      output_config: { effort: EFFORT },
      cache_control: { type: "ephemeral" },
      ...(USE_FALLBACK
        ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }
        : {}),
    });

    // Lưu NGUYÊN VẸN nội dung trả về (kể cả block thinking/fallback) vào lịch sử.
    conv.messages.push({ role: "assistant", content: response.content });

    if (response.stop_reason === "refusal") {
      console.warn("[agent] model từ chối:", response.stop_details?.category);
      reply = "Dạ câu này em xin phép chuyển nhân viên hỗ trợ anh/chị ạ.";
      await runTool("chuyen_nhan_vien", { ly_do: "Câu hỏi bot không xử lý được" }, ctx);
      break;
    }

    const textOut = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    if (textOut) reply = textOut;

    if (response.stop_reason === "pause_turn") continue;
    if (response.stop_reason !== "tool_use") break;

    // Chạy tất cả công cụ Claude yêu cầu, trả kết quả trong MỘT tin nhắn user.
    const toolUses = response.content.filter((b) => b.type === "tool_use");
    const results = [];
    for (const tu of toolUses) {
      const r = await runTool(tu.name, tu.input, ctx);
      results.push({ type: "tool_result", tool_use_id: tu.id, ...r });
    }
    conv.messages.push({ role: "user", content: results });
  }

  saveConversation(psid);
  return {
    reply: reply || "Dạ anh/chị chờ em một chút để em kiểm tra lại nhé ạ.",
    handoff: ctx.handoff,
  };
}
