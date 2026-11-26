# Hồ sơ xin duyệt App (App Review) – FANPAGE AI CHAT

Mục tiêu: xin quyền **pages_messaging** ở mức **Advanced Access** để bot trả lời được MỌI khách, không chỉ admin/tester.

> ⚠️ Điều kiện bắt buộc trước khi nộp: **bot phải chạy 24/7 ở địa chỉ cố định**.
> Người duyệt của Meta sẽ nhắn thử vào Fanpage trong vài ngày. Nếu lúc đó máy tắt hoặc link cloudflared đã đổi → bị từ chối.

---

## Bước 0 – Chuẩn bị
- [ ] Bot đã chạy 24/7 (Render/VPS) với địa chỉ cố định, ví dụ `https://tam-an-bot.onrender.com`
- [ ] Mở thử được: `<địa-chỉ>/privacy` và `<địa-chỉ>/xoa-du-lieu`
- [ ] Đã chạy lại: `npm run cai-webhook -- <địa-chỉ>`
- [ ] Đã xác minh doanh nghiệp (Business Verification) trong Meta Business Suite → Cài đặt doanh nghiệp → Trung tâm bảo mật. Cần giấy phép kinh doanh / hoá đơn có tên + địa chỉ doanh nghiệp.

## Bước 1 – App Settings → Basic (Cài đặt → Cơ bản)
| Ô | Điền |
|---|---|
| Display name | FANPAGE AI CHAT (hoặc Tâm An Home & Care Assistant) |
| App icon | Logo shop, ảnh vuông 1024×1024 |
| Privacy Policy URL | `<địa-chỉ>/privacy` |
| User data deletion | Chọn "Data deletion instructions URL" → `<địa-chỉ>/xoa-du-lieu` |
| Category | Business and Pages (hoặc Shopping) |
| Contact email | email của bạn |

Bấm **Save changes**.

## Bước 2 – App Review → Permissions and Features
Bấm **Request advanced access** cho:
- `pages_messaging` (bắt buộc)
- `pages_manage_metadata` (để gắn webhook vào Page)

Mỗi quyền sẽ hỏi "How will your app use this permission?" → dán đoạn tiếng Anh dưới đây.

### pages_messaging – mô tả cách dùng
```
Our app is an AI customer-service assistant for our own Facebook Page "Tâm An Home & Care", a Vietnamese shop selling home-care products (rove beetle repellent spray, termite spray) and a grey-coverage hair shampoo.

When a customer sends a message to the Page, Messenger delivers it to our webhook. The app generates a reply about product information, prices, shipping and ordering, and sends it back with the Send API using messaging_type RESPONSE, within the 24-hour standard messaging window. The app never sends promotional or unsolicited messages.

If the customer asks for a human, complains, or asks something outside our product knowledge, the app stops replying and notifies our staff, who continue the conversation in the Page inbox. When a staff member replies from the Page inbox, the bot automatically pauses for that customer.

This permission is required so customers who message our Page receive immediate answers 24/7.
```

### pages_manage_metadata – mô tả cách dùng
```
We use pages_manage_metadata only to subscribe our app to our own Page's webhooks (messages, messaging_postbacks, message_echoes) via the /{page-id}/subscribed_apps endpoint, so incoming customer messages are delivered to our customer-service assistant. We do not modify any other Page settings.
```

### Hướng dẫn test cho người duyệt (Step-by-step instructions)
```
1. Open Messenger and send a message to the Facebook Page "Tâm An Home & Care" (Page ID 1416458954887578), for example: "Xin chào, xịt kiến ba khoang giá bao nhiêu?" (Hello, how much is the rove beetle repellent spray?).
2. Within about 10 seconds the assistant replies with product information and prices.
3. Send "Tôi muốn gặp nhân viên" (I want to talk to a staff member). The assistant confirms that a staff member will take over and stops replying automatically.
4. Privacy policy: <địa-chỉ>/privacy  — Data deletion: <địa-chỉ>/xoa-du-lieu
The assistant replies in Vietnamese because our customers are Vietnamese.
```

## Bước 3 – Quay video màn hình (screencast) 1–2 phút
Meta bắt buộc có video cho mỗi quyền. Quay bằng điện thoại hoặc máy tính, **có phụ đề/chú thích tiếng Anh**:
1. (Chú thích: "Customer sends a message to our Page") Mở Messenger bằng 1 tài khoản (admin/tester), nhắn: "Xịt kiến ba khoang giá bao nhiêu?"
2. (Chú thích: "The AI assistant replies automatically via Send API") Quay câu trả lời của bot.
3. Nhắn: "Tôi muốn gặp nhân viên" → quay bot xác nhận chuyển nhân viên.
4. (Chú thích: "Staff continues in the Page inbox") Mở Meta Business Suite → Hộp thư, cho thấy tin nhắn và nhân viên trả lời.
5. (Chú thích: "Webhook subscription for our Page") Mở App → Messenger → Cài đặt API, cho thấy Page đã gắn webhook.

## Bước 4 – Gửi duyệt
- Kéo xuống cuối trang App Review → **Submit for review**.
- Thời gian duyệt thường vài ngày đến 1–2 tuần. Nếu bị từ chối, Meta ghi lý do → gửi lại cho tôi để sửa.

## Bước 5 – Sau khi được duyệt
- [ ] Chuyển App sang chế độ **Live** (công tắc trên cùng trang App).
- [ ] **Tắt trả lời tự động cũ** của Page (Meta Business Suite → Hộp thư → Tự động hoá) để khách không nhận 2 câu trả lời.
- [ ] Nhắn thử bằng 1 tài khoản KHÔNG có vai trò trong App để chắc bot trả lời khách thật.
- [ ] Đổi lại App Secret, Claude API key (đã lộ trong chat), cập nhật `.env` trên server.
