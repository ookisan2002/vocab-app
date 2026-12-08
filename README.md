# VocabMaster Bento Studio 2.0

Ứng dụng luyện từ vựng tiếng Anh TOEIC & giao tiếp công việc trên nền **React 19 + Vite + Ant Design v6 + Zustand + Firebase + Gemini API**, tập trung vào ghi nhớ chủ động, phản xạ sử dụng trong ngữ cảnh công sở và lịch ôn tập giãn cách (SRS).

---

## Tính năng chính

### 1. Không gian học tập Bento Studio 2.0 & Thẻ lật 3D
- **Bố cục 3 vùng trên Desktop & Dock trên Mobile:**
  - **Left Rail (`.studio-rail`)**: chuyển giữa *Phòng học từ* / *Bài kiểm tra AI*, mở nhanh *AI Vocab Tutor*, *Kho từ vựng*, *Thêm từ mới*, đổi nền Sáng/Tối và đồng bộ tài khoản Google. Trên màn hình `<= 900px` tự chuyển thành top bar gọn + dock 4 nút dưới cùng.
  - **Center Focus Stage**: thanh toolbar lọc chủ đề/chế độ gọn + thẻ học 3D lật thật (`rotateY(180deg)` qua CSS Grid overlap) và thẻ trắc nghiệm Bento 2x2. Mặt sau thẻ học (`LearnCard`) và phản hồi sau khi chọn đáp án (`QuizCard`) tích hợp trực tiếp cụm **Đồng nghĩa / Trái nghĩa (`WordRelationsRow`)** ngay trong luồng học.
  - **Right Bento Telemetry Column**: vòng tròn tiến độ & 4 ô KPI (`Chưa học`, `Đang ôn`, `Đã kiểm tra`, `Thành thạo`), CTA mở nhanh *AI Tutor* (tự ẩn đáp án khi đang đố từ hoặc ở chế độ đoán từ), và feed *Hoạt động gần đây*.
- **Hai chế độ giao diện tương phản chuẩn WCAG AA:**
  - **Light Editorial Paper** (mặc định: `#F7F7F4` / `#FFFFFF` / `#0F766E` / `#B45309`) & **Dark Slate** (`#0D0F12` / `#15181E` / `#2DD4BF` / `#FBBF24`), kết hợp typography `Newsreader` + `Inter` + `Plus Jakarta Sans` + `JetBrains Mono`.
- **Thao tác an toàn trên Desktop & Mobile:** hỗ trợ phím tắt `[Space]` (lật thẻ / câu tiếp theo), `[Enter]` (tiếp tục), `[1–4]` (chọn đáp án quiz); đã loại bỏ thao tác vuốt cảm ứng trên vùng thẻ để tránh chuyển từ nhầm khi cuộn đọc.

### 2. Cơ chế Bộ đếm ưu tiên, Từ hay quên & Mẹo dễ nhầm TOEIC
- **Bộ đếm ưu tiên (`reviewCount` & `cycleChecks`):** hoàn thành đủ 2 lần kiểm tra đúng tăng `reviewCount + 1`. Hệ thống luôn ưu tiên hỏi các từ đang ôn có **Bộ đếm thấp nhất**, chống lặp lại ngay từ vừa hỏi (`lastQuizzedWordId`).
- **Tích hợp Từ hay quên (`wrongCount` & `weakScore`):**
  - Trả lời sai ở Quiz hoặc rớt câu ở Bài kiểm tra tăng `wrongCount + 1` và `weakScore + 2` (tối đa `6`); trả lời đúng giảm dần `weakScore`.
  - Trong cùng mức `reviewCount`, từ có `weakScore` cao được đẩy lên đầu hàng đợi (ở cả Quiz lẫn tùy chọn *"Ưu tiên bộ đếm thấp / Lâu chưa ôn"* của Phòng thi).
  - Đáp án nhiễu cho từ yếu được chọn ưu tiên từ từ cùng chủ đề / trùng gốc từ / nhóm dễ nhầm qua `selectSmartDistractors` (`src/utils/weakWords.js`).
  - Tự hiển thị nhãn **`Hay nhầm (N)`** / **`Hay quên (N)`** khi sai từ 2 lần trở lên khi còn `weakScore > 0`, kèm 1 dòng phân biệt cặp từ dễ nhầm TOEIC (như `affect / effect`, `confirm / conform`, `economic / economical`...) hoặc từ na ná ngay trong bộ từ của bạn.

### 3. Bài kiểm tra AI hướng khả năng sử dụng công sở (Split Exam Workspace)
- **Màn hình cấu hình 2 cột (`ExamSetup.jsx`):** chọn nguồn từ, chủ đề, số câu (`5 / 10 / 15`), giới hạn thời gian (`Không giới hạn / 5 / 10 / 15 phút`), bật/tắt **ẩn từ mục tiêu khi viết câu** (`activeRecallHideTarget`, mặc định bật) và 3 dạng bài tập:
  1. **Chọn cụm & ngữ cảnh TOEIC (`fill_blank`)**: chọn từ hợp nghĩa và đúng collocation.
  2. **Tự gõ điền vào câu (`typed_recall`)**: tự gõ từ đúng ngữ pháp/thì vào câu công sở (hỗ trợ biến thể `-s/-es/-ed/-ing/-ly` và gợi ý 2 nấc).
  3. **Viết câu tình huống công sở (`translate`)**: tự viết 1–2 câu phản hồi ngắn gọn trong công việc; mặc định ẩn từ mục tiêu để ép nhớ chủ động, có nút gợi ý chữ cái đầu -> hiện đủ từ.
