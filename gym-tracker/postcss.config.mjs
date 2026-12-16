// Tailwind v4 cho webpack (next dev/build --webpack).
// Cần vì máy bật Smart App Control chặn SWC native → dùng @next/swc-wasm-nodejs, chỉ chạy được với webpack.
// Nếu sau này quay lại Turbopack: xóa file này (Turbopack đã có loader @tailwindcss/turbopack trong next.config.ts).
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
