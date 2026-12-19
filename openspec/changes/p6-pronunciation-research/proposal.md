# Proposal

## Why

PHASE-6 §10 (mốc 6.8, §9: 20–32 giờ, timebox nghiên cứu) tách riêng việc đánh giá phát âm: MVP chỉ chấm nội dung từ transcript, không có điểm âm vị. Muốn phản hồi thật về âm /b/, /f/, /p/, /s/ hay cụm số nhiều thì cần mô hình âm học. Kế hoạch chọn Kaldi GOP (Goodness of Pronunciation) với recipe SpeechOcean762 làm điểm xuất phát. Corpus này có người nói không bản ngữ, một nửa là trẻ em, tiếng mẹ đẻ Mandarin, nên kết quả trên đó không chứng minh được độ chính xác cho trẻ em Việt Nam. Bản kế hoạch ghi rõ không dùng xác suất Whisper làm điểm phát âm (§2.1) và không hiện điểm phần trăm minh họa như số thật (§10.2).

Change 9/9. Không phải điều kiện phát hành MVP. Bắt đầu được sau khi `p6-verification-pilot` có số benchmark MVP (§9: phụ thuộc "MVP benchmark"). Nó chỉ tạo bằng chứng nghiên cứu. Không có code nào vào `src/` hay `dist/` nếu chưa có quyết định mới của chủ dự án.

## What Changes

- R1: kiểm licence (Kaldi Apache-2.0, SpeechOcean762 CC BY 4.0, mọi model đã huấn luyện sẵn được dùng) và tái tạo recipe GOP SpeechOcean762 trên máy phát triển (Docker, phiên bản/commit ghim). Ghi máy, thời gian, số đo và chốt chạy được trên thiết bị nào.
- R2: chọn bộ từ cố định trong P5B, P5M và một tập con PW; lập lexicon âm vị với các biến thể en-GB/en-US hợp lệ (nguồn: từ điển phát âm có licence rõ, người duyệt). Forced alignment chỉ dùng với từ mục tiêu đã biết và audio có từ đó.
- R3 (thủ công): mẫu giọng thật có gán nhãn của người nghe có năng lực, có trẻ em và người lớn đối chứng, không lấy giọng TTS làm chuẩn. Đo false mispronunciation, precision, độ lệch giữa nhóm giọng và theo chất lượng âm thanh, trên tập held-out.
- R4: thử tài nguyên và đường tích hợp. Nếu chạy được trong trình duyệt bằng model tương thích ONNX và xử lý âm vị cục bộ thì làm một prototype giới hạn trong `research/pronunciation/` (trang dev, không vào build). Nếu cần Python/Kaldi service thì viết đề xuất chạy trên máy tính trong mạng gia đình, kèm thiết kế xác thực, HTTPS và privacy. Không đưa backend mới vào MVP.
- Kết quả: `research/pronunciation/report.md` (cách tái tạo, số đo held-out, độ khả thi trên thiết bị, danh sách âm đã kiểm chứng, khuyến nghị), cùng một cập nhật cho PHASE-6 (quyết định có mở tính năng Experimental hay không).
- Chính sách trong app: dòng "Pronunciation assessment · Planned research" của Setup vẫn giữ như design (U13). Không có công tắc Experimental cho tới khi có bằng chứng đủ và phụ huynh chủ động bật. Thẻ phát âm vẫn dùng nghe mẫu, nghe lại giọng mình và Parent check.

## Capabilities

### New Capabilities
- `pronunciation-research`: ranh giới giữa nghiên cứu phát âm và release, tiêu chí bằng chứng để có thể mở tính năng Experimental.

### Modified Capabilities
- (không)

## Impact

- Thư mục mới `research/pronunciation/` (script, lexicon, report). Không nằm trong `src/`, `tsconfig`, `vite build` hay `asset-manifest`. Âm thanh của bé không được commit (`research/pronunciation/data/` nằm trong gitignore).
- `.gitignore` (`research/pronunciation/data/`, `research/pronunciation/work/`).
- `docs/PHASE-6.md` chỉ được cập nhật ở máy của chủ dự án (docs/ không được commit). Quyết định được ghi vào `report.md` và design.md của change này.
- Không đổi app, không đổi CLAUDE.md, trừ khi R1–R4 dẫn tới một change mới.
