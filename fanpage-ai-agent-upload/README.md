# Fanpage AI Agent (Messenger + Claude)

Chatbot AI tự trả lời tin nhắn Fanpage, tư vấn theo kiến thức shop, tự lưu đơn/khách tiềm năng, tra đơn hàng, và chuyển cho nhân viên khi cần.

```
Khách nhắn Fanpage → Facebook gửi webhook → server.js
   → agent.js gọi Claude (kèm prompt + kiến thức shop + lịch sử chat)
   → Claude tự gọi công cụ nếu cần (lưu đơn / tra đơn / chuyển nhân viên)
   → Gửi câu trả lời lại cho khách qua Send API
```

## Cấu trúc

| File | Vai trò |
|---|---|
| `knowledge/prompt.md` | Tính cách, quy tắc ứng xử của bot |
| `knowledge/shop.md` | **Kiến thức shop**: sản phẩm, giá, khuyến mãi, chính sách, FAQ. Sửa file này cho từng Fanpage |
| `src/server.js` | Nhận webhook Facebook, xếp hàng tin nhắn, tạm dừng bot khi nhân viên vào chat |
| `src/agent.js` | Gọi Claude + vòng lặp công cụ |
| `src/tools.js` | Các công cụ AI được dùng (thêm công cụ mới ở đây) |
| `src/facebook.js` | Gửi tin, hiệu ứng "đang gõ", xác thực chữ ký, báo Telegram |
| `src/store.js` | Lưu lịch sử chat, khách tiềm năng (`data/`) |
| `src/test-chat.js` | Chat thử trong terminal, không cần Facebook |

---

## Bước 1: Cài đặt và chạy thử trên máy (10 phút)

1. Cài **Node.js 20+** từ https://nodejs.org
2. Mở terminal trong thư mục này:
   ```powershell
   npm install
   copy .env.example .env
   ```
3. Mở `.env` và điền `ANTHROPIC_API_KEY` (tạo key tại https://platform.claude.com → API Keys).
4. Sửa `knowledge/shop.md` bằng thông tin thật của shop.
5. Chat thử:
   ```powershell
   npm run test-chat
   ```
   Thử các câu như: "shop có trà gì", "mua 2 hộp gừng sả", "đơn của tôi sđt 0901234567 tới đâu rồi", "tôi muốn gặp nhân viên".

Khi bot trả lời ổn rồi mới làm tiếp phần Facebook.

## Bước 2: Đưa server lên mạng (cần HTTPS)

Facebook chỉ gửi webhook tới địa chỉ HTTPS công khai.

- **Thử nhanh trên máy:** chạy `npm start`, rồi dùng [ngrok](https://ngrok.com): `ngrok http 3000` → lấy link `https://xxxx.ngrok-free.app`.
- **Chạy thật 24/7:** đưa code lên Render.com / Railway.app (miễn phí hoặc rẻ) hoặc VPS. Khai báo các biến trong `.env` ở mục Environment của dịch vụ. Lệnh chạy: `npm start`.

Kiểm tra: mở `https://<địa-chỉ-của-bạn>/` thấy "Fanpage AI agent đang chạy ✅".

## Bước 3: Tạo Meta App và kết nối Fanpage

1. Vào https://developers.facebook.com → **My Apps → Create App** → chọn loại **Business** (hoặc use case "Engage with customers on Messenger").
2. Trong App, thêm sản phẩm **Messenger**.
3. **Messenger → Cài đặt API (Messenger API Settings):**
   - **Tạo mã truy cập (Generate access tokens):** kết nối Fanpage → bấm *Generate* → copy vào `PAGE_ACCESS_TOKEN`.
   - **Cấu hình Webhook:**
     - Callback URL: `https://<địa-chỉ-của-bạn>/webhook`
     - Verify token: đúng chuỗi `VERIFY_TOKEN` trong `.env`
     - Bấm **Xác minh và lưu** (log server sẽ hiện "Webhook đã được Facebook xác minh").
   - **Đăng ký trường webhook** cho Page: `messages`, `messaging_postbacks`, `message_echoes`.
4. **Cài đặt → Cơ bản:** copy **App ID** vào `FB_APP_ID`, **App Secret** vào `APP_SECRET`.
5. Khởi động lại server sau khi sửa `.env`.

Giờ dùng **tài khoản admin của Page** nhắn tin vào Fanpage là bot trả lời.

## Bước 4: Mở cho tất cả khách (App Review)

Ở chế độ Development, bot **chỉ trả lời admin/developer/tester** của App. Để trả lời mọi khách:

1. Xác minh doanh nghiệp (Business Verification) trong Meta Business Suite nếu được yêu cầu.
2. **App Review → Permissions:** xin quyền `pages_messaging` (và `pages_manage_metadata`).
3. Quay video màn hình demo: khách nhắn → bot trả lời; mô tả cách dùng.
4. Có trang **Chính sách quyền riêng tư** (Privacy Policy URL) điền vào cài đặt App.
5. Sau khi được duyệt, chuyển App sang chế độ **Live**.

---

## Tính năng có sẵn

- **Trả lời theo kiến thức shop**, không bịa giá. Không có thông tin thì chuyển nhân viên.
- **Nhớ ngữ cảnh** từng khách (tự làm mới sau 24 giờ không nhắn).
- **Lưu đơn / khách tiềm năng** vào `data/leads.json`, có thể đẩy sang Google Sheets (`LEADS_WEBHOOK_URL`) và báo Telegram.
- **Tra cứu đơn hàng** từ `data/orders.json`. Thay hàm `findOrders` trong `store.js` bằng API phần mềm bán hàng của bạn (Sapo, Haravan, KiotViet…).
- **Chuyển nhân viên:** bot tự chuyển khi khách bực hoặc hỏi ngoài phạm vi. Khi **nhân viên tự trả lời trong hộp thư Page**, bot tự im lặng với khách đó `HUMAN_PAUSE_MINUTES` phút.
- An toàn: xác thực chữ ký webhook, chống xử lý tin trùng, xử lý tuần tự theo từng khách, tự cắt tin dài hơn 2000 ký tự.

## Chi phí và chọn model

Đổi `CLAUDE_MODEL` trong `.env`:

| Model | Khi nào dùng |
|---|---|
| `claude-opus-5-5` (mặc định) | Tư vấn phức tạp, cần thông minh nhất |
| `claude-sonnet-5-5` | Cân bằng chất lượng và chi phí |
| `claude-haiku-5-5` | Rẻ và nhanh nhất, đủ cho CSKH cơ bản và lượng tin lớn |

Kiến thức shop được **cache** (prompt caching), nên phần lặp lại ở mỗi tin nhắn được tính giá rẻ hơn nhiều. Xem giá hiện tại tại https://platform.claude.com/pricing.

## Lưu ý chính sách Facebook

- **Quy tắc 24 giờ:** chỉ được nhắn tự do trong 24h kể từ tin cuối của khách. Code này chỉ *trả lời*, không tự nhắn quảng cáo, nên an toàn.
- Không spam, không gửi nội dung vi phạm Tiêu chuẩn cộng đồng.
- **Không đưa file `.env` lên GitHub công khai** (đã có `.gitignore`).

## Dùng cho nhiều Fanpage (agency)

Cách đơn giản: mỗi Fanpage chạy một bản sao thư mục này với `.env` và `knowledge/` riêng. Khi số Page lớn, có thể nâng cấp thành 1 server đa Page (chọn token và kiến thức theo `entry.id` của Page).
