export type ShareService = "linkedin" | "x" | "facebook";

/**
 * 各SNSの投稿画面を開くURL。
 * LinkedIn と Facebook は文章を渡せず、URL の OGP（タイトル・画像）が表示される。
 */
export function shareHref(service: ShareService, url: string, text: string): string {
  const u = encodeURIComponent(url);
  switch (service) {
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case "x":
      return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${u}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
  }
}
