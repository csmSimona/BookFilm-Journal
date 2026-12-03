import { NextResponse } from "next/server";

/**
 * 封面代理：把外链图片经服务端抓取后以同源地址返回，
 * 供前端 canvas 读取像素提取封面主色（外链图床通常不允许跨域读取）。
 * 仅限个人使用的工作台，故未做复杂的域名白名单，只拦截非 http(s) 协议。
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = searchParams.get("url");
  if (!target || !/^https?:\/\//i.test(target)) {
    return NextResponse.json({ error: "invalid url" }, { status: 400 });
  }
  try {
    const upstream = await fetch(target, {
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; MonthlyJournal/1.0)" },
      redirect: "follow",
    });
    if (!upstream.ok || !(upstream.body)) {
      return NextResponse.json({ error: "fetch failed" }, { status: 502 });
    }
    const contentType = upstream.headers.get("content-type") ?? "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ error: "not an image" }, { status: 415 });
    }
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "content-type": contentType,
        "cache-control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "fetch failed" }, { status: 502 });
  }
}
