#!/usr/bin/env bash
# R1 (p6-pronunciation-research D2): the Kaldi GOP recipe egs/gop_speechocean762/s5 on the dev machine, in Docker.
# Research only: nothing here is read by the app build. Downloads, the corpus and every output stay in work/ (gitignored).
#
#   research/pronunciation/run-gop.sh [N_TRAIN N_TEST]     # default 300 300 utterances; "all all" = the full corpus
#
# Why not the recipe image as is: kaldiasr/kaldi is amd64 only and its binaries need AVX2. On Apple Silicon, Docker
# (colima, qemu-user 7.0) has no AVX2, so every numeric Kaldi tool dies with "Illegal instruction". This script runs
# the same recipe scripts (copied from that image, Kaldi commit f4007661) with conda-forge's native linux-aarch64 Kaldi.
#
# Deviations from the published recipe (recorded in report.md §R1):
#   - acoustic model: the pretrained LibriSpeech chain model kaldi-asr.org m13 (tdnn_1d_sp), not the nnet3 tdnn_sp the
#     recipe trains itself (training LibriSpeech is out of the timebox). Its log-posteriors come from the
#     `output-xent` head at frame-subsampling 3, and alignment uses chain scales (acoustic 1.0, self-loop 1.0);
#   - a subset of utterances (utils/subset_data_dir.sh, evenly spaced, deterministic) unless "all all";
#   - stage 14 skips (and counts) test phones that no training utterance of the subset has (a subset has no model for
#     them: ZH in 300/300); the full corpus has every phone.
# STAGES="14" research/pronunciation/run-gop.sh … re-runs some stages on the outputs already in work/run/.
set -euo pipefail
cd "$(dirname "$0")"
N_TRAIN=${1:-300} N_TEST=${2:-300} NJ=${NJ:-3} STAGES=${STAGES:-"2 3 4 5 6 7 8 9 10 11 12 14"}
W=$PWD/work
RECIPE_IMAGE=kaldiasr/kaldi@sha256:335fa60ff1b70d5145dfea83bb6e4cd7b9b8e40bfbf11b8688cd04b358f952f2
BASE_IMAGE=condaforge/miniforge3@sha256:006e761a6dcdb6e19e885c54616cad054c960a1191ce92fdf6fbbb9b34e9a279
IMAGE=little-explorer-gop:r1
mkdir -p "$W/dl" "$W/run"

# 1. Downloads, checked against sources.lock.json (fails on a mismatch).
node -e '
  const lock = require("./sources.lock.json")
  for (const s of lock.sources.filter((s) => s.file?.startsWith("work/dl/"))) console.log(`${s.url} ${s.file} ${s.sha256}`)
' | while read -r url file sha; do
  [ -f "$file" ] || curl -fsSL -o "$file" "$url"
  echo "$sha  $file" | shasum -a 256 -c -
done

# 2. Native Kaldi + the recipe's Python needs (pinned), and the recipe scripts from the pinned recipe image.
if ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  docker build -t "$IMAGE" - <<EOF
FROM $BASE_IMAGE
RUN mamba create -y -p /opt/gop -c conda-forge python=3.12 kaldi=5.5.1172=cpu_h68f4220_7 numpy scikit-learn imbalanced-learn pip && /opt/gop/bin/pip install kaldi_io==0.9.8 && mamba clean -ay && /opt/gop/bin/python -c 'import numpy, sklearn, imblearn; print(numpy.__version__, sklearn.__version__, imblearn.__version__)' > /opt/gop/versions.txt
ENV PATH=/opt/gop/bin:\$PATH
EOF
fi
[ -d "$W/s5" ] || docker run --rm --platform linux/amd64 -v "$W:/work" "$RECIPE_IMAGE" cp -rL /opt/kaldi/egs/gop_speechocean762/s5 /work/s5
[ -d "$W/speechocean762" ] || tar -xzf "$W/dl/speechocean762.tar.gz" -C "$W"
[ -d "$W/lib/exp" ] || { mkdir -p "$W/lib"; for f in "$W"/dl/0013_*.tar.gz; do tar -xzf "$f" -C "$W/lib"; done; }

# 3. The recipe, stage by stage (run.sh stages 2–12 and 14), each stage timed into work/run/timings.txt.
docker run --rm -i -v "$W:/work" -e N_TRAIN="$N_TRAIN" -e N_TEST="$N_TEST" -e NJ="$NJ" -e STAGES="$STAGES" "$IMAGE" bash -s <<'EOF'
set -euo pipefail
cd /work/s5
printf 'export LC_ALL=C\nexport PATH=$PWD/utils:$PATH\n' > path.sh
printf 'export cmd=run.pl\n' > cmd.sh
. ./path.sh; . ./cmd.sh
T=/work/run/timings.txt
if [ "${STAGES%% *}" = 2 ]; then rm -rf /work/run/data /work/run/exp; : > $T; fi
rm -f data exp && mkdir -p /work/run/data /work/run/exp && ln -s /work/run/data data && ln -s /work/run/exp exp
# Subsets: a test phone the training subset never saw has no model; skip it and count it (exp/gop_test/predicted_<input>.txt.skipped).
grep -q 'not in model_of' local/gop_to_score_eval.py || sed -i 's/^\( *\)c, b = model_of\[ph\]$/\1if ph not in model_of: open(args.output + ".skipped", "a").write(f"{ph_key} {ph}\\n"); continue\n\1c, b = model_of[ph]/' local/gop_to_score_eval.py
grep -q 'not in model_of' local/feat_to_score_eval.py || sed -i 's/^\( *\)feats = np.array(feats_for_phone\[ph\])$/\1if ph not in model_of: open(args.output + ".skipped", "a").write("".join(f"{k} {ph}\\n" for k in idxs_for_phone[ph])); continue\n&/' local/feat_to_score_eval.py
model=/work/lib/exp/chain_cleaned/tdnn_1d_sp
extractor=/work/lib/exp/nnet3_cleaned/extractor
lang=/work/lib/data/lang_test_tgsmall
nj=$NJ
t() { local s=$(date +%s); "$@"; echo "$STAGE $(( $(date +%s) - s ))s" | tee -a $T; }
[ -f $model/final.raw ] || nnet3-am-copy --raw=true $model/final.mdl $model/final.raw

