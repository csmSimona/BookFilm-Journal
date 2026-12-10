import { NextRequest, NextResponse } from "next/server";

/**
 * 微信读书 Agent Gateway 代理：
 * 浏览器无法直连 i.weread.qq.com（跨域），由服务端转发。
 * 请求体：{ apiKey: "wrk-...", apiName: "/shelf/sync", params: {...} }
 * API Key 仅存在用户浏览器 localStorage，经此转发，不落盘、不日志。
 */
const GATEWAY = "https://i.weread.qq.com/api/agent/gateway";
const SKILL_VERSION = "1.0.6";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as {
    apiKey?: unknown;
    apiName?: unknown;
    params?: Record<string, unknown>;
  } | null;

  const apiKey = typeof body?.apiKey === "string" ? body.apiKey : "";
  const apiName = typeof body?.apiName === "string" ? body.apiName : "";
  if (!apiKey.startsWith("wrk-")) {
    return NextResponse.json({ errcode: -1, errmsg: "缺少有效的 API Key（wrk- 开头）" }, { status: 400 });
  }
  if (!apiName.startsWith("/")) {
    return NextResponse.json({ errcode: -1, errmsg: "apiName 不合法" }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(GATEWAY, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_name: apiName,
        ...(body?.params ?? {}),
        skill_version: SKILL_VERSION,
      }),
      cache: "no-store",
    });
  } catch (err) {
    return NextResponse.json(
      { errcode: -1, errmsg: `网关连接失败：${err instanceof Error ? err.message : "网络错误"}` },
      { status: 502 },
    );
  }

  const json = (await upstream.json().catch(() => null)) as Record<string, unknown> | null;
  if (!json) {
    return NextResponse.json(
      { errcode: -1, errmsg: `网关返回异常（HTTP ${upstream.status}）` },
      { status: 502 },
    );
  }
  // 透传官方回包（含 errcode / upgrade_info）
  return NextResponse.json(json, { status: upstream.ok ? 200 : 502 });
}
