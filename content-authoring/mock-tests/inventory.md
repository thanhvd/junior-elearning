# MT-0 inventory — Mock Test 3–7

Bảng kiểm kê cho change `mt37-compiler` (task 1.1, plan §4, §8 MT-0). Mọi id dưới đây có thật trong bank (`src/content/practice/{english,speaking,science}.json`, thẻ Learn của `src/content/practice.ts`) hoặc trong `src/content/science-mini-test.json`; `blueprints.json` dùng đúng các id này. Bảng chỉ là ứng viên để biên soạn: chọn cuối cùng được duyệt ở cổng nội dung (`mt37-release`).

## Baseline (21/12/2026, nhánh `mt37` trước khi áp change này)

| Mục | Giá trị |
|---|---|
| Vitest | 44 tệp, 566 passed + 2 skipped |
| `expect(` trong `src e2e scripts` | 3559 (trong đó `e2e/` 1792) |
| `dist/content` | 29 804 KiB (`du -sk`, bản build hiện có) |
| Bundle app | `index-B2dXYM3z.js` 554 774 byte, tổng JS 663 004 byte (giống hệt trước và sau change này: compiler không vào bundle) |
| Golden | SHA-256 4 Content gốc + `quest.json` + Quest seed 1/2/3 trong `src/content/golden.test.ts` |

## Nguồn và cách chọn

- **R1/R2/R4:** word id thuộc `english.words` (EV1–EV4, ảnh `/content/practice/ev*.png`), mục Speaking (PW01–PW12) hoặc E4 (`e4-0n.png`). Ảnh lấy từ chính mục bank đó nên word id ↔ ảnh đã được bank xác nhận; `pictureWords()` dùng để đối chiếu. Mạo từ giữ trong R1 như nguồn, bỏ trong R2/R4.
- **R1 phương án nhiễu:** template chọn theo seed trong cùng nhóm bank, cùng dạng mạo từ, không trùng từ chấm của R1/R2/R4 trong bộ; người duyệt có thể ghi đè bằng `distractors` trong blueprint.
- **R4:** mask theo plan §4.2; mask nào có trong E3 (`ex3`) giữ nguyên (kể cả `s_p_rh_r_` 4 ô trống); mask mới tối đa 3 ô trống. Mỗi bộ có ≥ 2 từ short u/e của E (`phonics`): m3 cup, hen · m4 egg, run · m5 bed, cup · m6 duck, pen · m7 run, hen, bed.
- **R5:** 7 câu E7 chia cho các bộ (m3 E7-02, E7-05 + ví dụ E7-ex; m4 E7-07, E7-08, E7-06; m5 E7-01); 18 câu còn lại là fact `sentence` (soạn ở `mt37-pack3`/`mt37-packs-4-7`). E7-04 chưa dùng (không khớp slot nào của plan).
- **R6:** cặp E6 / P4 / EA có đáp án đóng; câu trả lời P4 có " / " chọn bằng `alt`. EA-03 ("on/in/under") không dùng được làm khoá → slot "Where is" của m7 là fact. Mọi nhóm R6 cần fact ma trận tương thích (`qa` `compatible`) do người duyệt viết; validator đếm perfect matching và tự thêm luật câu trả lời ngắn Yes/No.
- **Science:** theo bảng plan §4.4, item bank qua thẻ Learn (S1B-01 …), item gốc `S.*` luôn kèm `reuseReason`.
- **Oral:** thẻ Learn theo id; O2 ghép hai thẻ như `joinOral` của Quest; O6 prompt "Look and describe."; O1 rubric "own answer" (không ép Ben/7/bananas); 15 PC dùng đúng một lần.

## Thay thế ứng viên theo §4.2 "sàng lọc" (có lý do)

| Bộ · ô | Plan | Đã chọn | Lý do |
|---|---|---|---|
| m5 C1 | S3G[1,2,3,4] | S3G-01…04, **bỏ prompt** + 4 tranh mới | S3G không có tranh và prompt nêu sẵn vật liệu ("Glass bottle" → glass): lộ đáp án (validator chặn prompt chứa khoá ở bài viết) |
| m3 R2 | pen | PW09-10 (P · School) | "pen" không có trong `english.words`; mục P có ảnh |
| m6 R4 | p_n (pen) | E4-05 | từ E4 có ảnh `e4-05.png`, là từ short e của E |
| m3/m5 R4 | c_p (cup) | E4-06 | như trên (short u) |
| m5/m7 R4 | b_d (bed) | E4-08 | như trên (short e) |
| m4 R4 | e_g (egg) | PW08-04 | từ short e của E; ảnh của mục P |
| m3 O3 | PW09 school word | PW09-04 crayon | không trùng từ chấm trong bộ (ruler/rubber/pencil là vật L2) |
| m4 O3 | PW01 animal word | PW01-04 chicken | cow/sheep/horse/goat đã là từ R1 |
| m5 O3 | PW04 home word | PW04-14 mirror | lamp/chair/box/rug/clock là vật L2 |
| m6 O3 | PW10 word | PW10-04 football | kick/catch/throw/run/jump là hành động L1/R1 |
| m3/m5/m6 O4 | P5W vị trí | P5W-03 under a chair, P5W-02 in a pencil case, P5W-07 between two books | đúng vị trí plan nêu |
| m4/m7 O4 | P5M | P5M-01 frog, P5M-07 child → children | hai mục khác nhau |
| O5 | P4 / P4R / EA | m3 P4-10 Can you swim? · m4 P4-03 Is it a cow? · m5 P4-05 Have you got a sister? · m6 P4R-02 Mime a hobby · m7 P4R-01 Food shop | m7: EA-06 "What are you making?" đã là cặp R6 của bộ → chọn vai bán hàng |
| m5 O6 | P3/P6 scene home mới | P6-05 + tranh nhà mới | chưa có tranh: nằm trong gap list |
| R6 ví dụ | – | m3 E6-01 · m4 E6-04 · m5 P4-08/0 · m6 P4-17/0 · m7 P4-04/0 | ví dụ ngoài ý chấm, câu trả lời không khớp câu hỏi nào trong nhóm (validator) |