stage2() {
  for part in train test; do
    local/data_prep.sh /work/speechocean762/$part data/${part}_all
    n=$([ $part = train ] && echo $N_TRAIN || echo $N_TEST)
    if [ "$n" = all ]; then utils/copy_data_dir.sh data/${part}_all data/$part
    else utils/subset_data_dir.sh data/${part}_all $n data/$part; fi
  done
  mkdir -p data/local && cp /work/speechocean762/resource/* data/local
}
stage3() { for part in train test; do
  steps/make_mfcc.sh --nj $nj --mfcc-config conf/mfcc_hires.conf --cmd "$cmd" data/$part
  steps/compute_cmvn_stats.sh data/$part; utils/fix_data_dir.sh data/$part; done; }
stage4() { for part in train test; do
  steps/online/nnet2/extract_ivectors_online.sh --cmd "$cmd" --nj $nj data/$part $extractor data/$part/ivectors; done; }
stage5() { for part in train test; do
  steps/nnet3/compute_output.sh --cmd "$cmd" --nj $nj --frame-subsampling-factor 3 --output-name output-xent \
    --online-ivector-dir data/$part/ivectors data/$part $model exp/probs_$part; done; }
stage6() { local/prepare_dict.sh data/local/lexicon.txt data/local/dict_nosp
  utils/prepare_lang.sh --phone-symbol-table $lang/phones.txt data/local/dict_nosp "<UNK>" data/local/lang_tmp_nosp data/lang_nosp; }
stage7() { for part in train test; do utils/split_data.sh data/$part $nj
  for i in $(seq 1 $nj); do utils/sym2int.pl -f 2- data/lang_nosp/words.txt data/$part/split${nj}/$i/text > data/$part/split${nj}/$i/text.int; done; done
  utils/sym2int.pl -f 2- data/lang_nosp/phones.txt data/local/text-phone > data/local/text-phone.int; }
stage8() { for part in train test; do mkdir -p exp/ali_$part
  $cmd JOB=1:$nj exp/ali_$part/log/mk_align_graph.JOB.log compile-train-graphs-without-lexicon \
    --read-disambig-syms=data/lang_nosp/phones/disambig.int $model/tree $model/final.mdl \
    "ark,t:data/$part/split${nj}/JOB/text.int" "ark,t:data/local/text-phone.int" "ark:|gzip -c > exp/ali_$part/fsts.JOB.gz"
  echo $nj > exp/ali_$part/num_jobs; done; }
stage9() { for part in train test; do
  steps/align_mapped.sh --cmd "$cmd" --nj $nj --graphs exp/ali_$part \
    --scale-opts "--transition-scale=1.0 --acoustic-scale=1.0 --self-loop-scale=1.0" \
    data/$part exp/probs_$part $lang $model exp/ali_$part; done; }
stage10() { local/remove_phone_markers.pl $lang/phones.txt data/lang_nosp/phones-pure.txt data/lang_nosp/phone-to-pure-phone.int; }
stage11() { for part in train test; do
  $cmd JOB=1:$nj exp/ali_$part/log/ali_to_phones.JOB.log ali-to-phones --per-frame=true $model/final.mdl \
    "ark,t:gunzip -c exp/ali_$part/ali.JOB.gz|" "ark,t:|gzip -c >exp/ali_$part/ali-phone.JOB.gz"; done; }
stage12() { for part in train test; do mkdir -p exp/gop_$part
  $cmd JOB=1:$nj exp/gop_$part/log/compute_gop.JOB.log compute-gop --phone-map=data/lang_nosp/phone-to-pure-phone.int \
    --skip-phones-string=0:1:2 $model/final.mdl "ark,t:gunzip -c exp/ali_$part/ali.JOB.gz|" \
    "ark,t:gunzip -c exp/ali_$part/ali-phone.JOB.gz|" "ark:exp/probs_$part/output.JOB.ark" \
    "ark,scp:exp/gop_$part/gop.JOB.ark,exp/gop_$part/gop.JOB.scp" "ark,scp:exp/gop_$part/feat.JOB.ark,exp/gop_$part/feat.JOB.scp"
  cat exp/gop_$part/feat.*.scp > exp/gop_$part/feat.scp; cat exp/gop_$part/gop.*.scp > exp/gop_$part/gop.scp; done; }
stage14() { rm -f exp/gop_test/*.skipped; for input in gop feat; do
  python3 local/${input}_to_score_train.py --phone-symbol-table data/lang_nosp/phones-pure.txt --nj $nj \
    exp/gop_train/${input}.scp data/local/scores.json exp/gop_train/model_${input}
  python3 local/${input}_to_score_eval.py exp/gop_train/model_${input} exp/gop_test/${input}.scp exp/gop_test/predicted_${input}.txt
  python3 local/print_predicted_result.py --phone-symbol-table data/lang_nosp/phones-pure.txt \
    --write exp/gop_test/result_${input}.int data/local/scores.json exp/gop_test/predicted_${input}.txt | tee exp/gop_test/report_${input}.txt
  done; }
for s in $STAGES; do STAGE=stage$s; t stage$s; done
EOF
echo "Done: work/run/timings.txt, work/run/exp/gop_test/report_{gop,feat}.txt"
