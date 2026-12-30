// 公開版（受試者用）：沒有測試模式，也沒有檢查頁。luna-world 專案的正式部署會是公開版。
export const PUBLIC = process.env.LUNA_PUBLIC === '1' || process.env.VERCEL_ENV === 'production';