## Danh sách tài nguyên phải tự dựng (asset gap list)

| Loại | Số | Bộ |
|---|---:|---|
| Cảnh nghe L1 (6 người) + MP3 | 5 + 5 | m3–m7 |
| Cảnh tô màu L2 (6 vùng) + MP3 | 5 + 5 | m3–m7 |
| Tranh lớn R7 | 5 | m3–m7 |
| Tranh R3 (một fact mỗi tranh; dùng lại ảnh bank khi fact chính là từ của ảnh) | ≤ 25 | m3–m7 |
| Sơ đồ cây A3 (dạng A–E) | 5 | m3–m7 |
| Tranh bend/twist C3 (dạng B–E; m3 dùng S3F-05/06) | 8 | m4–m7 |
| Tranh biến thể Science | 17 | m5 A1 ×3, m5 C1 ×4, m6 A2 ×2, m7 C1 ×4, m7 C2 ×4 |
| Tranh tả nhà O6 | 1 | m5 |
| Fact câu R5 / cặp R6 / ma trận R6 | 18 / 7 / 5 | m3–m7 |

Mọi ô của 5 bộ có ít nhất một ứng viên (bảng dưới) hoặc nằm trong danh sách này.

## Ứng viên theo bộ

### Mock Test 3 · School Day (seed 3031)

| Cell | Candidates (bank ids) | Pictures | Gap |
|---|---|---|---|
| L1 | facts: writing; reading a book; drawing; shirt, standing; sitting next to the desk | new scene | scene + MP3 + 6 facts + 7 names |
| L2 | facts: pencil – blue; rubber – pink; ruler – green; bag – orange; book – purple | new scene | scene + MP3 + 6 facts |
| R1 | EV1-01 throw, EV1-09 knee, EV1-18 a shirt, EV2-01 a jacket, EV4-01 a triangle, EV4-02 a square, EV3-08 a spoon, EV1-14 a train | bank pictures | – |
| R2 | EV1-02 catch, EV2-04 glasses, EV3-07 a puppet, EV4-05 a star, PW09-10 pen; example PW01-03 cat | bank pictures | – |
| R3 | facts: shape; clothing (she); action (he); ball under the chair; plural objects | 5 pictures (bank picture when the fact is the word itself) | 5 facts + pictures |
| R4 | EV1-08 toes t__s, EV3-18 a bridge b_i_ge, EV1-05 kick k_c_, E4-06 cup c_p, EV2-15 hen h_n | bank pictures | – |
| R5 | E7-02, fact (Where …?), E7-05, fact (He is …), fact (They are …); example E7-ex | – | 3 sentence facts |
| R6 | E6-06, E6-02, E6-03, E6-05, E6-08; example E6-01 | – | 0 pair facts + matrix |
| R7 | facts: number of chairs; things on the desk; child writing; shirt colour; thing under the chair | new scene | scene + 5 facts |
| A1 | S1B-01, S1B-02, S1B-03 | bank pictures | – |
| A2 | S1C-03, S1C-04 | bank pictures | – |
| A3 | plant-label-v1: new picture + 4 facts | new | pictures/facts |
| B1 | S2B-01 bell, S2B-02 chair, S2B-03 radio, S2B-04 sun, S2B-05 piano, S2B-06 notebook, S2B-07 phone | bank pictures | – |
| B2 | S2D-01 Thunder, S2D-02 A whisper, S2D-03 A loud alarm, S2D-04 Soft footsteps | bank pictures | – |
| C1 | S3B-01 spoon, S3B-02 door, S3B-03 bottle, S3B-04 notebook | bank pictures | – |
| C2 | S3C-01 Cotton, S3C-03 Metal spoon, S3C-04 clear glass, S3C-06 rock | bank pictures | – |
| C3 | S3F-05, S3F-06 | bank pictures | – |
| O1 | P1-01 “What’s your name?” | bank | – |
| O2 | P2C-02 “What colour is it?” + P2N-05 “What number is it?” | bank | – |
| O3 | PW09-04 “Look and say the word.” | bank | – |
| O4 | P5W-03 “Where’s the rubber?” | bank | – |
| O5 | P4-10 “Can you swim?” | bank | – |
| O6 | P6-03 “Boy • music” | bank | – |
| O7 | PC1-01 “Name one living thing and one non-living thing.” | bank | – |
| O8 | PC2-01 “Name two sound sources.” | bank | – |
| O9 | PC3-01 “Name four materials.” | bank | – |

