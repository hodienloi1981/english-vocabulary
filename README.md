# Wordly · Học từ vựng tiếng Anh A2

[**Mở trang học từ vựng**](https://hodienloi1981.github.io/english-vocabulary/)

Website tĩnh dùng HTML, CSS và JavaScript thuần. Bộ mẫu gồm 30 từ và cụm từ thuộc 3 chủ đề **Sinh hoạt hằng ngày**, **Học tập** và **Đi lại**. Không cần cài Node.js hay cơ sở dữ liệu.

## 1. Chạy trên máy cá nhân

Cài Git và Python 3. Trên macOS hoặc Linux, mở Terminal và chạy:

```bash
git clone https://github.com/hodienloi1981/english-vocabulary.git
cd english-vocabulary
python3 -m http.server 8000 --bind 127.0.0.1
```

Trên Windows, thay lệnh cuối bằng `py -m http.server 8000 --bind 127.0.0.1`. Mở [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Dừng máy chủ bằng Ctrl + C. Nếu dùng VS Code, có thể chọn **Open with Live Server** trên tệp `index.html`.

Mở trực tiếp bằng cách nhấp đúp vào HTML có thể khiến trình duyệt chặn `fetch()` khi đọc tệp JSON cục bộ.

## 2. Xây dựng từng phần

| Tệp | Cách triển khai |
| --- | --- |
| [data/vocabulary.json](data/vocabulary.json) | Tạo mảng các đối tượng. Mỗi đối tượng biểu diễn một thẻ học. |
| [index.html](index.html) | Dùng các phần tử HTML có `id` để làm vị trí hiển thị. Nạp JavaScript với `defer` để đợi trình duyệt phân tích HTML. |
| [css/style.css](css/style.css) | Dùng CSS Grid chia thẻ học và danh sách thành hai cột. Dùng media query để chuyển về một cột trên màn hình hẹp. |
| [js/app.js](js/app.js) | Tải JSON, tạo danh sách chủ đề, hiển thị từ, xử lý sự kiện, chấm trắc nghiệm và lưu tiến độ. |
| [assets/](assets/) | Logo và hình minh họa theo chủ đề, ở định dạng SVG. |
| `.nojekyll` | Tệp rỗng để GitHub Pages phục vụ trực tiếp các tệp tĩnh. |

### Từ dữ liệu đến giao diện

Đây là ví dụ rút gọn để hiểu luồng xử lý. Dự án đã có sẵn phiên bản đầy đủ trong `js/app.js`.

```javascript
async function showFirstWord() {
  const response = await fetch("./data/vocabulary.json");
  if (!response.ok) throw new Error("HTTP " + response.status);
  const words = await response.json();
  document.getElementById("word").textContent = words[0].word;
  document.getElementById("meaning").textContent = words[0].meaning;
}
showFirstWord().catch(console.error);
```

Dùng đường dẫn tương đối `./data/vocabulary.json` để trình duyệt tìm tệp trong chính thư mục dự án. Nếu viết `/data/vocabulary.json`, trình duyệt sẽ tìm ở gốc tên miền và bỏ qua `/english-vocabulary/`.

Đọc mã từ hàm `init()` ở cuối tệp. Hàm `loadWords()` kiểm tra dữ liệu, `chooseTopic()` lọc bài, `showCard()` điền nội dung vào HTML. Khi bấm **Xem nghĩa**, `showFace()` thay đổi thuộc tính `hidden`. Khi bấm **Tiếp**, `go()` tăng chỉ số và quay lại thẻ đầu sau thẻ cuối.

## 3. Thêm từ và chủ đề

Mở [tệp dữ liệu](data/vocabulary.json). Đặt dấu phẩy sau đối tượng cuối cùng, rồi chèn đối tượng dưới đây trước dấu `]` kết thúc mảng.

```json
{
  "id": "take-a-shower",
  "topic": "Sinh hoạt hằng ngày",
  "word": "take a shower",
  "ipa": "/teɪk ə ˈʃaʊ.ə/",
  "pos": "Cụm động từ",
  "meaning": "tắm vòi sen",
  "example": "I take a shower after work.",
  "translation": "Tôi tắm vòi sen sau giờ làm.",
  "collocation": "take a quick shower",
  "collocationMeaning": "tắm nhanh bằng vòi sen"
}
```

- Tất cả trường đều là chuỗi có nội dung. Mỗi `id` phải duy nhất và nên giữ nguyên khi sửa từ, vì ứng dụng lưu tiến độ theo `id`.
- Đặt `topic` trùng chính xác tên chủ đề để thêm từ vào bài hiện có. Dùng tên mới để tạo bài mới. Hình quyển sách được dùng mặc định cho bài mới.
- Dùng dấu ngoặc kép. Không đặt dấu phẩy sau phần tử cuối cùng. Lưu tệp với mã hóa UTF-8.
- Kiểm tra cú pháp bằng `python3 -m json.tool data/vocabulary.json > /dev/null` trên macOS hoặc Linux. Sau đó tải lại trang và kiểm tra chủ đề có 11 thẻ.

## 4. Thử các chức năng

1. Chọn **Sinh hoạt hằng ngày** và mở thẻ **wake up**. Bấm **Xem nghĩa** để xem nghĩa, câu ví dụ, bản dịch và cụm từ thường dùng.
2. Nhấn mũi tên trái hoặc phải để chuyển thẻ, phím S để nghe phát âm. Phím Space lật thẻ khi bạn không đặt tiêu điểm bàn phím lên nút khác. Phát âm dùng giọng tiếng Anh có sẵn trên thiết bị, ưu tiên tiếng Anh Anh.
3. Chọn **Đã nhớ** và biểu tượng dấu trang. Tải lại trang rồi mở **Đã lưu**. Tiến độ nằm trong `localStorage` của trình duyệt, không đồng bộ giữa các thiết bị hay giữa localhost và GitHub Pages. Xóa dữ liệu trang sẽ xóa tiến độ.
4. Trong **Kho từ**, tìm `thuc giac` để kiểm tra tìm kiếm không dấu. Bấm vào kết quả để quay về thẻ tương ứng.
5. Trong **Trắc nghiệm**, trả lời từng câu. Mỗi câu dùng tối đa bốn nghĩa khác nhau. Khi kết thúc, chọn **Ôn câu sai** để chỉ làm lại các câu đã sai. Kết quả trắc nghiệm độc lập với nút **Đã nhớ**.

## 5. Commit và xuất bản bằng GitHub Pages

Nếu dùng kho này, hãy cập nhật từ thư mục đã clone ở bước 1. Sau khi thêm từ và chạy thử:

```bash
git status
git diff -- data/vocabulary.json
git add data/vocabulary.json
git commit -m "Thêm cụm từ take a shower vào bài sinh hoạt"
git push origin master
```

Nếu muốn tạo một bản riêng, hãy fork kho này về tài khoản của mình, clone bản fork và dùng tên nhánh của bản fork. Để thiết lập Pages lần đầu:

1. Mở **Settings → Pages** của kho. Tại **Build and deployment**, chọn **Deploy from a branch**.
2. Chọn nhánh chứa `index.html` (kho này dùng `master`) và thư mục **/(root)**. Bấm **Save**.
3. Theo dõi quá trình triển khai trong **Actions**. Khi thành công, vào **Settings → Pages → Visit site**.
4. Lần sau chỉ cần push lên đúng nhánh, GitHub sẽ triển khai lại. Trang công khai nên chỉ đưa dữ liệu có thể chia sẻ vào JSON.

Nếu báo lỗi 404, kiểm tra tên tệp, chữ hoa và chữ thường, vị trí `index.html` và nhánh đã chọn. Nếu chỉ thiếu từ, kiểm tra yêu cầu `vocabulary.json` trong **Developer Tools → Network** và thông báo lỗi trên trang.

[Tài liệu chính thức về nguồn xuất bản GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
