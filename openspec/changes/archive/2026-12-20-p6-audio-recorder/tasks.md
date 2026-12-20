# Tasks

Trước khi áp: archive `p6-inventory-compat`, `p6-model-spike`. Phần tử design: inventory `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` G18 (dọn khi `pagehide`), P22 (mức âm cho sóng), P35 (Hear myself), B02 (đổi người → hủy). Giao diện các phần tử đó dựng ở `p6-coach-ui-games`; ở đây là lớp âm thanh. Ước lượng 6–10 giờ.

## 1. Test trước (2–3 giờ)

- [x] 1.1 `src/speaking/audio/wav.ts` (tạo WAV/tone/im lặng/NaN/cắt trong test) và các test đỏ: `capture.test.ts` (A01 không gọi `getUserMedia` khi import/khởi tạo; A02 `NotAllowedError`/`NotFoundError` → lỗi `denied`/`no-microphone`; A03 quyền trả muộn sau `cancel()` → mọi track `stop()`, không tạo `MediaRecorder`; A10 đổi `epoch`/ẩn trang → dừng track, hủy hẹn giờ), `prepare.test.ts` (A04 44.1 kHz và 48 kHz stereo → mono 16 kHz, độ dài đúng ±1 khung; A05 0 byte, toàn 0, NaN, < 300 ms → lỗi có mã, không có `pcm`), `quality.test.ts` (A06 ồn trắng, cắt 5% khung, −50 dBFS → cờ đúng, không phải lỗi học), `replay.test.ts` (A13 `setLatest` hai lần → URL đầu bị revoke; `clear()` → revoke và dừng phát)

## 2. Thu âm (2–3 giờ)

- [x] 2.1 `src/speaking/audio/capture.ts` (D1, D2): `startCapture(ctx, maxMs)`, chọn MIME, ràng buộc audio-only, token, `cancelAll()`, chạm hạn = Done, blob > 8 MiB → `too-large`
- [x] 2.2 `src/speaking/audio/prepare.ts` + `quality.ts` (D3, D4): decode, downmix, `OfflineAudioContext` 16 kHz, kiểm hữu hạn, ≤ 320 000 mẫu, cờ chất lượng
- [x] 2.3 `src/audio.ts` thêm `stopAllPlayback()` (dừng MP3 + `speechSynthesis.cancel()` + phát lại); `startCapture` gọi nó trước khi xin quyền; test: đang `speak()` thì bắt đầu thu → `speechSynthesis.cancel` được gọi
- [x] 2.4 `pagehide`/`visibilitychange` → `cancelAll()` (inventory G18); test bằng sự kiện giả

## 3. Nghe lại và mức âm (1–2 giờ)

- [x] 3.1 `src/speaking/audio/replay.ts` (D5)
- [x] 3.2 `src/speaking/audio/level.ts`: AnalyserNode RMS 0–1 mỗi khung hình + đồng hồ đếm lên (ms) cho inventory P22; không có điểm, không phần thưởng theo độ lớn (§3.2); test với stream giả

## 4. Harness và e2e (1–2 giờ)

- [x] 4.1 `bench/recorder.html` (dev): nút "Tap to speak" / "Done speaking" / "Cancel" / "Hear myself", hiện MIME, sampleRate, số mẫu PCM, cờ chất lượng, mức âm
- [x] 4.2 `e2e/mic.spec.ts` (D6): Chromium với tệp giả `p2c-01-its-red-daniel.wav` → PCM 16 kHz, `durationMs` ≈ độ dài WAV, cờ rỗng; `silence-3s.wav` → `silent`, không có PCM gửi đi; 48 kHz stereo → mono 16 kHz (A04); mở trang không có `getUserMedia` (spy) (A01); `context.grantPermissions([])` + `--deny-permission-prompts` → lỗi `denied` (A02); WebKit với stream tổng hợp: thu `audio/mp4` → PCM 16 kHz; `getUserMedia` trễ 2 s rồi bấm Cancel → track `readyState === 'ended'` (A03); Hear myself rồi Cancel → `URL.revokeObjectURL` được gọi, audio `paused` (A13)

## 5. Kết thúc

- [x] 5.1 `npm test`, `npm run build`, `npm run e2e` xanh; `grep -rn "getUserMedia" src` chỉ trong `src/speaking/audio/capture.ts`
- [ ] 5.2 **Thủ công:** Chrome (máy dev) và Safari trên iPad thật, trang `bench/recorder.html` qua HTTPS (Chrome: `localhost` là đủ; iPad: chứng chỉ `mkcert` + `server.https` tạm trong Vite, không commit; bench không bao giờ có trong bản deploy): mở trang không có hỏi quyền; chạm → hỏi quyền; thu 3 s → nghe lại được; Cancel giữa chừng → chấm đỏ micro của trình duyệt tắt; ghi kết quả vào `design.md` mục "Quyết định khi áp" — **chưa chạy** (cần máy thật); cách chạy: `design.md` › "Quyết định khi áp" › "Thủ công (task 5.2)"