### Mock Test 4 · A Day on the Farm (seed 4047)

| Cell | Candidates (bank ids) | Pictures | Gap |
|---|---|---|---|
| L1 | facts: next to the tractor; feeding the hens; next to the goat; wearing boots; next to the horse | new scene | scene + MP3 + 6 facts + 7 names |
| L2 | facts: hat – yellow; boots – brown; tractor – red; shirt – blue; box – green | new scene | scene + MP3 + 6 facts |
| R1 | EV2-12 tractor, EV2-13 cow, EV2-14 sheep, EV2-16 horse, EV2-17 goat, EV4-10 boots, EV2-22 mud, EV3-16 a crown | bank pictures | – |
| R2 | EV2-15 hen, EV2-10 pilot, EV2-02 a skirt, EV4-15 lamb, PW01-08 duck; example PW01-06 dog | bank pictures | – |
| R3 | facts: animal; position next to; wearing boots; feeding; singular or plural | 5 pictures (bank picture when the fact is the word itself) | 5 facts + pictures |
| R4 | EV1-13 a storm s_o_m, EV1-14 a train t_a_n, EV1-17 a dress d_e_s, PW08-04 egg e_g, EV3-04 run r_n | bank pictures | – |
| R5 | E7-07, E7-08, E7-06, fact (Let’s + verb), fact (Can …?); example fact (example) | – | 3 sentence facts |
| R6 | P4-01, P4-02, fact (Where is), P4-11, E6-10; example E6-04 | – | 1 pair facts + matrix |
| R7 | facts: number of animals; tractor position; hat colour; animal eating; child feeding | new scene | scene + 5 facts |
| A1 | S1B-04, S1B-05, S1B-06 | bank pictures | – |
| A2 | S1C-01, S1C-02 | bank pictures | – |
| A3 | plant-label-v1: new picture + 4 facts | new | pictures/facts |
| B1 | S2B-01 bell, S2B-03 radio, S2B-04 sun, S2B-06 notebook, S2B-08 rock, S2B-09 cat, S.B1.01 (reuse) | bank pictures | – |
| B2 | S2D-01 Thunder, S2D-02 A whisper, S2D-05 A big drum played loudly, S2D-06 A quiet ticking clock | bank pictures | – |
| C1 | S3B-05 cup, S3B-06 clothes, S3B-07 band, S3B-08 rock | bank pictures | – |
| C2 | S3C-02 Cloth at top right, S3C-03 Metal spoon, S3C-05 band, S3C-06 rock | bank pictures | – |
| C3 | bend-twist-v1: new picture + 2 facts | new | pictures/facts |
| O1 | P1-02 “How old are you?” | bank | – |
| O2 | P2C-04 “What colour is it?” + P2N-08 “What number is it?” | bank | – |
| O3 | PW01-04 “Look and say the word.” | bank | – |
| O4 | P5M-01 “Two or more?” | bank | – |
| O5 | P4-03 “Is it a cow?” | bank | – |
| O6 | P6-01 “Girl • horse” | bank | – |
| O7 | PC1-02 “Name one animal and one plant.” | bank | – |
| O8 | PC2-02 “Name a loud sound and a quiet sound.” | bank | – |
| O9 | PC3-02 “What is your T-shirt made of?” | bank | – |

### Mock Test 5 · At Home (seed 5059)

