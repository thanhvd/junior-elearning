# Proposal

## Why

`docs/PLAN-MOCK-TESTS-3-7.md` thêm 5 bộ đề (Mock Test 3–7: English 48 + Science 30 + 9 thẻ oral mỗi bộ = 390 ý chấm tự động + 45 thẻ). Trước khi soạn nội dung và tranh/MP3, cần một "trình biên dịch đề" tất định: dữ liệu biên soạn có nguồn (fact registry), template có giới hạn, validator chặn build, báo cáo trùng lặp/độ mới, và golden test giữ nguyên 4 Content gốc + Garden Quest `mixed-v1`. Đây là MT-0 + MT-1 của plan (§5, §8, §9.1 C05–C09, C11); mọi change `mt37-*` sau dùng lại.

## What Changes

- **MT-0 inventory:** bảng kiểm kê nguồn/ảnh/ứng viên của 5 bộ (`content-authoring/mock-tests/inventory.md`): từ/câu/thẻ thật theo ID trong bank, ảnh đã duyệt dùng lại được, danh sách tranh/MP3 phải tự dựng (asset gap list), baseline build/test.
- **Golden regression (C11):** fingerprint SHA-256 của `discovery-garden.json`, `mock-test-1.json`, `mock-test-2.json`, `science-mini-test.json`, `quest.json` và snapshot Quest cho vài seed cố định; test fail khi đổi.
- **Authoring schema** trong `content-authoring/mock-tests/`: `blueprints.json` (5 bộ, seed, phân bổ task theo plan §4), `facts.json` (fact registry: id, entity, attribute, value, source/provenance, reviewer, status), `asset-registry.json` (asset, hash, origin, licence, picture facts, status).
- **Compiler tất định** `src/content/mock-tests/compile.ts` (thuần, không phụ thuộc mới) + CLI `scripts/generate-mock-tests.ts` (`npm run mock-tests`): template có version cho từng task English (L1, L2, R1–R7), Science (A1–C3) và oral (O1–O9); ghi `src/content/mock-tests/*.json` (Content + oral) và `content-authoring/mock-tests/out/` (provenance, review sheets, báo cáo). Cùng input → byte-identical.
- **Validators chặn build:** item không provenance/fact, fingerprint trùng trong một phần, thiếu dạng/ô của ma trận, khoá không duy nhất (choice, ghép hỏi–đáp perfect matching duy nhất, mask, tiles một trật tự), truth value R3/R7 khác fact, đáp án lộ trong tên tệp/alt/label.
- **Báo cáo độ mới/coverage (C08, C09):** fingerprint so với M1/M2/Mini Test, novelty English R1–R7 (mục tiêu ≥80 %), báo cáo reuse Science, coverage theo nguồn/topic/skill.
- **Skeleton 5 bộ:** chạy compiler ở chế độ dry-run trên blueprint đầy đủ, liệt kê mọi ô thiếu fact/asset; chưa đăng ký bộ nào vào app.
- CLAUDE.md: cập nhật hard rule "Build tests… from source data" để nêu fact registry có provenance + reviewer là nguồn hợp lệ, vẫn giữ "never free-write"; thêm dòng `content-authoring/` vào "Where things are".

## Capabilities

### New Capabilities
- `mock-pack-authoring`: dữ liệu biên soạn (blueprint, fact registry, asset registry), compiler tất định, validator, fingerprint và báo cáo độ mới/coverage của các bộ đề mới.

### Modified Capabilities
- `content-catalog`: thêm yêu cầu golden: 4 Content gốc và Quest `mixed-v1` không đổi khi thêm bộ đề mới.

## Impact

- Mã mới: `src/content/mock-tests/compile.ts`, `src/content/mock-tests/compile.test.ts`, `src/content/golden.test.ts`, `scripts/generate-mock-tests.ts`, `content-authoring/mock-tests/**`, script `mock-tests` trong `package.json`.
- Không đổi màn hình, không thêm khoá lưu trữ, không thêm dependency, không có tài nguyên public mới. Không compare (không có UI).
- Nhánh: mọi việc trên `mt37`; không push `main`.
- Ngoài phạm vi: nội dung đã duyệt, tranh, MP3, UI (các change `mt37-pack3`, `mt37-packs-4-7`), release gate (`mt37-release`).
