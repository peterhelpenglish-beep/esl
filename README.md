# Everyday English

Web app tĩnh để tự học tiếng Anh giao tiếp từ A1 tới B2 qua 48 tình huống thật. Không cần tài khoản, không cần máy chủ, không cần build. Khung bài học kế thừa từ [ielts-learning](https://github.com/peterhelpenglish-beep/ielts-learning).

Mã nguồn và giao diện bằng tiếng Anh, có chú thích tiếng Việt nhỏ ở A1 và A2. Phần hướng dẫn và giải thích bằng tiếng Việt, nằm trong `data/`.

## Đang có gì

| Phần | Trạng thái |
|---|---|
| Danh sách 48 tình huống, kèm điểm ngữ pháp và chủ đề từ vựng của từng bài | Xong |
| 10 bài A1 và bài A2.1, đủ 4 bước | Xong, cần giáo viên đọc lại |
| Sổ ôn, luyện ngẫu nhiên, kiểm tra chặng, sổ tay | Xong |
| 37 bài còn lại (A2.2 trở đi) | Đang soạn, hiện "Coming soon" |

Tên app "Everyday English" là tên tạm. Đổi ở `<title>` và `.brand` trong `index.html`.

## Một bài học

1. **Understand:** nghe hội thoại, 12 từ, 8 câu then chốt, một điểm ngữ pháp.
2. **Practice:** luyện từ, luyện ngữ pháp, nghe chi tiết, đọc, luyện âm, nhại từng câu, chép chính tả.
3. **Handle it:** bẫy, khi bị bí, lỗi hay gặp.
4. **Use it:** 6 tình huống phản xạ nhanh, đóng vai, viết, nhiệm vụ cuối.

Một bài thành **Can do** khi đúng từ 80% câu hỏi nghe, đọc và ngữ pháp, đã làm nhiệm vụ cuối, và làm lại được sau ít nhất 7 ngày. App không chấm nói và viết: người học nghe lại mình, so với bài mẫu và tự soát.

## Ôn tập

- **Sổ ôn.** Làm xong phần Word practice, 12 từ, 8 câu và 6 tình huống nhanh của bài tự vào sổ. Mỗi mục quay lại sau 1, 3, 7, 16 rồi 35 ngày; sai thì quay về 1 ngày. Từ khó dần theo số lần đúng: nghe chọn nghĩa, nhìn nghĩa chọn từ, rồi tự viết vào câu. Câu thì phải nói ra miệng trước khi xem đáp án.
- **Câu sai** ở phần nghe, đọc, ngữ pháp quay lại sau 1, 3, 7 ngày. Đúng ba lần liên tiếp thì được xoá.
- **Tình huống ngẫu nhiên** lấy một vai diễn từ các bài đã học, ưu tiên vai ít làm.
- **Kiểm tra chặng** trộn ngữ pháp và từ vựng của nửa cấp hoặc cả cấp, mỗi lần một đề khác. Tự xuất hiện khi mọi bài trong chặng đã `ready`.

Các câu hỏi ôn từ và đề kiểm tra được tạo từ `words` và `grammar.questions`, nên thêm bài mới là phần ôn tập có thêm nội dung.

## Cấu trúc

| Tệp | Chứa gì |
|---|---|
| `data/units.json` | bốn cấp và 48 tình huống, `focus` là điểm ngữ pháp, `topic` là chủ đề từ vựng. `"ready": true` thì bài mới mở được |
| `data/a2/01.json` | nội dung một bài, đây cũng là mẫu để soạn bài mới |
| `data/a2/01.audio.json` | bản ghi nào thuộc câu nào, do công cụ tạo, không sửa tay |
| `data/notes.vi.json` | các đoạn tiếng Việt chung và chú thích của nút bấm (`ui`) |
| `js/` | `main.js` điều hướng, `home.js` trang chủ và danh sách, `unit.js` bài học, `quiz.js` câu hỏi, `roleplay.js` đóng vai và nhiệm vụ cuối, `progress.js` tiến độ và bước tiếp theo, `review.js` sổ ôn, luyện ngẫu nhiên, kiểm tra chặng, `deck.js` lịch nhắc lại, `words.js` tạo câu hỏi từ vựng, `notebook.js` sổ tay, `player.js` phát, `record.js` ghi âm, `dictation.js` chép chính tả |
| `tools/make_audio.py` | tạo giọng đọc |
| `check.py` | soát nội dung |

## Thêm một bài

1. Chép `data/a2/01.json` thành tệp mới, ví dụ `data/a2/02.json`, đổi `id` thành `a2-02` rồi thay nội dung. Giờ, giá tiền, số điện thoại và mã số được đọc đúng tự động. Chỗ nào vẫn đọc sai thì thêm `say` (lời để máy đọc) hoặc `modelSay`.
2. Tạo giọng đọc: `python3 tools/make_audio.py a2-02 <thư mục chứa mô hình>`. Cách tải mô hình ghi ở đầu tệp đó.
3. Thêm `"ready": true` cho bài đó trong `data/units.json`.
4. Chạy `python3 check.py`. Công cụ báo lỗi khi thiếu phần nào của khuôn, câu bằng chứng không có trong bài, giọng đọc chưa khớp lời, hoặc tiếng Việt nằm sai chỗ.

Khi viết phần đóng vai, nhớ là app không hiểu người học nói gì. Câu tiếp theo của người kia phải hợp lý dù người học đồng ý, từ chối hay hỏi lại.

Chạy thử trên máy: `npx http-server` trong thư mục này. `python3 -m http.server` cũng chạy được nhưng không tua được bản ghi.

## Nguồn và giấy phép

Hội thoại, email, câu hỏi và bài mẫu tự soạn; người và địa điểm là hư cấu. Cấp độ dựa theo [thang CEFR của Hội đồng châu Âu](https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale). Giọng đọc do Kokoro-82M (Apache 2.0) tạo ra. Phông Overpass và Source Serif 4 dùng giấy phép OFL, bản giấy phép nằm trong `fonts/`.