- **Phòng thi chia đôi (`ExamRoom.jsx`):** cột trái cố định đồng hồ đếm ngược + ma trận đánh số câu hỏi/cắm cờ; cột phải tập trung đề bài & nhập đáp án.
- **Kết quả & Sửa sai tức thì (`ExamResult.jsx`):** chấm bằng Gemini API (hoặc bộ chấm/tạo đề Offline dự phòng khi chưa nhập key), hiển thị chẩn đoán `mistakeTag`, `collocationNote`, câu gợi ý dùng ngay nơi công sở, lưu tối đa 30 lịch sử thi (`examHistory`), đồng thời có nút **"Thực hành lại ngay N câu chưa vững"** cho các câu chưa đạt hoặc phải mở hết gợi ý.

### 4. AI Vocab Tutor Side-Drawer & Schema đồng bộ (SSOT)
- **Single Source of Truth (`src/data/vocabSchema.js`):** toàn bộ cấu trúc từ vựng (`VOCAB_FIELDS`: `word`, `phonetic`, `topic`, `vi`, `en`, `example`, `exampleVi`, `synonyms`, `antonyms`, `note`) được khai báo tập trung tại 1 hằng số duy nhất. Khi thêm/sửa trường trong schema, form nhập/sửa, parser, AI System Instruction và Quick Prompt tự động cập nhật đồng bộ theo cùng định dạng.
- **AI Vocab Tutor (`AiTutorModal.jsx`):** hiển thị dạng ngăn kéo trượt bên phải (`<Drawer placement="right">`) theo ngữ cảnh **TOEIC & Giao tiếp công việc**, hỗ trợ đa phiên chat, tìm kiếm đoạn chat, prompt gợi ý ngắn gọn (tự sinh format chuẩn từ `vocabSchema.js`) và nút **1-click `Nhập N từ`** ngay trên khối mã hợp lệ.
- **Kho từ & Nhập/Sửa từ:** tìm kiếm cả từ vựng, nghĩa Việt, **Đồng nghĩa / Trái nghĩa** lẫn **Chú thích** (`VocabListModal.jsx`); thêm/sửa từng từ qua component form dùng chung (`VocabFormFields.jsx` trong `AddWordModal.jsx` & `EditWordModal.jsx`). Tab nhập hàng loạt dùng `parseBulkVocabText` + bảng xem trước trực tiếp, hỗ trợ chuẩn **9 cột ngăn cách bởi `|`** (`từ | /IPA/ | nghĩa Việt | định nghĩa Anh | ví dụ | dịch ví dụ | đồng nghĩa | trái nghĩa | chú thích`) lẫn các bản ít cột/format cũ dùng `—`, cùng nhập CSV / Google Sheets (`parseSpreadsheetRows`).
- **Đồng bộ đám mây:** đăng nhập Google qua Firebase Auth để đồng bộ tiến độ, `reviewCount`, `weakScore`, từ tự thêm, cài đặt/lịch sử bài thi và lịch sử chat lên Firestore theo thời gian thực.

---

## Cấu trúc thư mục chính

```text
src/
├── App.jsx / App.css / main.jsx      # Bento Studio 2.0 shell, themes & AntD ConfigProvider
├── components/
│   ├── Header.jsx                    # Desktop left rail + Mobile header & bottom dock
│   ├── LearnCard.jsx / QuizCard.jsx  # Thẻ lật 3D & trắc nghiệm Bento 2x2
│   ├── WordRelationsRow.jsx          # Cụm pill Đồng nghĩa / Trái nghĩa (card, quiz, compact)
│   ├── WordNoteCallout.jsx           # Hộp hiển thị Chú thích / Ghi chú trên thẻ & quiz
│   ├── VocabFormFields.jsx           # Form nhập/sửa từ sinh động theo vocabSchema.js
│   ├── Dashboard.jsx / HistoryBar.jsx / FilterBar.jsx
│   ├── AiTutorModal.jsx              # Slide-over Right Drawer AI Tutor + nhập 1-click
│   ├── VocabListModal.jsx / AddWordModal.jsx / EditWordModal.jsx
│   └── Exam/                         # Split Exam Workspace (ExamPage, ExamSetup, ExamRoom, ExamResult, ExamHistory*)
├── hooks/                            # useAuth.js, useLearningEngine.js, useOverlayLock.js
├── services/                         # geminiService.js (AI Chat, Exam generator & usage grader)
├── store/                            # useStore.js (Zustand + localStorage + Firestore sync)
├── utils/                            # srs.js, weakWords.js, wordRelations.js, bulkVocabParser.js, overlayScrollLock.js, exampleHighlight.jsx, securityGuard.js
└── data/                             # defaultVocab.js, vocabSchema.js, projectKnowledge.js
design-system/vocab-master/MASTER.md  # Đặc tả Design System Bento Studio 2.0
.agents/skills/                       # Agent skills (ui-ux-pro-max, vercel-react-best-practices, vercel-composition-patterns, frontend-design, web-design-guidelines)
skills-lock.json                      # Lockfile các Agent skills của dự án
AGENTS.md / GEMINI.md                 # Quy trình model tiering, rule đồng bộ .md & áp dụng skill
FIREBASE_SETUP.md                     # Hướng dẫn cấu hình Firebase Auth & Firestore
```

---

## Cài đặt & Chạy Local

1. Cài dependencies:
   ```powershell
   npm install
   ```
2. *(Tùy chọn nếu bật đồng bộ Google/Firestore)* Cấu hình `.env.local` theo hướng dẫn trong [`FIREBASE_SETUP.md`](FIREBASE_SETUP.md).
3. Chạy môi trường dev:
   ```powershell
   npm run dev
   ```
   Mở `http://localhost:5173`.
4. Kiểm tra lint & build production:
   ```powershell
   npm run lint
   npm run build
   ```
