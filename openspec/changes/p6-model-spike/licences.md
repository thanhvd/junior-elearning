# Giấy phép — Speaking Coach (p6-model-spike D3)

Kiểm ngày 20/12/2026 ở đúng phiên bản/revision pin (`package-lock.json`, `speaking-models.lock.json`). Không có điều khoản nào cấm dùng cho giáo dục/trẻ em, không có điều khoản buộc gửi dữ liệu hay telemetry; MIT/Apache-2.0/BSD/ISC đều cho phép dùng, sửa, phân phối kèm thông báo bản quyền. Model chạy trên thiết bị, app không gửi audio/transcript đi đâu (CLAUDE.md Privacy).

## Model (tải khi build, phục vụ dưới `/models/`)

| Thành phần | Phiên bản / revision | Giấy phép | Nguồn giấy phép | Nghĩa vụ | Tệp đi kèm trong `dist/models/…/` |
|---|---|---|---|---|---|
| `Xenova/whisper-tiny.en` (bản ONNX, q8) | `79fb389fc764e7c395bd330e9531d9d32ada7049` | Apache-2.0 | model card `README.md` ở revision pin (`license: apache-2.0`); repo không có tệp LICENSE | giữ bản Apache-2.0 + ghi nguồn | `README.md` (card, tải theo revision), `LICENSE` (Apache-2.0, `scripts/licences/apache-2.0.txt`) |
| `Xenova/whisper-base.en` (bản ONNX, q8) | `95bf40a508535962c6483ead40270b2e32267508` | Apache-2.0 | như trên | như trên | như trên |
| Trọng số Whisper gốc (`openai/whisper-tiny.en`, `openai/whisper-base.en`) | HF `87c7102…`, `911407f…` (card `license: apache-2.0`); mã + trọng số GitHub `openai/whisper@86098128c0b4f24f0e2aa2994de830614b474227` | MIT (GitHub), Apache-2.0 (card HF) | `https://github.com/openai/whisper/blob/86098128c0b4f24f0e2aa2994de830614b474227/LICENSE` | giữ thông báo MIT | `LICENSE-whisper` (`scripts/licences/whisper-MIT.txt`, nguyên văn tệp trên) |

## Runtime (copy từ `node_modules`, phục vụ dưới `/models/ort/<version>/`)

| Gói | Phiên bản | Giấy phép | Nguồn | Nghĩa vụ | Tệp đi kèm |
|---|---|---|---|---|---|
| `onnxruntime-web` (WASM `ort-wasm-simd-threaded{,.asyncify}.{mjs,wasm}`) | `1.31.0-dev.20260914-8d85527a0` (Transformers.js 4.3.2 ghim đúng bản này) | MIT | `https://github.com/microsoft/onnxruntime/blob/8d85527a010e294a26b274749f74294b2a32cec5/LICENSE` (gói npm không kèm LICENSE; commit lấy từ `__commit.txt` của gói) | giữ thông báo MIT | `LICENSE` (`scripts/licences/onnxruntime-MIT.txt`) |

## Thư viện JS (chưa vào bundle app ở change này; `p6-local-inference` đưa vào worker)

| Gói | Phiên bản | Giấy phép | Ghi chú |
|---|---|---|---|
| `@huggingface/transformers` | 4.3.2 (pin chính xác) | Apache-2.0 | `node_modules/@huggingface/transformers/LICENSE` |
| `@huggingface/tokenizers` | 0.2.0 | Apache-2.0 | phụ thuộc của Transformers.js |
| `@huggingface/jinja` | 0.5.13 | MIT | phụ thuộc của Transformers.js (proposal ghi "tokenizers/jinja", jinja là MIT, không phải Apache) |
| `onnxruntime-common` | 1.31.0-dev.20260911-2a43ec07e (web), 1.30.0 (node) | MIT | |
| `flatbuffers` 25.9.23, `long` 5.3.2 | | Apache-2.0 | phụ thuộc của onnxruntime-web |
| `guid-typescript` 1.0.9 | | ISC | |
| `platform` 1.3.6 | | MIT | |
| `protobufjs` 7.6.6 + `@protobufjs/*` | | BSD-3-Clause | phụ thuộc của onnxruntime-web/node |
| `onnxruntime-node` 1.30.0, `sharp` 0.35.6, `@img/sharp-*` | | MIT / Apache-2.0; `@img/sharp-libvips-*` LGPL-3.0-or-later | **chỉ Node**, Transformers.js khai báo cứng; không bao giờ vào `dist/` (bản web không import). `libvips` LGPL chỉ nằm trong `node_modules` của máy build, không phân phối |

Khi `p6-local-inference` bundle Transformers.js/ORT vào worker, change đó phải kiểm thông báo giấy phép (Apache-2.0/MIT/BSD/ISC ở trên) còn đi cùng bản build và ghi cách làm vào design của nó.