| Cell | Candidates (bank ids) | Pictures | Gap |
|---|---|---|---|
| L1 | facts: reading a story; next to the window; sleeping; next to the sofa; listening to music | new scene | scene + MP3 + 6 facts + 7 names |
| L2 | facts: lamp – yellow; chair – red; box – purple; rug – green; clock – blue | new scene | scene + MP3 + 6 facts |
| R1 | EV1-07 foot, EV1-10 ear, EV1-11 nose, EV1-17 a dress, EV2-05 a hat, EV4-04 a rectangle, EV3-01 clap, EV4-06 a tent | bank pictures | – |
| R2 | EV1-19 trousers, PW06-04 robot, EV3-09 gloves, PW04-13 mat, PW04-10 door; example PW01-02 bird | bank pictures | – |
| R3 | facts: in or on; room; number; big or small; action | 5 pictures (bank picture when the fact is the word itself) | 5 facts + pictures |
| R4 | E4-08 bed b_d, E4-06 cup c_p, EV1-01 throw t_r_w, EV3-08 a spoon s_o_n, EV4-10 boots b__ts | bank pictures | – |
| R5 | fact (Where are …?), fact (There is …), fact (They are …), fact (What can …?), E7-01; example fact (example) | – | 5 sentence facts |
| R6 | E6-07, P4-15/0, E6-09, P4-07/0, fact (What’s she doing); example P4-08/0 | – | 1 pair facts + matrix |
| R7 | facts: lamp; number of chairs; book on the table; person sitting; box colour | new scene | scene + 5 facts |
| A1 | S.A1.01, S.A1.02, S.A1.03 + 3 new pictures (reuse) | new | pictures/facts |
| A2 | S1C-05, S1C-06 | bank pictures | – |
| A3 | plant-label-v1: new picture + 4 facts | new | pictures/facts |
| B1 | S2B-02 chair, S2B-04 sun, S2B-05 piano, S2B-06 notebook, S2B-07 phone, S.B1.03, S.B1.05 (reuse) | bank pictures | – |
| B2 | S2D-03 A loud alarm, S2D-04 Soft footsteps, S2D-05 A big drum played loudly, S2D-06 A quiet ticking clock | bank pictures | – |
| C1 | S3G-01 Glass bottle, S3G-02 Metal can, S3G-03 Newspaper, S3G-04 Plastic bottle + 4 new pictures | new | pictures/facts |
| C2 | S3C-01 Cotton, S3C-04 clear glass, S3E-01 Umbrella:, S3E-02 Sponge: | bank pictures | – |
| C3 | bend-twist-v1: new picture + 2 facts | new | pictures/facts |
| O1 | P1-05 “Have you got a pet?” | bank | – |
| O2 | P2C-03 “What colour is it?” + P2N-12 “What number is it?” | bank | – |
| O3 | PW04-14 “Look and say the word.” | bank | – |
| O4 | P5W-02 “Where’s the rubber?” | bank | – |
| O5 | P4-05 “Have you got a sister?” | bank | – |
| O6 | P6-05 “Try with a new picture” | new home scene | picture |
| O7 | PC1-03 “Name four plant parts.” | bank | – |
| O8 | PC2-03 “What do we use to hear?” | bank | – |
| O9 | PC3-03 “Name something hard and something soft.” | bank | – |

### Mock Test 6 · Play and Sports (seed 6067)

| Cell | Candidates (bank ids) | Pictures | Gap |
|---|---|---|---|
| L1 | facts: running; jumping; kicking a ball; catching a ball; throwing a ball | new scene | scene + MP3 + 6 facts + 7 names |
| L2 | facts: cap – brown; ball – orange; shorts – blue; shoes – green; T-shirt – purple | new scene | scene + MP3 + 6 facts |
| R1 | EV1-03 roll, EV1-04 hit, EV1-05 kick, EV1-06 bounce, EV1-12 arm, EV3-10 shorts, EV3-15 socks, EV3-17 a jet | bank pictures | – |
| R2 | EV4-10 boots, EV2-06 clown, EV2-05 a hat, EV1-11 nose, EV3-16 a crown; example PW01-17 snake | bank pictures | – |
| R3 | facts: ball action; clothing; behind or under; number; singular or plural | 5 pictures (bank picture when the fact is the word itself) | 5 facts + pictures |
| R4 | EV3-03 jump j_m_, EV3-05 flap f_a_, EV3-09 gloves g_o_es, PW01-08 duck d_ck, E4-05 pen p_n | bank pictures | – |
| R5 | fact (Can you …?), fact (He is …), fact (What is she doing?), fact (I am wearing …), fact (They are …); example fact (example) | – | 6 sentence facts |
| R6 | P4-10/0, fact (What is he doing), P4-13, P4-14, fact (How many); example P4-17/0 | – | 2 pair facts + matrix |
| R7 | facts: running or jumping; ball position; clothes colour; number of balls; action | new scene | scene + 5 facts |
| A1 | S1B-02, S1B-03, S1B-05 | bank pictures | – |
| A2 | S.A2.01, S.A2.02 + 2 new pictures (reuse) | new | pictures/facts |
| A3 | plant-label-v1: new picture + 4 facts | new | pictures/facts |
| B1 | S2B-01 bell, S2B-02 chair, S2B-03 radio, S2B-05 piano, S2B-08 rock, S2B-09 cat, S.B1.04 (reuse) | bank pictures | – |
| B2 | S.B2.01, S.B2.02, S.B2.03, S.B2.04 (reuse) | bank pictures | – |
| C1 | S3B-02 door, S3B-03 bottle, S3B-05 cup, S3B-07 band | bank pictures | – |
| C2 | S3C-02 Cloth at top right, S3C-05 band, S3C-06 rock, S3E-01 Umbrella: | bank pictures | – |
| C3 | bend-twist-v1: new picture + 2 facts | new | pictures/facts |
| O1 | P1-06 “What can you do?” | bank | – |
| O2 | P2C-05 “What colour is it?” + P2N-15 “What number is it?” | bank | – |
| O3 | PW10-04 “Look and say the word.” | bank | – |
| O4 | P5W-07 “Where’s the rubber?” | bank | – |
| O5 | P4R-02 “Mime a hobby: Your friend guesses your action.” | bank | – |
| O6 | P6-04 “Child • water” | bank | – |
| O7 | PC1-04 “What do plants need to grow well?” | bank | – |
| O8 | PC2-04 “What happens to sound as you move far away?” | bank | – |
| O9 | PC3-04 “Show bend, twist, stretch and compress.” | bank | – |

### Mock Test 7 · Little Explorers (seed 7079)

