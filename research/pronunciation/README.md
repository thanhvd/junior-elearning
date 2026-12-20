# Pronunciation research (PHASE-6 §10, mốc 6.8)

Change `p6-pronunciation-research`. Timebox nghiên cứu, **không nằm trong app và không vào release**. Kết quả và khuyến nghị: [`report.md`](report.md).

## Ranh giới với app (D1)

- Mọi thứ của nghiên cứu nằm trong thư mục này. `src/`, `tsconfig.json`, `vite.config.ts` của app, `scripts/build-offline.mjs` và `dist/` không đọc tới nó. `npm run release-check` kiểm `dist/` không có `research/` và dòng Setup "Pronunciation assessment · Requires a validated acoustic model. · Planned research" không đổi, không có chữ "Experimental".
- App không có điểm phát âm, không có công tắc Experimental. Thẻ phát âm vẫn là nghe mẫu, nói lại, kiểm từ, nghe lại giọng mình và Parent check.
- `work/` (tải về, corpus, model, kết quả chạy, clip `say`) và `data/` (giọng thật, chỉ khi có đồng ý) nằm trong `.gitignore`. Không commit âm thanh, dữ liệu hay trọng số model. Không tải gì lên đâu cả.

## Tệp

| Tệp | Việc |
|---|---|
| `sources.lock.json` | Mọi tệp bên ngoài: URL, digest image Docker, revision Hugging Face, SHA-256 |
| `licences.md` | Licence của từng nguồn, model, dữ liệu |
| `run-gop.sh` | R1: recipe Kaldi GOP `egs/gop_speechocean762/s5` trong Docker (Kaldi native arm64 của conda-forge) |
| `select-words.mjs` | R2: bộ từ cố định lấy từ bank Speaking (P5B, P5M, 30 từ PW), dựng và kiểm `lexicon.json` |
| `lexicon.json` | R2: lexicon ARPAbet. en-US từ CMUdict, en-GB chờ người duyệt (`phones: null`, `reviewedBy: null`) |
| `evaluate.mjs` | R3: false mispronunciation, precision, recall theo âm, nhóm giọng, chất lượng âm thanh; kết luận D6 theo từng âm |
| `fixtures/labels.sample.csv` | Nhãn **giả** chỉ để tự kiểm `evaluate.mjs`. Không phải số đo |
| `browser/`, `vite.config.ts` | R4 đường 1: prototype trình duyệt (phoneme CTC ONNX + CTC forced alignment + bằng chứng kiểu GOP), cổng :4174 |
| `bench-r4.mjs` | R4: đo dung lượng, độ trễ, bộ nhớ trên máy dev; R2 2.3: chạy alignment trên giọng `say` (chỉ kiểm pipeline) |
| `*.test.mjs` | Test nhỏ: `node --test 'research/pronunciation/*.test.mjs'` |

## Cách chạy (máy dev, macOS)

```sh
# R2: bộ từ + kiểm lexicon (không cần mạng)
node research/pronunciation/select-words.mjs
# dựng lại lexicon từ CMUdict (tải theo sources.lock.json vào work/dl/ trước, run-gop.sh làm việc này)
node research/pronunciation/select-words.mjs --build-lexicon research/pronunciation/work/dl/cmudict-cmudict.dict

# Test của nghiên cứu
node --test 'research/pronunciation/*.test.mjs'

# R1: cần Docker (colima được). Mặc định 300 câu train + 300 câu test; "all all" = toàn bộ corpus
research/pronunciation/run-gop.sh 300 300
# kết quả: research/pronunciation/work/run/timings.txt, work/run/exp/gop_test/report_{gop,feat}.txt
# dọn image tự build: docker image rm little-explorer-gop:r1

# R4: tải hai model theo sources.lock.json (models[].repo @ revision) vào work/models/{student,lv60}/,
# cần public/models/ort/ (npm run models), rồi:
node research/pronunciation/bench-r4.mjs            # tạo clip say, mở prototype ở :4174, ghi work/r4-results.json
npx vite --config research/pronunciation/vite.config.ts   # chỉ mở trang để xem, http://localhost:4174

# R3 (thủ công, sau khi có nhãn thật): 
node research/pronunciation/evaluate.mjs research/pronunciation/data/labels.csv --split held-out --latency-ms <trung bình trên iPad>
```

### Đo trên iPad (thủ công, task 4.1b)

1. Trên Mac, chỉ khi đang ở Wi‑Fi nhà: `npx vite --config research/pronunciation/vite.config.ts --host` rồi xem địa chỉ LAN Vite in ra (cổng 4174). `--host` mở server cho cả mạng LAN: `vite.config.ts` chỉ cho phục vụ trang `browser/`, `node_modules`, model trong `work/models/`, clip `work/say/` và ORT; không phục vụ `docs/`, `data/` hay phần còn lại của repo (test `vite-config.test.mjs`). Trang không gửi gì ra ngoài (model chỉ đọc từ server này, `allowRemoteModels = false`).
2. Trên iPad (cùng Wi‑Fi), mở `http://<địa-chỉ-Mac>:4174/?model=student`. Trang không dùng micro, chỉ chạy các clip trong `work/say/`.
3. Ghi lại "loaded in … ms" và cột "Model time" (lấy trung bình), cùng model iPad và phiên bản iPadOS vào `report.md` §R4. Làm lại với `?model=lv60` (có thể hết bộ nhớ: ghi lại đúng như vậy).
4. Tắt server (Ctrl+C).
