import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const incomingFormData = await request.formData();

    const prompt = incomingFormData.get("prompt");
    const referenceImage = incomingFormData.get("referenceImage");
    const userAvatar1 = incomingFormData.get("userAvatar1");
    const userAvatar2 = incomingFormData.get("userAvatar2");

    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { error: "缺少字段 prompt" },
        { status: 400 }
      );
    }

    if (!(referenceImage instanceof File)) {
      return NextResponse.json(
        { error: "缺少字段 referenceImage 或格式不正确（应为 File）" },
        { status: 400 }
      );
    }

    if (!(userAvatar1 instanceof File)) {
      return NextResponse.json(
        { error: "缺少字段 userAvatar1 或格式不正确（应为 File）" },
        { status: 400 }
      );
    }

    const afrFormData = new FormData();

    // 【致命传图顺序】必须用 files[] 数组形式，顺序为：
    // 1. referenceImage (图1)
    // 2. userAvatar1 (图2)
    // 3. userAvatar2 (图3，可选)
    afrFormData.append("files[]", referenceImage, referenceImage.name);
    afrFormData.append("files[]", userAvatar1, userAvatar1.name);
    if (userAvatar2 instanceof File) {
      afrFormData.append("files[]", userAvatar2, userAvatar2.name);
    }

    // 必须覆盖设置 algorithms
    afrFormData.set("algorithms", "tt_vlm_high_aes_scheduler");

    // 必须设置 input_img_type
    afrFormData.set("input_img_type", "multiple_files");

    // conf 必须是指定结构的 JSON 字符串
    const conf = {
      prompt,
      model_version: "general_v4.5",
      pre_vlm_version: "tt_seed_x2i_40l_pe_20b_T2_18",
      width: 1024,
      height: 1024,
      enable_qwen_rewrite: true,
      cot_model: "disable",
      force_single: true,
    };

    afrFormData.set("conf", JSON.stringify(conf));

    const afrResponse = await fetch(
      "https://api2.musical.ly/media/api/pic/afr",
      {
        method: "POST",
        body: afrFormData,
      }
    );

    const contentType =
      afrResponse.headers.get("content-type") ?? "application/json";

    if (contentType.includes("application/json")) {
      const data = await afrResponse.json();

      // 优先从 afr_data.pic 中取 base64 图片，并转换为 data URL
      const imageUrl = (() => {
        const anyData = data as any;
        const picBase64: unknown =
          anyData?.afr_data?.pic ??
          anyData?.afr_data?.[0]?.pic ??
          anyData?.data?.afr_data?.pic ??
          anyData?.data?.afr_data?.[0]?.pic ??
          anyData?.result?.afr_data?.pic ??
          anyData?.result?.afr_data?.[0]?.pic;

        if (typeof picBase64 === "string" && picBase64.trim()) {
          const trimmed = picBase64.trim();
          // 如果后端已经带了 data: 前缀，直接返回
          if (trimmed.startsWith("data:")) {
            return trimmed;
          }
          // 默认按 PNG 处理，前端 <img src> 直接可用
          return `data:image/png;base64,${trimmed}`;
        }

        // 兜底：兼容旧版直接返回 URL 的情况
        const candidates: Array<() => unknown> = [
          () => anyData.imageUrl,
          () => anyData.image_url,
          () => anyData.data?.imageUrl,
          () => anyData.data?.image_url,
          () => anyData.data?.url,
          () => anyData.data?.[0]?.url,
          () => anyData.data?.[0]?.image_url,
          () => anyData.result?.imageUrl,
          () => anyData.result?.image_url,
          () => anyData.url,
        ];

        for (const getter of candidates) {
          const value = getter();
          if (typeof value === "string" && value.trim()) {
            return value;
          }
        }

        return null;
      })();

      return NextResponse.json(
        {
          raw: data,
          imageUrl,
        },
        { status: afrResponse.status }
      );
    }

    const text = await afrResponse.text();
    return new NextResponse(text, {
      status: afrResponse.status,
      headers: {
        "Content-Type": contentType,
      },
    });
  } catch (error) {
    console.error("[api/generate] 调用 AFR 接口失败", error);
    return NextResponse.json(
      { error: "服务端生成图片失败，请稍后重试。" },
      { status: 500 }
    );
  }
}

