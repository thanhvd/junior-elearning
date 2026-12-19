# Proposal

## Why

Phase 4 ("Garden Quest") cần một đề tổng hợp 7 chặng (73 ý tự chấm + 17 mục bố mẹ đánh giá = 90) tạo lại được từ seed, đủ dạng ở mỗi lượt và ưu tiên nội dung bé chưa gặp hoặc còn yếu (PHASE-4 §5, PLAN §3.2–3.3). Mọi thứ phía sau (chơi chặng, hàng đợi ôn, vườn, báo cáo) đều đọc bản chụp đề này, nên bộ sinh và bộ kiểm phải có trước và đạt 100 bộ đầu vào (mốc 4.1–4.2).

Change đầu tiên của Phase 4 (thứ tự: `p4-quest-generator` → `p4-quest-play` → `p4-review-queue` → `p4-garden-report`). Phụ thuộc Phase 1–3 đã archive. Ước lượng 16–21 giờ.

## What Changes

- Blueprint `mixed-v1` dạng JSON: 7 chặng, 24 nhóm, số ý mỗi ô (5, 5 / 4, 2, 3, 3, 3 / 3, 2, 3, 2, 2 / 3, 3 / 3, 2, 4, 7, 4, 4, 4, 2 / 8 / 9), nguồn của từng ô (task M1/M2, Science Mini Test, bài luyện Phase 3), 8 nhiệm vụ Try It Out và 9 thẻ Speaking.
- Bộ sinh thuần: nhận blueprint, ngân hàng hiện có, số thứ tự hành trình của hồ sơ, seed và chỉ mục bằng chứng đã chụp; trả về bản chụp đề (chỉ mã ý, mã ngữ cảnh, thứ tự đáp án ghép) hoặc lỗi nêu mã ô thiếu. Cùng đầu vào → cùng đề.
- Cặp nghe, cặp hỏi–đáp và tranh lớn theo lượt lẻ (Mock 1) / chẵn (Mock 2); gói nghe giữ nguyên; Science giữ 30 ý Mini Test; ưu tiên chưa gặp → yếu → gặp lâu nhất → thứ tự giả ngẫu nhiên theo seed.
- Dựng nội dung chơi được từ bản chụp (nhóm chấm được cho chặng 1–5, thẻ đánh giá cho chặng 6–7) bằng đúng kiểu nhóm/thẻ đã có, để chấm và màn chơi hiện tại dùng lại.
- Bộ kiểm đề: cấu trúc, nguồn, chống trùng, khóa, tài nguyên; kiểm blueprint chặn build; test 100 seed và các hồ sơ đặc biệt; cố ý bỏ MP3/khóa phải chặn tạo đề.
- Chỉ mục bằng chứng theo mã ý, tính lại từ mọi bản ghi đã nộp (đề, luyện tập, sau này là chặng quest): đã thử trực tiếp khi nào, kết quả mới nhất có yếu không.
- Dòng kết quả của bản ghi mới mang mã ý (`id`), để bằng chứng không phải đoán theo vị trí.
- Rà quyền riêng tư: Phase 4 không thêm tranh hay MP3 mới (chỉ dùng tài nguyên M1/M2/S/Phase 3 đã bundle), chỉ thêm JSON blueprint và chữ 8 nhiệm vụ; quyết định public + noindex giữ nguyên.

## Capabilities

### New Capabilities
- `quest-generator`: blueprint `mixed-v1`, sinh đề tái hiện được từ seed, quy tắc chọn và ưu tiên, bản chụp đề, dựng nội dung từ bản chụp, kiểm đề và kiểm blueprint chặn build.
- `item-evidence`: bằng chứng theo mã ý tính lại từ bản ghi đã nộp (đã thử trực tiếp, lần gần nhất, yếu hay không).

### Modified Capabilities
- `attempt-submission`: thêm yêu cầu mỗi dòng kết quả của bản ghi mới mang mã ý.

## Impact

- Mã: `src/content/quest.json` (mới), `src/quest.ts` + `src/quest.test.ts` (mới, bộ sinh thuần, dựng chặng, kiểm đề), `src/evidence.ts` + `src/evidence.test.ts` (mới), `src/content/check.ts` (kiểm blueprint), `src/content/content.test.ts` (gọi kiểm blueprint), `src/attempts.ts` (thêm `id` vào dòng), `src/content/types.ts` (kiểu blueprint/bản chụp, `id?` trên dòng).
- Không thêm phụ thuộc (PRNG vài dòng), không thêm khóa lưu trữ, chưa có màn hình mới (màn ở `p4-quest-play`).
- Ngoài phạm vi: lưu hành trình, màn bản đồ/chơi/nộp chặng (`p4-quest-play`), lịch ôn và hàng đợi (`p4-review-queue`), phần thưởng và báo cáo (`p4-garden-report`), biến thể E2/E3/E6/E7 và Science trang 2–16 trong đề, thao tác con trên web cho Try It Out.
