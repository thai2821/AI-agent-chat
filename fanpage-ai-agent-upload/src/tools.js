// Các "công cụ" AI được phép tự gọi. Thêm công cụ mới: khai báo trong TOOLS + viết hàm trong HANDLERS.
import { addLead, findOrders, pauseBot } from "./store.js";
import { notifyStaff } from "./facebook.js";

export const TOOLS = [
  {
    name: "luu_thong_tin_khach",
    description:
      "Lưu đơn đặt hàng / thông tin khách tiềm năng khi khách đã cung cấp số điện thoại và muốn mua hoặc được tư vấn thêm. Chỉ gọi khi đã có số điện thoại.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        ten: { type: "string", description: "Tên khách" },
        so_dien_thoai: { type: "string", description: "Số điện thoại khách" },
        dia_chi: { type: "string", description: "Địa chỉ giao hàng, để trống nếu chưa có" },
        san_pham: { type: "string", description: "Sản phẩm và số lượng khách muốn mua" },
        ghi_chu: { type: "string", description: "Ghi chú thêm, để trống nếu không có" },
      },
      required: ["ten", "so_dien_thoai", "dia_chi", "san_pham", "ghi_chu"],
      additionalProperties: false,
    },
  },
  {
    name: "kiem_tra_don_hang",
    description: "Tra cứu tình trạng đơn hàng theo mã đơn hoặc số điện thoại khách.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        ma_don_hoac_sdt: { type: "string", description: "Mã đơn hàng hoặc số điện thoại" },
      },
      required: ["ma_don_hoac_sdt"],
      additionalProperties: false,
    },
  },
  {
    name: "chuyen_nhan_vien",
    description:
      "Chuyển cuộc trò chuyện cho nhân viên thật. Dùng khi khách phàn nàn, đòi gặp người thật, hỏi điều không có trong kiến thức cửa hàng, hoặc đơn hàng có vấn đề. Sau khi gọi, bot sẽ ngừng trả lời khách này một thời gian.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        ly_do: { type: "string", description: "Tóm tắt ngắn vấn đề của khách để nhân viên nắm" },
      },
      required: ["ly_do"],
      additionalProperties: false,
    },
  },
];

const HANDLERS = {
  async luu_thong_tin_khach(input, ctx) {
    const lead = { psid: ctx.psid, ...input };
    addLead(lead);
    if (process.env.LEADS_WEBHOOK_URL) {
      fetch(process.env.LEADS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      }).catch((err) => console.error("[leads webhook] lỗi:", err.message));
    }
    await notifyStaff(
      `🛒 Khách mới từ Fanpage\nTên: ${input.ten}\nSĐT: ${input.so_dien_thoai}\nĐịa chỉ: ${input.dia_chi}\nSản phẩm: ${input.san_pham}\nGhi chú: ${input.ghi_chu}`,
    );
    return "Đã lưu thông tin khách thành công. Nhân viên sẽ gọi xác nhận đơn.";
  },

  async kiem_tra_don_hang(input) {
    const orders = findOrders(input.ma_don_hoac_sdt);
    if (orders.length === 0) return "Không tìm thấy đơn hàng nào với thông tin này.";
    return JSON.stringify(orders);
  },

  async chuyen_nhan_vien(input, ctx) {
    ctx.handoff = true;
    pauseBot(ctx.psid, Number(process.env.HUMAN_PAUSE_MINUTES || 60));
    await notifyStaff(
      `🙋 Khách cần nhân viên hỗ trợ (PSID ${ctx.psid})\nLý do: ${input.ly_do}\n→ Vào hộp thư Fanpage để trả lời.`,
    );
    return "Đã báo nhân viên. Hãy nói với khách là nhân viên sẽ liên hệ sớm (trong giờ làm việc).";
  },
};

export async function runTool(name, input, ctx) {
  const handler = HANDLERS[name];
  if (!handler) return { content: `Công cụ ${name} không tồn tại`, is_error: true };
  try {
    return { content: await handler(input, ctx) };
  } catch (err) {
    console.error(`[tool ${name}] lỗi:`, err);
    return { content: `Lỗi khi chạy công cụ: ${err.message}`, is_error: true };
  }
}
