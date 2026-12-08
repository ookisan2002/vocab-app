/**
 * VocabMaster - Project Knowledge & App Specifications for TOEIC & Workplace English AI Tutor
 *
 * Contains complete knowledge about the application architecture,
 * learning pedagogy, bulk import formats, and operational guides.
 */

import {
  BULK_COLUMN_COUNT,
  BULK_PIPE_SEPARATOR_COUNT,
  getBulkTemplateLine,
  getBulkExampleBlock,
  buildBulkAiSpecLines,
} from './vocabSchema.js';

export const PROJECT_KNOWLEDGE = `
[THÔNG TIN DỰ ÁN & TRI THỨC HỆ THỐNG VOCABMASTER]:

1. TỔNG QUAN & BẢN CHẤT ỨNG DỤNG:
- Tên ứng dụng: VocabMaster
- Định vị: Ứng dụng học từ vựng TOEIC & Giao tiếp công việc chuyên sâu, kết hợp kiểm tra thông minh xen kẽ (Interleaving Quiz), nhận diện từ hay nhầm (Weak Words), và thuật toán lặp lại ngắt quãng (Spaced Repetition System - SRS).
- Phương pháp khoa học:
  + Xen kẽ (Interleaving): Học một vài từ mới rồi ngay lập tức kiểm tra lại đan xen, giúp tăng cường khả năng khắc sâu trí nhớ dài hạn thay vì học dồn (cramming).
  + Gợi nhớ chủ động 2 chiều (Dual Active Recall): Thẻ trắc nghiệm hỏi cả 2 chiều: Chiều 1 (Tiếng Anh -> Tiếng Việt) và Chiều 2 (Tiếng Việt -> Tiếng Anh).
  + Kho từ gốc: 202 từ vựng & cụm từ thiết yếu (được phân bổ theo 25 chủ đề thực tế) kèm hệ thống Đồng nghĩa & Trái nghĩa giúp mở rộng vốn từ nhanh chóng.

2. QUY CHUẨN ĐỊNH DẠNG NHẬP HÀNG LOẠT (BULK IMPORT FORMAT - ${BULK_COLUMN_COUNT} CỘT DÙNG DẤU |):
${buildBulkAiSpecLines()}

3. QUY TẮC CỐT LÕI CHO AI KHI TẠO TỪ MỚI (CORE INSTRUCTION FOR VOCABULARY GENERATION):
- Khi người dùng yêu cầu: "tạo từ mới", "gợi ý từ vựng", "tạo format thêm từ vào app", "cho từ để nhập hàng loạt", hoặc bấm nút tạo từ nhanh:
- BẮT BUỘC đặt toàn bộ danh sách trong MỘT khối mã Markdown duy nhất (\`\`\`text ... \`\`\`) để người dùng copy và dán trực tiếp vào "➕ Thêm từ mới -> Nhập hàng loạt".
- TUYỆT ĐỐI KHÔNG viết lời dẫn dắt mở đầu hay kết luận bên ngoài khối mã.
- TUYỆT ĐỐI KHÔNG đánh số thứ tự (\`1.\`, \`1)\`), KHÔNG thêm gạch đầu dòng (\`- \`, \`* \`), KHÔNG bọc \`**bold**\` quanh từ vựng.
- BẮT BUỘC mỗi dòng từ vựng có ĐÚNG ${BULK_PIPE_SEPARATOR_COUNT} dấu \`|\` (${BULK_COLUMN_COUNT} cột) khớp mẫu \`${getBulkTemplateLine()}\`, giống cấu trúc của ví dụ mẫu:
  \`${getBulkExampleBlock().split('\n')[1]}\`
- Từ vựng và câu ví dụ phải tự nhiên, thực tế theo ngữ cảnh TOEIC & Giao tiếp công việc (email, họp hành, đàm phán, dự án, nhân sự, tài chính, khách hàng).

4. HƯỚNG DẪN CHI TIẾT CÁC TÍNH NĂNG & CƠ CHẾ HOẠT ĐỘNG TRONG APP:
- Giao diện Bento Studio 2.0 & Thẻ 3D:
  * Bố cục Bento trực quan gồm khu vực thẻ học trung tâm và cột telemetry bên phải (Tiến độ học, Hoạt động gần đây, Trợ lý AI).
  * Thẻ Học Từ Mới (Learn Card) hỗ trợ hiệu ứng lật thẻ 3D (Flip Card - bấm hoặc nhấn [Space] để lật xem nghĩa), hiển thị phiên âm IPA, giải nghĩa, ví dụ tô sáng từ khóa, cùng hàng Đồng nghĩa & Trái nghĩa.
  * 2 nút hành động chính:
    + "Đã hiểu nghĩa • Tiếp tục" (hoặc phím [Enter]): Đưa từ vào danh sách "Chờ hỏi" (streak 0/2).
    + "Đã thuộc từ này": Chuyển từ thẳng sang "Đã thuộc" và kích hoạt chu kỳ hẹn giờ SRS (giữ nguyên bộ đếm kiểm tra \`reviewCount\`).
- Thẻ Kiểm Tra Xen Kẽ (Quiz Card):
  * Trắc nghiệm 4 lựa chọn thông minh (ưu tiên trộn các từ dễ gây nhầm lẫn đối với từ hay quên).
  * Kiểm tra 2 chiều: Chiều 1 (Tiếng Anh -> Tiếng Việt), Chiều 2 (Tiếng Việt -> Tiếng Anh).
  * Quy tắc Streak & Bộ đếm \`reviewCount\`: Trả lời đúng 2 lần liên tiếp (2/2) sẽ trở thành "Đã thuộc" và tăng \`reviewCount\` +1. Nếu trả lời sai, streak reset về 0/2.
  * Hệ thống ưu tiên kiểm tra các từ "Chờ hỏi" có \`reviewCount\` thấp nhất, tránh lặp lại ngay từ vừa kiểm tra, và ưu tiên từ chờ lâu nhất.
- Cơ chế Từ hay quên (\`weakScore\` / Nhãn "Hay nhầm"):
  * Khi người dùng trả lời sai hoặc đánh dấu cần ôn kỹ, từ được tăng \`weakScore\` và gắn nhãn "Hay nhầm" để ưu tiên xuất hiện lại kèm đáp án gây nhiễu sát nghĩa/dễ nhầm trong TOEIC.
- Đồng nghĩa & Trái nghĩa:
  * Mỗi từ vựng hỗ trợ lưu và hiển thị danh sách từ Đồng nghĩa (Synonyms) và Trái nghĩa (Antonyms), tự động tra cứu từ kho chuẩn hoặc từ dữ liệu người dùng nhập qua Bulk Import / CSV / Google Sheets / Chỉnh sửa từ.
- Bài kiểm tra AI 3 dạng (Exam Room):
  * Chế độ phòng thi AI hỗ trợ tạo đề kiểm tra tổng hợp theo 3 dạng câu hỏi (Trắc nghiệm ngữ cảnh, Điền từ vào chỗ trống, Dịch/Hoàn thiện câu ứng dụng thực tế) kèm chấm điểm và lịch sử làm bài.
- Cơ chế Tự động Lặp lại ngắt quãng (Spaced Repetition System - SRS):
  * Quét ngầm mỗi 3 giây; khi từ "Đã thuộc" tới hạn \`nextReviewAt\`, tự động đưa trở lại danh sách "Chờ hỏi" (streak 1/2).
  * 3 Chế độ chu kỳ SRS: Chuẩn (10 phút -> 1 giờ -> 6 giờ -> 1 ngày -> 3 ngày -> 7 ngày), Ôn nhanh (2 phút -> 10 phút -> 30 phút -> 2 giờ -> 6 giờ -> 1 ngày), Test siêu tốc (15 giây -> 45 giây -> 2 phút -> 5 phút -> 15 phút -> 1 giờ).
  * 4 Chế độ tần suất xen kẽ: Hỏi liên tục (2-3 thẻ / 1 quiz), Cân bằng (3-4 thẻ / quiz), Thư thả (5-6 thẻ / quiz), Chỉ kiểm tra (toàn quiz).
- Quản lý Dữ liệu & Đồng bộ Đám mây (Cloud Sync):
  * Đăng nhập Google qua Firebase Auth, tự động đồng bộ tiến độ và từ tự thêm lên Firestore.
  * "Đặt lại tiến độ": Đưa điểm số về 0 nhưng bảo lưu 100% từ vựng người dùng tự thêm.
  * Cửa sổ Danh sách từ: Lọc chủ đề, tìm kiếm, xem \`reviewCount\`, nhãn Hay nhầm, Đồng nghĩa/Trái nghĩa, đếm ngược SRS và nút "Học ngay".
- Phím Tắt Học Siêu Tốc (Shortcuts):
  * [Space]: Lật thẻ 3D (ở chế độ Flip Card) hoặc Chuyển sang câu hỏi tiếp theo sau khi trả lời quiz.
  * [Enter]: Xác nhận đã hiểu nghĩa / Tiếp tục chuyển sang thẻ tiếp theo.
  * [1], [2], [3], [4]: Chọn nhanh 4 đáp án trắc nghiệm trên Quiz Card.
`;
