# Design

## Context

- Sau 6.0–6.6: Coach đầy đủ sau flag; `policy.json` `enabled: false`, cohorts mức `pilot` (tổng hợp); test tự động phủ phần lớn A/B/C/D; ảnh thiết kế + inventory + lệch L1–L16.
- Cách Phase 5 làm cổng phát hành: `p5-release-gate/acceptance.md` (bảng ca, cột evidence, mục thủ công ký sau), `npm run release-check`, `deploy.sh --check`.
- Gia đình dùng iPad (Safari) — đã pass ở Phase 5; máy dev macOS Chrome/Safari.

## Goals / Non-Goals

**Goals:** mỗi ca có actual + evidence thật; số đo có mẫu số; phát hành an toàn, tắt được ngay.

**Non-Goals:** chứng nhận độ chính xác phổ quát (§11.1: "chỉ dùng trong gia đình"); 6.8.

## Decisions

### D1. Ba loại dòng trong `acceptance.md`

`auto` (test chạy trong `npm run e2e`/`npm test`, evidence = tên test + output), `auto-synthetic` (chạy trên fixture tổng hợp; đạt ở đây **không** thay dòng giọng thật), `manual` (thiết bị thật/bé/phụ huynh; ký sau, ghi ngày). Một ca có thể có cả hai dòng (vd A04 Chromium tự động + Safari iPad thủ công). Không dòng nào ghi Pass khi chưa chạy.

### D2. Kiểm mạng toàn luồng

`e2e/coach-release.spec.ts` (build `VITE_COACH=1`, model thật nếu có, không thì seam giả chỉ cho phần UI): ghi mọi request từ mở app → bật Coach → tải model → vòng 5 thẻ → báo cáo → backup; khẳng định: mọi URL cùng origin; không request nào có body (POST/PUT) ngoài không có; không query string chứa profileId/tên; không request trong lúc thu/nhận dạng. Kèm kiểm `localStorage` (không khóa có giá trị > 64 KB, không `data:audio`, không `blob:`, không chữ thô khi tắt lưu chữ), Cache Storage (chỉ `le-shell-*`, `le-content`, `le-model-*`, `le-speaking-*`), tệp backup (D6 của 6.6).

### D3. 20 thẻ liên tiếp

Cùng spec: 20 thẻ (seam giả + một số thẻ model thật nếu có), sau mỗi thẻ kiểm: không track micro nào `live` khi đã rời thẻ (stub `getUserMedia` đếm), số worker ≤ 1 (đếm `Worker` constructor), không object URL chưa revoke (đếm create/revoke), heap tăng < ngưỡng ghi lại. Đổi model, tắt Coach giữa chừng, xoá cache model giữa chừng (D05) → không treo, dữ liệu học còn.

### D4. Benchmark held-out và quyết định cohort

- Tổng hợp: chạy tập held-out của `fixtures/voice/utterances.json` qua pipeline thật + bộ chấm; báo precision verified, false rejection, coverage, latency theo họ/model/runtime/thiết bị, có mẫu số và số bị loại (§11.1 "Cách chạy benchmark").
- Giọng thật (thủ công): 60–100 câu khác nhau, có đồng ý của gia đình, phát/ghi cục bộ, không commit; người duyệt gán nhãn kín trước khi chạy; tách dev/held-out; báo như trên. Mẫu ít hoặc thiếu ca sai → ghi "pilot insufficient".
- Quyết định: họ đạt (precision ≥ 95%, false rejection ≤ 5%, coverage ≥ 80%, 0 verified trên im lặng/ồn) trên giọng thật → cohort `evidence: "family"`, có thể thêm `retry` nếu false rejection đạt; họ không đạt → bỏ khỏi cohorts (thành uncertain/manual). Không hạ ngưỡng.

### D5. Rollout

1. `policy.json` `enabled: true` (consent mọi hồ sơ vẫn Off → không ai thấy CTA AI), version `1.1.0-rc.1`, push → auto-deploy, `deploy.sh --check` PASS.
2. Phụ huynh bật Coach cho một hồ sơ, tải model đã benchmark cho iPad, giữ Speak together.
3. Pilot 3–7 ngày, mỗi ngày một vòng 5–8 thẻ luân phiên màu/số, từ, tranh, hỏi đáp, Science; nhật ký `pilot-log.md` (câu bị hiểu sai, số lần thử lại, thời gian chờ, chỗ phản hồi khó hiểu); không ép bé.
4. Sửa blocker/critical; cập nhật policy/manifest; ghi chú phát hành.
5. Rollback: `enabled: false` + push (hoặc bỏ cohort của một họ); dữ liệu đã ghi vẫn còn: mục Hub Speaking ẩn khi flag tắt, bản ghi nằm yên trong localStorage và đi theo backup, hiện lại khi bật; các màn Phase 1–5 không đọc chúng nên không đổi. Không bao giờ rollback bằng xoá localStorage.

## Risks / Trade-offs

- [Không đủ câu giọng bé có đồng ý] → ghi "pilot insufficient", chỉ giữ cohort họ câu đóng nếu số tổng hợp + quan sát pilot không có false accept; còn lại manual.
- [Pilot làm bé mệt] → không ép, dừng sớm được; ghi số ngày thực tế.
