import { toPng } from "html-to-image";

export async function exportPosterPng(node: HTMLElement, filename: string) {
  await document.fonts.ready;

  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );

  const dataUrl = await Promise.race([
    toPng(node, {
      // 票根模板评论过长时画布会自动加高，以节点实际尺寸导出
      width: node.offsetWidth || 1242,
      height: node.offsetHeight || 1660,
      pixelRatio: 1,
      cacheBust: true,
      // The cover CDN rejects requests that carry a Referer header.
      fetchRequestInit: { referrerPolicy: "no-referrer" },
      style: { transform: "none", margin: "0", position: "static" },
    }),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error("导出超时，请检查封面图片能否正常加载")), 60000);
    }),
  ]);

  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