| Cell | Candidates (bank ids) | Pictures | Gap |
|---|---|---|---|
| L1 | facts: cutting paper; making a puppet; drawing a picture; clapping; next to the tent | new scene | scene + MP3 + 6 facts + 7 names |
| L2 | facts: paper square – red; triangle – green; star – yellow; rectangle – blue; diamond – pink | new scene | scene + MP3 + 6 facts |
| R1 | EV2-07 princess, EV2-08 king, EV3-12 a warm coat, EV2-11 cook, EV4-03 a diamond, EV4-05 a star, EV4-09 an elf, EV3-18 a bridge | bank pictures | – |
| R2 | EV4-01 a triangle, EV3-11 a raincoat, EV4-02 a square, PW01-10 fish, PW01-03 cat; example PW04-05 box | bank pictures | – |
| R3 | facts: shape; making; object; colours; position | 5 pictures (bank picture when the fact is the word itself) | 5 facts + pictures |
| R4 | EV2-09 superhero s_p_rh_r_, EV4-06 a tent t_n_, EV3-04 run r_n, EV2-15 hen h_n, E4-08 bed b_d | bank pictures | – |
| R5 | fact (Let’s make …), fact (What shape is …?), fact (She is …), fact (The … is on …), fact (What are you making?); example fact (example) | – | 6 sentence facts |
| R6 | EA-06, EA-08, fact (Where is), P4-09/0, P4-16/0; example P4-04/0 | – | 1 pair facts + matrix |
| R7 | facts: number of shapes; puppet; triangle colour; thing next to the box; child making a craft | new scene | scene + 5 facts |
| A1 | S1B-01, S1B-04, S1B-06 | bank pictures | – |
| A2 | S1C-01, S1C-04 | bank pictures | – |
| A3 | plant-label-v1: new picture + 4 facts | new | pictures/facts |
| B1 | S2B-03 radio, S2B-04 sun, S2B-06 notebook, S2B-07 phone, S2B-09 cat, S.B1.01, S.B1.05 (reuse) | bank pictures | – |
| B2 | S2D-01 Thunder, S2D-04 Soft footsteps, S2D-05 A big drum played loudly, S2D-06 A quiet ticking clock | bank pictures | – |
| C1 | S.C1.01, S.C1.02, S.C1.03, S.C1.04 + 4 new pictures (reuse) | new | pictures/facts |
| C2 | S.C2.01, S.C2.02, S.C2.03, S.C2.04 + 4 new pictures (reuse) | new | pictures/facts |
| C3 | bend-twist-v1: new picture + 2 facts | new | pictures/facts |
| O1 | P1-04 “What food do you like?” | bank | – |
| O2 | P2C-06 “What colour is it?” + P2N-20 “What number is it?” | bank | – |
| O3 | P5B-01 “Say each word, then say another word from the same group.” | bank | – |
| O4 | P5M-07 “Two or more?” | bank | – |
| O5 | P4R-01 “Food shop: Offer a friend a banana or a pear. Take turns saying Yes, please. or No, thank you.” | bank | – |
| O6 | P6-02 “Robot • arms” | bank | – |
| O7 | PC1-05 “Which part takes in water?” | bank | – |
| O8 | PC2-05 “How can we protect our ears?” | bank | – |
| O9 | PC3-05 “What does reuse mean?” | bank | – |

## Skeleton

`npm run mock-tests -- --dry-run` trên blueprint đủ 5 bộ (task 4.3): 5 × (9 English + 8 Science + 9 Speaking) = 130 ô, mỗi ô "ok" hoặc liệt kê đúng thứ còn thiếu; không ô nào bị bỏ qua.

