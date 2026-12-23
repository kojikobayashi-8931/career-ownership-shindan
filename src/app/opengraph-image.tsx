import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "年末年始 法改正チェック｜2026年を振り返り、2027年に備える 人事・採用・労務 法改正理解度テスト（全40問・4択形式・約15〜20分）";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

/**
 * SNSシェア用の画像（版: 2）
 * 差し替えるときは src/assets/ogp.png（1200×630）を入れ替え、twitter-image.tsx とあわせて版の番号を増やす。
 */
export default async function OgImage() {
  const png = await readFile(join(process.cwd(), "src/assets/ogp.png"));
  return new Response(new Uint8Array(png), { headers: { "Content-Type": contentType } });
}
