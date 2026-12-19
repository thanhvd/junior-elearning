# Proposal

## Why

Transcript thôi chưa phải nhận xét. PHASE-6 §4 và §6 yêu cầu mỗi item Speaking trỏ tới một rubric có phiên bản, được duyệt, dựng từ dữ liệu nguồn (không bịa sự thật, không suy đáp án từ tên tệp hay từ ASR), và một bộ chấm thuần quyết định `verified / partial / retry / uncertain / parent-required / technical-error / skipped` với chính sách bỏ phiếu trắng thận trọng (§6.1 bước 1–5, §6.2). CLAUDE.md đòi đáp án suy ra được từ dữ liệu, đúng một khóa hoặc danh sách đáp án chấp nhận, kiểm schema + trùng khi build, thiếu loại → build lỗi. Mốc 6.4 (§9): bank rubric có phiên bản, bộ chấm thuần, báo cáo đủ 320 baseline; ca B01–B15.

Change 5/9. Phụ thuộc `p6-inventory-compat` (inventory, kiểu) và `p6-model-spike` (transcript fixture từ harness). Ước lượng 14–22 giờ (§9).

## What Changes

- **Rubric**: kiểu `SpeakingRubric` + `RubricCriteria` là union phân biệt theo 9 kind của §4.2 (`exact-concept`, `number`, `closed-polarity`, `personal-pattern`, `ordered-slots`, `concept-set`, `picture-facts`, `role-turn`, `manual-context`), mức `auto / language-only / manual`, trạng thái `draft / approved`. Dựng **tự động và xác định** từ bank (`speaking.json`, `science.json`) cho 319 item; tệp phủ `src/content/speaking-rubrics.json` chỉ chứa phần cần người duyệt (alias, câu tương đương, nhóm khái niệm Science, phân loại manual, người duyệt), mỗi mục có `sourceRef`.
- **Kiểm tra khi build** (`checkContent`): thiếu/trùng id, criteria sai kind, `sourceRef`/canonical treo, sự thật riêng của bé, rubric `draft` mà `auto` → build lỗi; mọi item inventory có phân loại.
- **Chuẩn hoá có kiểm soát** `normalize.ts` (§6.1 bước 1) và **bộ chấm thuần** `evaluate.ts` (bước 2–5: ranh giới token, ưu tiên cụm dài, phủ định, vai/slot/thứ tự, đếm khái niệm khác nhau, sự kiện tranh, lượt hội thoại; content và grammar tách riêng) + **policy guard** `policy.ts` (cohort model+rubric+thiết bị; trước hiệu chỉnh → uncertain; wrong candidate chưa đủ chứng cứ → uncertain) + **catalog lời phản hồi** English `feedback.ts` (§3.4).
- **15 câu Science** theo §4.3 và các ví dụ §4.4 làm fixture nguyên văn; ca B01–B15.
- **Báo cáo phủ** `coverage.md` (sinh bằng test): itemId, deck, kind, mode, status, ví dụ đúng/sai, version, người duyệt; 15/15 PC, 207/207 PW; không item nào vừa thiếu vừa auto.
- **Đo trên transcript tổng hợp** của 6.1: false accept/reject theo họ câu, tách lỗi transcript và lỗi luật; `policy.json` `cohorts` mức `pilot` cho họ câu đóng đạt trên tập tổng hợp.

## Capabilities

### New Capabilities
- `speaking-rubrics`: rubric theo item, dựng từ dữ liệu nguồn, duyệt, phiên bản, kiểm khi build, báo cáo phủ.
- `answer-evaluation`: chuẩn hoá, bộ chấm thuần, thứ tự kết quả, chính sách bỏ phiếu trắng, catalog lời phản hồi.

### Modified Capabilities
- `content-catalog`: `checkContent` kiểm thêm rubric Speaking.

## Impact

- Mã mới: `src/speaking/assessment/rubrics.ts`, `normalize.ts`, `evaluate.ts`, `policy.ts`, `feedback.ts`, `src/content/speaking-rubrics.json`, test `src/speaking/assessment/*.test.ts`, `src/speaking/coverage.test.ts`; sửa `src/content/check.ts`, `src/speaking/policy.json`.
- Tài liệu: `coverage.md`, `review.md` (bảng duyệt) trong change.
- Không đổi nội dung bank, không đổi giao diện.
