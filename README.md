# ChibiForm 3D

Trò chơi 3D dựng nhân vật chibi chuẩn tỷ lệ, phối đồ tự do nam/nữ và không gian nhà 2 tầng nhiều phòng kiểu Avatar Musik.

## Cấu trúc mã nguồn gọn nhẹ (chống phình file)

Toàn bộ phần `src/` được giữ cố định ở **~10 file theo từng chức năng**, không tách mỗi bộ đồ hay mỗi món nội thất thành một file riêng lẻ:

- `src/types/character.ts` — Khai báo toàn bộ kiểu dữ liệu và danh sách ID (tóc, mắt, áo, quần, giày, phụ kiện, sàn, tường...).
- `src/data/wardrobe.ts` — **Kho dữ liệu tập trung**: chứa toàn bộ preset nhân vật, danh sách trang phục, bảng màu, biểu cảm và theme. *Khi thêm 50–100 set mới sau này, chỉ cần thêm dòng dữ liệu vào đây.*
- `src/three/textures.ts` — Vẽ texture 2D bằng Canvas (khuôn mặt, họa tiết áo/váy, gạch/gỗ/tường nhà, biển hiệu) hoàn toàn bằng code, không phụ thuộc file ảnh ngoài.
- `src/three/CharacterBuilder.ts` — Dựng hình khối 3D nhân vật, tóc, trang phục và chuyển động.
- `src/three/StageEnvironment.ts` — Dựng sân vườn, ngoại thất nhà 2 tầng, nội thất chia phòng và hệ thống bấm di chuyển / ẩn tường thông minh.
- `src/components/Viewport3D.tsx` — Khung WebGL, camera, chạm đất để đi, va chạm phòng và tương tác chạm đồ.
- `src/components/HomeToolsOverlay.tsx` — Icon điện thoại góc trên phải, menu ứng dụng và tủ Decor nhà (hiện khi vào trong nhà).
- `src/components/WardrobeModal.tsx` — Tủ quần áo cỡ lớn tối ưu màn vuông/dọc, có khung xem trước 3D bên trái và nút Phối Ngẫu Nhiên.
- `src/App.tsx` — Trạng thái tổng thể và lưu đồ (`localStorage`).

> **Quy tắc mở rộng sau này**: Thêm set đồ -> cập nhật `types/character.ts` + `data/wardrobe.ts` + `three/textures.ts` / `CharacterBuilder.ts`. Thêm nội thất/decor phòng -> dùng 1 file kho dữ liệu chung `src/data/decor.ts` thay vì tạo hàng chục file lẻ, giúp cả dự án luôn gọn dưới 15 file nguồn để kéo thả lên GitHub trong 1 bước.

## GitHub Actions tự động (`.github/workflows/ci-deploy.yml`)

Mỗi lần bạn đẩy code hoặc kéo thả cập nhật vào nhánh `main`, GitHub Actions sẽ tự động:
1. Kiểm tra lỗi TypeScript (`npm run lint`)
2. Build bản chạy web (`npm run build`)
3. Xuất bản lên GitHub Pages (`Settings -> Pages -> Source: GitHub Actions`)
