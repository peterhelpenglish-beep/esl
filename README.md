# Everyday English

Web app tĩnh để tự học tiếng Anh giao tiếp từ A1 tới B2 qua 48 tình huống thật. Không cần tài khoản, không cần máy chủ, không cần build. Khung bài học kế thừa từ [ielts-learning](https://github.com/peterhelpenglish-beep/ielts-learning).

Mã nguồn và giao diện bằng tiếng Anh, có chú thích tiếng Việt nhỏ ở A1 và A2. Phần hướng dẫn và giải thích bằng tiếng Việt, nằm trong `data/`.

## Đang có gì

| Phần | Trạng thái |
|---|---|
| Danh sách 48 tình huống, chia nhánh Công sở và Trường học từ B1 | Xong |
| Bài mẫu A2.1 Changing a hotel booking, đủ 4 bước | Xong, chờ duyệt khuôn |
| 47 bài còn lại | Đang soạn, hiện "Coming soon" |
| Bài kiểm tra cuối cấp | Chưa làm, cần có đủ bài của một cấp |

Tên app "Everyday English" là tên tạm. Đổi ở `<title>` và `.brand` trong `index.html`.

## Một bài học

1. **Understand:** nghe hội thoại, câu then chốt, ngữ pháp vừa đủ dùng.
2. **Practice:** nghe chi tiết, đọc, luyện âm, nhại từng câu, chép chính tả.
3. **Handle it:** bẫy, khi bị bí, lỗi hay gặp.
4. **Use it:** đóng vai (có gợi ý, không gợi ý, có bất ngờ), viết, nhiệm vụ cuối.

Một bài thành **Can do** khi đúng từ 80% câu hỏi nghe đọc, đã làm nhiệm vụ cuối, và làm lại được sau ít nhất 7 ngày. App không chấm nói và viết: người học nghe lại mình, so với bài mẫu và tự soát.

## Cấu trúc

| Tệp | Chứa gì |
|---|---|
| `data/units.json` | bốn cấp và 48 tình huống. `"ready": true` thì bài mới mở được |
| `data/a2/01.json` | nội dung một bài, đây cũng là mẫu để soạn bài mới |
| `data/a2/01.audio.json` | bản ghi nào thuộc câu nào, do công cụ tạo, không sửa tay |
| `data/notes.vi.json` | các đoạn tiếng Việt chung và chú thích của nút bấm (`ui`) |
| `js/` | `main.js` điều hướng, `home.js` trang chủ và danh sách, `unit.js` bài học, `quiz.js` câu hỏi, `roleplay.js` đóng vai và nhiệm vụ cuối, `progress.js` tiến độ và ôn câu sai, `player.js` phát, `record.js` ghi âm, `dictation.js` chép chính tả |
| `tools/make_audio.py` | tạo giọng đọc |
| `check.py` | soát nội dung |

## Thêm một bài

1. Chép `data/a2/01.json` thành tệp mới, ví dụ `data/a2/02.json`, đổi `id` thành `a2-02` rồi thay nội dung. Số hay chữ viết tắt đọc dễ sai thì thêm `say` (lời để máy đọc) hoặc `modelSay`.
2. Tạo giọng đọc: `python3 tools/make_audio.py a2-02 <thư mục chứa mô hình>`. Cách tải mô hình ghi ở đầu tệp đó.
3. Thêm `"ready": true` cho bài đó trong `data/units.json`.
4. Chạy `python3 check.py`. Công cụ báo lỗi khi thiếu phần nào của khuôn, câu bằng chứng không có trong bài, giọng đọc chưa khớp lời, hoặc tiếng Việt nằm sai chỗ.

Khi viết phần đóng vai, nhớ là app không hiểu người học nói gì. Câu tiếp theo của người kia phải hợp lý dù người học đồng ý, từ chối hay hỏi lại.

Chạy thử trên máy: `npx http-server` trong thư mục này. `python3 -m http.server` cũng chạy được nhưng không tua được bản ghi.

## Nguồn và giấy phép

Hội thoại, email, câu hỏi và bài mẫu tự soạn; người và địa điểm là hư cấu. Cấp độ dựa theo [thang CEFR của Hội đồng châu Âu](https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale). Giọng đọc do Kokoro-82M (Apache 2.0) tạo ra. Phông Overpass và Source Serif 4 dùng giấy phép OFL, bản giấy phép nằm trong `fonts/`.
