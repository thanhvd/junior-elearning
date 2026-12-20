# Licences (p6-pronunciation-research, D2)

Mọi tệp ở đây được tải về `work/` (gitignore), dùng trên máy dev cho nghiên cứu. Không tệp nào vào `src/`, `dist/` hay git. Phiên bản, URL và SHA-256: `sources.lock.json`.

| Nguồn | Phiên bản | Licence | Dùng để | Ghi chú |
|---|---|---|---|---|
| Kaldi (code, recipe `egs/gop_speechocean762/s5`) | commit `f4007661023b98b8081fd875029f0dee62242fd1` (trong image `kaldiasr/kaldi@sha256:335fa60f…`) | Apache-2.0 | R1: script của recipe | Binary trong image cần AVX2, không chạy được qua qemu trên Apple Silicon (report §R1) |
| Kaldi (binary) | conda-forge `kaldi 5.5.1172 cpu_h68f4220_7`, linux-aarch64 | Apache-2.0 | R1: chạy recipe native | Image cục bộ `little-explorer-gop:r1` dựng từ `condaforge/miniforge3@sha256:006e761a…` (BSD-3-Clause) |
| Python của recipe | numpy 2.5.5, scikit-learn 1.10.0, imbalanced-learn 0.14.2 (conda-forge, Python 3.12), `kaldi_io 0.9.8` | BSD-3-Clause, BSD-3-Clause, MIT, Apache-2.0 | R1 stage 14 | |
| SpeechOcean762 (OpenSLR 101) | `speechocean762.tar.gz`, SHA-256 `876c34b8…` | CC BY 4.0 | R1: corpus | Zhang et al., "speechocean762: An Open-Source Non-native English Speech Corpus For Pronunciation Assessment", Interspeech 2021. Người nói tiếng mẹ đẻ Mandarin, một nửa là trẻ em |
| Kaldi LibriSpeech model m13 (chain `tdnn_1d_sp`, extractor, lang) | `0013_librispeech_v1_*`, kaldi-asr.org/models/m13 | Apache-2.0 | R1: acoustic model, lang | Huấn luyện trên LibriSpeech (CC BY 4.0) |
| CMUdict | commit `74790861f652b15e4ac49015a90074ad62a27690` | BSD-2-Clause (tệp `LICENSE` của repo) | R2: biến thể en-US của `lexicon.json` | `lexicon.json` chỉ chép phát âm của 46 từ, ghi nguồn |
| air-air/xlsr-53-espeak-student-ONNX | revision `5f7232263ceb005be09efaf2ff702d90dbce75c3`, `onnx/model_q4.onnx` | Apache-2.0 (card + tệp `LICENSE`) | R4: phoneme CTC trong trình duyệt | Chưng cất từ facebook/wav2vec2-xlsr-53-espeak-cv-ft (Apache-2.0) trên FLEURS (CC BY 4.0), **không có audio tiếng Anh** khi chưng cất |
| onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX | revision `c69750f5043e5e1f8a71ab95dd3b98338c280c92`, `onnx/model_q4.onnx` | Apache-2.0 (card) | R4: phoneme CTC trong trình duyệt | Xuất ONNX của facebook/wav2vec2-lv-60-espeak-cv-ft (Apache-2.0; pretrain LibriLight tiếng Anh, fine-tune Common Voice CC0) |
| ONNX Runtime Web | `1.31.0-dev.20260914-8d85527a0` (đã có trong `public/models/ort/`, `speaking-models.lock.json`) | MIT | R4 | Không tải thêm |
| Transformers.js | `@huggingface/transformers 4.3.2` (dependency sẵn có của app) | Apache-2.0 | R4 | Không thêm dependency |
| Giọng macOS `say` (Daniel en-GB, Samantha en-US) | hệ điều hành của máy dev | Theo licence macOS | R2 2.3, R4: chỉ kiểm pipeline | Clip ở `work/say/`, không commit, không bao giờ là chuẩn hay số đo |

Không dùng model nào không có licence rõ. Các model phoneme khác tìm thấy trên Hugging Face mà card không ghi licence (ví dụ `onnx-community/wavlm-large-english-phoneme-ONNX`, `proclivitystudios/vitouphy-wav2vec2-xls-r-300m-timit-phoneme-ONNX`) bị loại.
