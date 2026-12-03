# Model Orchestration & Cost-Optimization Rules

## 🎯 Core Directive: Tiered Model Execution (Quy tắc Phân cấp Model Tiết kiệm Chi phí)

Khi xử lý các yêu cầu phát triển trong dự án này, hệ thống tuân thủ nghiêm ngặt nguyên tắc **Phân cấp Model (Model Tiering)** nhằm tối ưu chi phí và hiệu năng:

---

### 1. 🧠 Model Cao cấp (Expensive / High-Tier Models — Claude Sonnet, Gemini Pro, Thinking Models)
* **Phạm vi trách nhiệm:** **Chỉ Lập Kế Hoạch & Thiết Kế Kiến Trúc (Planning & Architecture Only)**.
* **Nhiệm vụ cụ thể:**
  - Tiếp nhận và phân tích sâu yêu cầu của người dùng.
  - Thiết kế kiến trúc giải pháp, rà soát logic hệ thống, phòng ngừa rủi ro và xung đột mã nguồn.
  - Lập Kế hoạch thực thi (Implementation Plan) chi tiết từng bước: chỉ rõ tên file, vị trí sửa đổi, các dependency và điều kiện kiểm thử.
  - Nghiệm thu, tổng hợp kết quả và phản hồi cho người dùng.
* ⛔ **Quy định nghiêm ngặt:** Không sử dụng model cao cấp đắt tiền để trực tiếp gõ mã nguồn dài, viết hàng loạt component, hoặc lặp lại các lệnh sửa file/terminal cơ bản khi có thể ủy quyền cho subagent.

---

### 2. ⚡ Model Tiết kiệm (Cost-Effective Models — Flash, Flash-Lite)
* **Phạm vi trách nhiệm:** **Thực thi Toàn bộ Mã nguồn & Kiểm thử (Execution & Implementation)**.
* **Nhiệm vụ cụ thể:**
  - Sau khi Model cao cấp hoàn thành bản Kế hoạch (Plan), công việc thực thi phải được bàn giao cho Subagent.
  - Gọi công cụ `invoke_subagent` với:
    - `Model: 'flash'` cho các tác vụ viết code component, xử lý logic, refactor file, tích hợp API.
    - `Model: 'flash_lite'` cho các tác vụ đọc/tra cứu file, chạy lệnh terminal (`run_command`), kiểm tra cú pháp, sửa đổi nhỏ (CSS, config).
  - Subagent `flash` tự chạy `npm run build` hoặc test để xác nhận mã nguồn không có lỗi trước khi báo cáo hoàn thành.

---

### 3. 🔄 Quy trình chuẩn 3 bước (Standard 3-Step Workflow)

```
[User Request]
      │
      ▼
┌────────────────────────────────────────────────────────┐
│  BƯỚC 1: ARCHITECT / PLANNER (Model Cao Cấp)           │
│  - Phân tích yêu cầu                                   │
│  - Thiết kế kiến trúc & Viết Actionable Plan           │
└──────────────────────────┬─────────────────────────────┘
                           │ invoke_subagent(Model: 'flash' / 'flash_lite')
                           ▼
┌────────────────────────────────────────────────────────┐
│  BƯỚC 2: BUILDER / WORKER (Model Flash / Flash-Lite)   │
│  - Thực thi code: write_file, edit_file                │
│  - Chạy lệnh test & build: npm run build               │
│  - Fix lỗi phát sinh & Báo cáo kết quả                 │
└──────────────────────────┬─────────────────────────────┘
                           │ Trả kết quả về Parent Agent
                           ▼
┌────────────────────────────────────────────────────────┐
│  BƯỚC 3: REVIEW & RESPONSE (Model Cao Cấp)             │
│  - Nghiệm thu nhanh kết quả                            │
│  - Báo cáo súc tích cho người dùng                     │
│  - Xin phép người dùng trước khi thực hiện git push    │
└────────────────────────────────────────────────────────┘
```

---

### 4. 🛑 Quy tắc An toàn Git (Git Push Protocol)
* **Tuyệt đối KHÔNG tự ý chạy lệnh `git push`**: Mọi thay đổi mã nguồn phải được build và kiểm thử chạy trơn tru ở môi trường Local (`http://localhost:5173`) trước.
* **Quyền kiểm soát thuộc về người dùng:** Chỉ khi người dùng kiểm tra xong ở local và đồng ý/yêu cầu thì mới được phép thực hiện thao tác đẩy code (`git push`) lên remote repository.

---

### 5. 📝 Quy tắc Đồng bộ Tài liệu Markdown (Documentation Sync Protocol)
* **BẮT BUỘC cập nhật file `.md` mỗi lần thay đổi code:** Bất cứ khi nào thêm, sửa hoặc xóa tính năng, luồng nghiệp vụ, giao diện/design system, cấu trúc thư mục, hoặc lệnh chạy/kiểm thử trong dự án, **phải cập nhật đồng bộ các file `.md` mô tả liên quan trước khi báo hoàn thành hoặc commit**:
  - `README.md`: cập nhật tính năng mới, luồng hoạt động chính, cấu trúc thư mục và lệnh chạy/kiểm thử.
  - `design-system/vocab-master/MASTER.md`: cập nhật khi thay đổi token màu, typography, layout, responsive breakpoints hoặc pattern giao diện.
  - `FIREBASE_SETUP.md`: cập nhật nếu thay đổi cấu hình Firebase Auth, Firestore rules hoặc biến môi trường `.env`.
* **Xóa nội dung lỗi thời, chống rác tài liệu:** Khi cập nhật file `.md`, bắt buộc **xóa bỏ hoặc thay thế trực tiếp** các đoạn mô tả tính năng, file, token hoặc hướng dẫn cũ đã lỗi thời/bị gỡ bỏ — tuyệt đối không nối thêm bừa bãi khiến file ngày càng dài và chứa thông tin cũ.
* **Trung thực với mã nguồn thực tế:** Chỉ mô tả hành vi, tên file, biểu tượng và lệnh kiểm tra khớp đúng với code hiện tại — tuyệt đối không ghi tính năng chưa làm hoặc đã gỡ bỏ.

---

### 6. 🧩 Quy trình Áp dụng Agent Skills cho Feature Mới (`.agents/skills/`)
Khi phát triển tính năng mới hoặc refactor giao diện/code React, bắt buộc tham chiếu đúng các skill đã cài đặt trong `.agents/skills/`:
* **Code & Hiệu năng:** `.agents/skills/vercel-react-best-practices/SKILL.md` + `.agents/skills/vercel-composition-patterns/SKILL.md`
* **Giao diện:** `.agents/skills/frontend-design/SKILL.md` kết hợp `.agents/skills/ui-ux-pro-max/SKILL.md` và đặc tả `design-system/vocab-master/MASTER.md` *(dự án dùng **Ant Design v6**, không dùng `shadcn/ui` trừ khi chuyển bộ UI sau này)*
* **Kiểm tra chéo trước commit / PR:** `.agents/skills/web-design-guidelines/SKILL.md` (rá soát accessibility, focus states, UX trước khi chốt bàn giao)