```text

m3: 19/26 cells compile
  English  L1  listen-match-v1        needs: M3.L1: missing picture; M3.L1: missing recording; M3.L1 example: missing example fact; M3.L1.01 (writing): missing fact; M3.L1.02 (reading a book): missing fact; M3.L1.03 (drawing): missing fact; M3.L1.04 (shirt, standing): missing fact; M3.L1.05 (sitting next to the desk): missing fact
  English  L2  listen-colour-v1       needs: M3.L2: missing picture; M3.L2: missing recording; M3.L2 example: missing example fact; M3.L2.01 (pencil – blue): missing fact; M3.L2.02 (rubber – pink): missing fact; M3.L2.03 (ruler – green): missing fact; M3.L2.04 (bag – orange): missing fact; M3.L2.05 (book – purple): missing fact
  English  R1  word-choice-v1         ok (8)
  English  R2  spell-letters-v1       ok (5)
  English  R3  picture-statement-v1   needs: M3.R3.01 (shape): missing fact; M3.R3.02 (clothing (she)): missing fact; M3.R3.03 (action (he)): missing fact; M3.R3.04 (ball under the chair): missing fact; M3.R3.05 (plural objects): missing fact
  English  R4  mask-v1                ok (5)
  English  R5  word-order-v1          needs: M3.R5.02 (Where …?): missing fact; M3.R5.04 (He is …): missing fact; M3.R5.05 (They are …): missing fact
  English  R6  qa-match-v1            needs: M3.R6: missing compatibility matrix fact
  English  R7  shared-scene-yesno-v1  needs: M3.R7: missing scene picture; M3.R7.01 (number of chairs): missing fact; M3.R7.02 (things on the desk): missing fact; M3.R7.03 (child writing): missing fact; M3.R7.04 (shirt colour): missing fact; M3.R7.05 (thing under the chair): missing fact
  Science  A1  science-bank-v1        ok (3)
  Science  A2  science-bank-v1        ok (2)
  Science  A3  plant-label-v1         needs: M3.S.A3: missing plant picture; M3.S.A3.01 (Plant form A: flower): missing fact; M3.S.A3.02 (Plant form A: leaf): missing fact; M3.S.A3.03 (Plant form A: stem): missing fact; M3.S.A3.04 (Plant form A: roots): missing fact
  Science  B1  science-bank-v1        ok (7)
  Science  B2  science-bank-v1        ok (4)
  Science  C1  science-bank-v1        ok (4)
  Science  C2  science-bank-v1        ok (4)
  Science  C3  science-bank-v1        ok (2)
  Speaking O1  oral-card-v1           ok (1)
  Speaking O2  oral-card-v1           ok (1)
  Speaking O3  oral-card-v1           ok (1)
  Speaking O4  oral-card-v1           ok (1)
  Speaking O5  oral-card-v1           ok (1)
  Speaking O6  oral-card-v1           ok (1)
  Speaking O7  oral-card-v1           ok (1)
  Speaking O8  oral-card-v1           ok (1)
  Speaking O9  oral-card-v1           ok (1)
m4: 18/26 cells compile
  English  L1  listen-match-v1        needs: M4.L1: missing picture; M4.L1: missing recording; M4.L1 example: missing example fact; M4.L1.01 (next to the tractor): missing fact; M4.L1.02 (feeding the hens): missing fact; M4.L1.03 (next to the goat): missing fact; M4.L1.04 (wearing boots): missing fact; M4.L1.05 (next to the horse): missing fact
  English  L2  listen-colour-v1       needs: M4.L2: missing picture; M4.L2: missing recording; M4.L2 example: missing example fact; M4.L2.01 (hat – yellow): missing fact; M4.L2.02 (boots – brown): missing fact; M4.L2.03 (tractor – red): missing fact; M4.L2.04 (shirt – blue): missing fact; M4.L2.05 (box – green): missing fact
  English  R1  word-choice-v1         ok (8)
  English  R2  spell-letters-v1       ok (5)
  English  R3  picture-statement-v1   needs: M4.R3.01 (animal): missing fact; M4.R3.02 (position next to): missing fact; M4.R3.03 (wearing boots): missing fact; M4.R3.04 (feeding): missing fact; M4.R3.05 (singular or plural): missing fact
  English  R4  mask-v1                ok (5)
  English  R5  word-order-v1          needs: M4.R5.04 (Let’s + verb): missing fact; M4.R5.05 (Can …?): missing fact; M4.R5 example: missing fact
  English  R6  qa-match-v1            needs: M4.R6.03 (Where is): missing fact; M4.R6: missing compatibility matrix fact
  English  R7  shared-scene-yesno-v1  needs: M4.R7: missing scene picture; M4.R7.01 (number of animals): missing fact; M4.R7.02 (tractor position): missing fact; M4.R7.03 (hat colour): missing fact; M4.R7.04 (animal eating): missing fact; M4.R7.05 (child feeding): missing fact
  Science  A1  science-bank-v1        ok (3)
  Science  A2  science-bank-v1        ok (2)
  Science  A3  plant-label-v1         needs: M4.S.A3: missing plant picture; M4.S.A3.01 (Plant form B: flower): missing fact; M4.S.A3.02 (Plant form B: leaf): missing fact; M4.S.A3.03 (Plant form B: stem): missing fact; M4.S.A3.04 (Plant form B: roots): missing fact
  Science  B1  science-bank-v1        ok (7)
  Science  B2  science-bank-v1        ok (4)
  Science  C1  science-bank-v1        ok (4)
  Science  C2  science-bank-v1        ok (4)
  Science  C3  bend-twist-v1          needs: M4.S.C3.01 (Form B: bent): missing fact; M4.S.C3.02 (Form B: twisted): missing fact
  Speaking O1  oral-card-v1           ok (1)
  Speaking O2  oral-card-v1           ok (1)
  Speaking O3  oral-card-v1           ok (1)
  Speaking O4  oral-card-v1           ok (1)
  Speaking O5  oral-card-v1           ok (1)
  Speaking O6  oral-card-v1           ok (1)
  Speaking O7  oral-card-v1           ok (1)
  Speaking O8  oral-card-v1           ok (1)
  Speaking O9  oral-card-v1           ok (1)
m5: 15/26 cells compile
  English  L1  listen-match-v1        needs: M5.L1: missing picture; M5.L1: missing recording; M5.L1 example: missing example fact; M5.L1.01 (reading a story): missing fact; M5.L1.02 (next to the window): missing fact; M5.L1.03 (sleeping): missing fact; M5.L1.04 (next to the sofa): missing fact; M5.L1.05 (listening to music): missing fact
  English  L2  listen-colour-v1       needs: M5.L2: missing picture; M5.L2: missing recording; M5.L2 example: missing example fact; M5.L2.01 (lamp – yellow): missing fact; M5.L2.02 (chair – red): missing fact; M5.L2.03 (box – purple): missing fact; M5.L2.04 (rug – green): missing fact; M5.L2.05 (clock – blue): missing fact
  English  R1  word-choice-v1         ok (8)
  English  R2  spell-letters-v1       ok (5)
  English  R3  picture-statement-v1   needs: M5.R3.01 (in or on): missing fact; M5.R3.02 (room): missing fact; M5.R3.03 (number): missing fact; M5.R3.04 (big or small): missing fact; M5.R3.05 (action): missing fact
  English  R4  mask-v1                ok (5)
  English  R5  word-order-v1          needs: M5.R5.01 (Where are …?): missing fact; M5.R5.02 (There is …): missing fact; M5.R5.03 (They are …): missing fact; M5.R5.04 (What can …?): missing fact; M5.R5 example: missing fact
  English  R6  qa-match-v1            needs: M5.R6.05 (What’s she doing): missing fact; M5.R6: missing compatibility matrix fact
  English  R7  shared-scene-yesno-v1  needs: M5.R7: missing scene picture; M5.R7.01 (lamp): missing fact; M5.R7.02 (number of chairs): missing fact; M5.R7.03 (book on the table): missing fact; M5.R7.04 (person sitting): missing fact; M5.R7.05 (box colour): missing fact
  Science  A1  science-bank-v1        needs: M5.S.A1.01: missing variant picture; M5.S.A1.02: missing variant picture; M5.S.A1.03: missing variant picture
  Science  A2  science-bank-v1        ok (2)
  Science  A3  plant-label-v1         needs: M5.S.A3: missing plant picture; M5.S.A3.01 (Plant form C: flower): missing fact; M5.S.A3.02 (Plant form C: leaf): missing fact; M5.S.A3.03 (Plant form C: stem): missing fact; M5.S.A3.04 (Plant form C: roots): missing fact
  Science  B1  science-bank-v1        ok (7)
  Science  B2  science-bank-v1        ok (4)
  Science  C1  science-bank-v1        needs: M5.S.C1.01: missing variant picture; M5.S.C1.02: missing variant picture; M5.S.C1.03: missing variant picture; M5.S.C1.04: missing variant picture
  Science  C2  science-bank-v1        ok (4)
  Science  C3  bend-twist-v1          needs: M5.S.C3.01 (Form C: bent): missing fact; M5.S.C3.02 (Form C: twisted): missing fact
  Speaking O1  oral-card-v1           ok (1)
  Speaking O2  oral-card-v1           ok (1)
  Speaking O3  oral-card-v1           ok (1)
  Speaking O4  oral-card-v1           ok (1)
  Speaking O5  oral-card-v1           ok (1)
  Speaking O6  oral-card-v1           needs: M5.O6: missing picture
  Speaking O7  oral-card-v1           ok (1)
  Speaking O8  oral-card-v1           ok (1)
  Speaking O9  oral-card-v1           ok (1)
m6: 17/26 cells compile
  English  L1  listen-match-v1        needs: M6.L1: missing picture; M6.L1: missing recording; M6.L1 example: missing example fact; M6.L1.01 (running): missing fact; M6.L1.02 (jumping): missing fact; M6.L1.03 (kicking a ball): missing fact; M6.L1.04 (catching a ball): missing fact; M6.L1.05 (throwing a ball): missing fact
  English  L2  listen-colour-v1       needs: M6.L2: missing picture; M6.L2: missing recording; M6.L2 example: missing example fact; M6.L2.01 (cap – brown): missing fact; M6.L2.02 (ball – orange): missing fact; M6.L2.03 (shorts – blue): missing fact; M6.L2.04 (shoes – green): missing fact; M6.L2.05 (T-shirt – purple): missing fact
  English  R1  word-choice-v1         ok (8)
  English  R2  spell-letters-v1       ok (5)
  English  R3  picture-statement-v1   needs: M6.R3.01 (ball action): missing fact; M6.R3.02 (clothing): missing fact; M6.R3.03 (behind or under): missing fact; M6.R3.04 (number): missing fact; M6.R3.05 (singular or plural): missing fact
  English  R4  mask-v1                ok (5)
  English  R5  word-order-v1          needs: M6.R5.01 (Can you …?): missing fact; M6.R5.02 (He is …): missing fact; M6.R5.03 (What is she doing?): missing fact; M6.R5.04 (I am wearing …): missing fact; M6.R5.05 (They are …): missing fact; M6.R5 example: missing fact
  English  R6  qa-match-v1            needs: M6.R6.02 (What is he doing): missing fact; M6.R6.05 (How many): missing fact; M6.R6: missing compatibility matrix fact
  English  R7  shared-scene-yesno-v1  needs: M6.R7: missing scene picture; M6.R7.01 (running or jumping): missing fact; M6.R7.02 (ball position): missing fact; M6.R7.03 (clothes colour): missing fact; M6.R7.04 (number of balls): missing fact; M6.R7.05 (action): missing fact
  Science  A1  science-bank-v1        ok (3)
  Science  A2  science-bank-v1        needs: M6.S.A2.01: missing variant picture; M6.S.A2.02: missing variant picture
  Science  A3  plant-label-v1         needs: M6.S.A3: missing plant picture; M6.S.A3.01 (Plant form D: flower): missing fact; M6.S.A3.02 (Plant form D: leaf): missing fact; M6.S.A3.03 (Plant form D: stem): missing fact; M6.S.A3.04 (Plant form D: roots): missing fact
  Science  B1  science-bank-v1        ok (7)
  Science  B2  science-bank-v1        ok (4)
  Science  C1  science-bank-v1        ok (4)
  Science  C2  science-bank-v1        ok (4)
  Science  C3  bend-twist-v1          needs: M6.S.C3.01 (Form D: bent): missing fact; M6.S.C3.02 (Form D: twisted): missing fact
  Speaking O1  oral-card-v1           ok (1)
  Speaking O2  oral-card-v1           ok (1)
  Speaking O3  oral-card-v1           ok (1)
  Speaking O4  oral-card-v1           ok (1)
  Speaking O5  oral-card-v1           ok (1)
  Speaking O6  oral-card-v1           ok (1)
  Speaking O7  oral-card-v1           ok (1)
  Speaking O8  oral-card-v1           ok (1)
  Speaking O9  oral-card-v1           ok (1)
m7: 16/26 cells compile
  English  L1  listen-match-v1        needs: M7.L1: missing picture; M7.L1: missing recording; M7.L1 example: missing example fact; M7.L1.01 (cutting paper): missing fact; M7.L1.02 (making a puppet): missing fact; M7.L1.03 (drawing a picture): missing fact; M7.L1.04 (clapping): missing fact; M7.L1.05 (next to the tent): missing fact
  English  L2  listen-colour-v1       needs: M7.L2: missing picture; M7.L2: missing recording; M7.L2 example: missing example fact; M7.L2.01 (paper square – red): missing fact; M7.L2.02 (triangle – green): missing fact; M7.L2.03 (star – yellow): missing fact; M7.L2.04 (rectangle – blue): missing fact; M7.L2.05 (diamond – pink): missing fact
  English  R1  word-choice-v1         ok (8)
  English  R2  spell-letters-v1       ok (5)
  English  R3  picture-statement-v1   needs: M7.R3.01 (shape): missing fact; M7.R3.02 (making): missing fact; M7.R3.03 (object): missing fact; M7.R3.04 (colours): missing fact; M7.R3.05 (position): missing fact
  English  R4  mask-v1                ok (5)
  English  R5  word-order-v1          needs: M7.R5.01 (Let’s make …): missing fact; M7.R5.02 (What shape is …?): missing fact; M7.R5.03 (She is …): missing fact; M7.R5.04 (The … is on …): missing fact; M7.R5.05 (What are you making?): missing fact; M7.R5 example: missing fact
  English  R6  qa-match-v1            needs: M7.R6.03 (Where is): missing fact; M7.R6: missing compatibility matrix fact
  English  R7  shared-scene-yesno-v1  needs: M7.R7: missing scene picture; M7.R7.01 (number of shapes): missing fact; M7.R7.02 (puppet): missing fact; M7.R7.03 (triangle colour): missing fact; M7.R7.04 (thing next to the box): missing fact; M7.R7.05 (child making a craft): missing fact
  Science  A1  science-bank-v1        ok (3)
  Science  A2  science-bank-v1        ok (2)
  Science  A3  plant-label-v1         needs: M7.S.A3: missing plant picture; M7.S.A3.01 (Plant form E: flower): missing fact; M7.S.A3.02 (Plant form E: leaf): missing fact; M7.S.A3.03 (Plant form E: stem): missing fact; M7.S.A3.04 (Plant form E: roots): missing fact
  Science  B1  science-bank-v1        ok (7)
  Science  B2  science-bank-v1        ok (4)
  Science  C1  science-bank-v1        needs: M7.S.C1.01: missing variant picture; M7.S.C1.02: missing variant picture; M7.S.C1.03: missing variant picture; M7.S.C1.04: missing variant picture
  Science  C2  science-bank-v1        needs: M7.S.C2.01: missing variant picture; M7.S.C2.02: missing variant picture; M7.S.C2.03: missing variant picture; M7.S.C2.04: missing variant picture
  Science  C3  bend-twist-v1          needs: M7.S.C3.01 (Form E: bent): missing fact; M7.S.C3.02 (Form E: twisted): missing fact
  Speaking O1  oral-card-v1           ok (1)
  Speaking O2  oral-card-v1           ok (1)
  Speaking O3  oral-card-v1           ok (1)
  Speaking O4  oral-card-v1           ok (1)
  Speaking O5  oral-card-v1           ok (1)
  Speaking O6  oral-card-v1           ok (1)
  Speaking O7  oral-card-v1           ok (1)
  Speaking O8  oral-card-v1           ok (1)
  Speaking O9  oral-card-v1           ok (1)
```
