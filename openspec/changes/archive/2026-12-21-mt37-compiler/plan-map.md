# Bản đồ plan → task

Mọi yêu cầu của `docs/PLAN-MOCK-TESTS-3-7.md` §3–§9 ánh xạ tới task (C = `mt37-compiler`, P3 = `mt37-pack3`, P47 = `mt37-packs-4-7`, R = `mt37-release`). "Thủ công" = task không tick được bởi agent. UI inventory chi tiết (U1–U22): `mt37-pack3/design.md`.

| Plan | Yêu cầu | Task |
|---|---|---|
| §1 | 5 bộ × (48 + 30 + 9), không tổng /87 | C 2.1, 3.4; P3 5.4; P47 2.3 |
| §1 ngoài phạm vi | Đề gốc, Quest mixed-v1 không đổi; không AI/backend/thu âm | C 1.2; P47 5.3; P3 6.1 (không micro) |
| §2 bất biến 1 | UI en-GB | P3 5.x (chữ U1–U22); P47 4.5 |
| §2 bất biến 2 | Câu đóng từ dữ liệu + template, không LLM lúc thi | C 3.x, 5.1 |
| §2 bất biến 3 | Gói nghe nguyên vẹn | P3 1.1–3.3; P47 1.x–2.x |
| §2 bất biến 4 | Ví dụ 0 điểm, không hint/TTS đáp án | C 3.1 (ví dụ ngoài ý chấm); P3 5.3 (E02 không hint) |
| §2 bất biến 5 | ID ổn định, attempt bất biến, không lưu bank/media | C 3.4; P3 4.1, 5.3 (E07); P47 4.4 |
| §2 bất biến 6 | Không publish docs/transcript/bank | C design D2; R 1.3, 3.8 |
| §3.1 | Ma trận English [5,5,8,5,5,5,5,5,5], 10/38, 40 phút | C 3.1–3.4; P3 2.1 |
| §3.1 | ≥1 Q/A, vị trí, action, is/are trong R3, R5–R7; R4 ≥2 short u/e | C 3.4 (luật ma trận nội dung); P3 2.2 |
| §3.1 | R1 4/4; R3/R7 2/3 hoặc 3/2 xen kẽ; R6 duy nhất | C 3.1, 3.2 |
| §3.1 | Ví dụ L1, L2, R2, R5, R6 | C 3.1–3.2 |
| §3.1 | Listening/R&W hiện riêng, quy đổi tham khảo | P3 5.5 (Results sẵn có) |
| §3.2 | Science [3,2,4,7,4,4,4,2], 9/11/10; chỉ vật liệu S xác nhận; C3 rõ hai thao tác | C 3.3; P3 1.3, 2.1 |
| §3.3 | 9 thẻ O1–O9, mức On my own/With help/Needs practice/Not assessed + Skipped; không mẫu trước; Coach chỉ luyện | C 3.3; P3 6.1–6.3 |
| §4.1 | 10 bundle nghe theo brief từng bộ; 6 người/7 tên; 6 vùng tô | P3 1.1–1.3, 3.2; P47 1.1–2.2 |
| §4.1 | Kịch bản liên kết fact; 2 giọng en-GB; 3–5 phút; mono 64–96 kbps; manifest | P3 3.1–3.3 |
| §4.1 | Fallback "Reused listening" | C quyết định 2; P47 D5, 2.4; R spec |
| §4.1 | Người lớn QA truy cập | P47 4.5; R 3.6 |
| §4.2 | R1/R2/R4 theo bảng, sàng lọc lộ đáp án, word id + asset xác nhận | C 1.1, 3.1, 3.4; P3 2.2 |
| §4.3 | R3/R5/R6/R7 theo ma trận, 5 ràng buộc biên soạn | C 3.2; P3 1.1, 2.2 |
| §4.4 | Phân bổ Science 5 bộ, A3 5 cây, C3 bend/twist, reuseReason | C 3.3; P3 1.3; P47 1.x–2.x |
| §4.5 | Phân bổ 45 thẻ, 15 PC một lần, O6 "Look and describe." | C 3.3; P47 2.3 |
| §5.1 | Luồng nguồn → bank + registry → blueprint → generator → review → JSON → validate | C 2.x–4.x |
| §5.1 | Thư mục/tệp đề xuất, ID chuẩn, asset theo version | C D2, D4; P3 4.1 |
| §5.2 | Schema authoring (itemId, templateId, generatedFrom, factId, derivedKey, status) | C 2.1 |
| §5.3 | Fingerprint, ≥80 % novelty, Science reuse report, coverage CSV/MD, review card | C 3.4, 4.2; P3 2.2; P47 2.3 |
| §5.3 | Author ≠ reviewer, đối chiếu PDF/DOCX/MP3 thật | R 3.1, 3.7 (thủ công) |
| §6.1 | UI: khu, 5 thẻ, panel 3 phần, trạng thái, "2 of 3 parts finished", readiness, retry, responsive, không reward mới | P3 5.1–5.7 (U1–U22) |
| §6.1 | Post-submit Results + "Practise this skill"; oral panel; overview lượt chọn | P3 5.4, 5.5, 6.2 |
| §6.2 content/index.ts | Đăng ký 10 Content + registry | P3 4.1; P47 2.4 |
| §6.2 check.ts | checkMockPacks | C 3.4 |
| §6.2 practice.ts | testLinks mới + checkLinks | P3 4.2 |
| §6.2 Tests.tsx | Danh mục + 5 thẻ, không 10 thẻ rời | P3 5.1 |
| §6.2 App/Stage/session | Mở phần, timer, oral riêng | P3 4.1, 5.3, 6.1 |
| §6.2 attempts/evidence/History/Results | Metadata, lọc theo bộ, score pure | P3 4.1, 5.6 |
| §6.2 DeviceCheck | 14 track, nhóm, không tải đồng thời | P47 3.1 |
| §6.2 today/ParentHub/backup | Draft từng phần, Hub metadata, backup oral | P3 5.6; P47 4.2, 4.3 |
| §6.2 build-offline/sw/offline | Literal đường dẫn, manifest, offline save | P3 3.3; P47 4.1 |
| §6.2 quest | Chỉ regression | C 1.2; P47 5.3 |
| §6.2 Oral MVP | testId riêng, rater=parent, không lưu giọng, không vào thống kê | P3 4.1, 6.1–6.3 |
| §6.2 Versioning | Khoá phiên bản, v2 giữ v1, báo rõ | P47 4.4 |
| §6.3 | Learn → thi → chữa → ôn; Today resume; không xếp hạng | P3 5.5, 5.6, 6.2 |
| §7 | Tài nguyên: 10 track, 10 cảnh nghe, 5 R7, 5 cây, 25 R3, covers | P3 1.2–1.3, 3.2; P47 1.x–2.x; C quyết định 13 (covers) |
| §7 | Giấy phép voice/asset, ≤50 MiB, không cache sẵn | C quyết định 2–4, spike; P47 5.1; P3 3.1 |
| §7 | Cổng dữ liệu công khai, nhánh riêng | C quyết định 4, 7; R 3.8, 4.2 |
| §8 | MT-0…MT-6 | C (MT-0/1), P3 (MT-2/3), P47 (MT-4/5), R (MT-6) |
| §8 MT-5/6 | Sửa test phụ thuộc số đề có chủ đích | P47 D4, 2.4, 3.1 |
| §9.1 C01–C04 | Registry, đếm English/Science/oral | C 3.4; P3 2.1; P47 2.3 |
| §9.1 C05–C06 | checkContent/checkLinks, khoá duy nhất | C 3.1–3.4; P3 2.1, 4.2 |
| §9.1 C07 | Tái tạo byte | C 4.1 |
| §9.1 C08–C09 | Novelty, coverage | C 4.2; P47 2.3 |
| §9.1 C10 | Asset integrity, không tệp thừa, audio hợp lệ | P3 3.3; R 1.3 |
| §9.1 C11 | Regression golden | C 1.2 |
| §9.2 E01 | Danh mục | P3 5.1 |
| §9.2 E02–E03 | English/Science mỗi bộ | P3 5.3; P47 2.4 |
| §9.2 E04–E07 | Mixed, timer/refresh, audio media, retry + overview | P3 5.3, 5.4 |
| §9.2 E08 | Oral | P3 6.1 |
| §9.2 E09 | Profile + multi-tab | P3 6.4; P47 4.4 |
| §9.2 E10 | Practice link | P3 5.5 |
| §9.2 E11 | Backup | P47 4.2 |
| §9.2 E12 | Offline | P47 4.1 |
| §9.2 E13 | Device check | P47 3.1 |
| §9.2 E14 | Responsive + a11y | P3 5.7; P47 4.5 |
| §9.2 E15 | Regression toàn bộ | R 1.1 |
| §9.2 | keyAnswers chỉ trong test + luồng thật Chromium/WebKit; thiết bị thật | C quyết định 18; P47 2.4; R 3.6 |
| §9.3 | Review không nhìn khoá; nghe 10 track; đối chiếu tranh; pilot; parent review | R 3.1–3.5 (thủ công) |
| §9.3 Release bắt buộc | Đủ điều kiện hoặc hold, không "Finished" | R spec, 3.7, 4.2 |
| §10 | 4 quyết định mở | C design "Quyết định khi áp" 1–5 |
