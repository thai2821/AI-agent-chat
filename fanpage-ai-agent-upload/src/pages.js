// Trang Chính sách quyền riêng tư + Hướng dẫn xoá dữ liệu (Meta bắt buộc khi xin duyệt App).
const SHOP = () => process.env.SHOP_NAME || "Cửa hàng";
const CONTACT = () => process.env.CONTACT_INFO || "qua tin nhắn Fanpage";

const layout = (title, body) => `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.6;color:#222}
h1{font-size:1.6em}h2{font-size:1.15em;margin-top:1.6em}</style></head><body>${body}</body></html>`;

export function privacyPage() {
  const s = SHOP();
  return layout(`Chính sách quyền riêng tư – ${s}`, `
<h1>Chính sách quyền riêng tư</h1>
<p>Áp dụng cho trợ lý tin nhắn tự động trên Fanpage <b>${s}</b>. Cập nhật: 26/11/2026.</p>

<h2>1. Thông tin chúng tôi thu thập</h2>
<p>Khi bạn nhắn tin cho Fanpage, chúng tôi nhận: mã định danh người dùng theo Trang (PSID) do Facebook cung cấp, nội dung tin nhắn bạn gửi, và các thông tin bạn tự cung cấp để đặt hàng (họ tên, số điện thoại, địa chỉ giao hàng, sản phẩm, số lượng).</p>

<h2>2. Mục đích sử dụng</h2>
<p>Trả lời câu hỏi về sản phẩm, tư vấn, tiếp nhận và giao đơn hàng, chăm sóc khách hàng. Chúng tôi không dùng dữ liệu của bạn cho mục đích khác và không bán dữ liệu cho bên thứ ba.</p>

<h2>3. Xử lý bởi bên thứ ba</h2>
<p>Nội dung tin nhắn được gửi tới dịch vụ trí tuệ nhân tạo (Anthropic – Claude API) để soạn câu trả lời, và được truyền qua nền tảng Meta (Facebook Messenger). Thông tin đơn hàng được chia sẻ với đơn vị vận chuyển để giao hàng.</p>

<h2>4. Lưu trữ</h2>
<p>Lịch sử trò chuyện với trợ lý tự động được lưu tối đa 24 giờ kể từ tin nhắn cuối để duy trì ngữ cảnh. Thông tin đơn hàng được lưu trong thời gian cần thiết để xử lý đơn và theo quy định pháp luật.</p>

<h2>5. Quyền của bạn</h2>
<p>Bạn có thể yêu cầu xem, sửa hoặc xoá dữ liệu của mình bất cứ lúc nào. Xem hướng dẫn tại <a href="/xoa-du-lieu">trang xoá dữ liệu</a>.</p>

<h2>6. Liên hệ</h2>
<p>${s} – ${CONTACT()}</p>`);
}

export function dataDeletionPage() {
  const s = SHOP();
  return layout(`Hướng dẫn xoá dữ liệu – ${s}`, `
<h1>Hướng dẫn yêu cầu xoá dữ liệu</h1>
<p>Để xoá toàn bộ dữ liệu trò chuyện và thông tin đặt hàng của bạn mà Fanpage <b>${s}</b> đang lưu:</p>
<ol>
<li>Nhắn tin cho Fanpage với nội dung: <b>"XOÁ DỮ LIỆU"</b>, hoặc liên hệ ${CONTACT()}.</li>
<li>Chúng tôi sẽ xoá dữ liệu trong vòng 7 ngày làm việc và nhắn xác nhận cho bạn.</li>
</ol>
<p>Bạn cũng có thể xoá cuộc trò chuyện ở phía mình trong ứng dụng Messenger bất cứ lúc nào.</p>`);
}
