# Hướng dẫn cho AI chỉnh sửa dự án ChibiForm 3D

- Stack: React 19 + TypeScript + Three.js + Vite 8 + Tailwind 4. Đọc README.md để biết vai trò từng file trong `src/`.
- Chạy thử: `npm ci` rồi `npm run dev` (cổng 3000).
- TRƯỚC KHI commit phải chạy `npm run lint` (tsc) và `npm run build`, cả hai phải pass.
- Không đổi `base: './'` trong `vite.config.ts` (cần để chạy được trên GitHub Pages).
- Thêm trang phục: sửa `src/types/character.ts` + `src/data/wardrobe.ts` + `src/three/textures.ts`/`CharacterBuilder.ts`.
- Đẩy lên nhánh `main` là GitHub Actions tự build và deploy lên GitHub Pages.
