export type Scenario = "luker" | "tea_spillers";

export interface GenerateBadgeParams {
  scenario: Scenario;
  avatar1: File;
  avatar2?: File;
  tags: string[];
}

export interface GenerateBadgeResult {
  imageUrl: string | null;
  raw: unknown;
}

const REF_PATHS: Record<Scenario, string> = {
  luker: "/refs/luker_ref.jpg",
  tea_spillers: "/refs/tea_spillers_ref.jpg",
};

function buildPrompt(scenario: Scenario, tags: string[]): string {
  const joinedTags = tags.join("、");

  if (scenario === "luker") {
    return `【硬性约束】
图2必须原样使用，只能移动和缩放到合适位置，不允许对图2做任何编辑、重绘、润色或风格统一；不要根据图2重新画人脸，只把图2整张图片当成贴纸贴到头像框里。

【改动】
1）把图2整张图片，当作贴纸，等比例缩放后贴入图1的头像框区域，用图2覆盖头像框中的人脸区域，不在这个区域内重绘。
2）在图1的海底世界背景中，多加一些 ${joinedTags} 元素，风格与原背景一致。

【保持不变】
保持人物扁平头像框风格不变；
保持人物身体 3D 风格不变；`;
  }

  return `【改动】用图2和图3（就是真实的两张头像）替换进图1上两个人的头像框，头像和原图一致，不要做任何修改。把图1的背景换成 ${joinedTags}。【保持不变】保持人物扁平头像框风格不变；保持人物身体3D风格不变；图2和图3和原图一致，不要做任何修改！！！`;
}

async function loadReferenceImageAsFile(scenario: Scenario): Promise<File> {
  const refPath = REF_PATHS[scenario];

  const res = await fetch(refPath);
  if (!res.ok) {
    throw new Error(
      `参考图加载失败：${refPath} 返回状态码 ${res.status}. 请确认 public/refs 下存在对应 jpg。`
    );
  }

  const blob = await res.blob();
  const filename = refPath.split("/").pop() ?? "reference.jpg";

  return new File([blob], filename, { type: blob.type });
}

function extractImageUrlFromResponse(data: any): string | null {
  if (!data) return null;

  const anyData = data as any;

  // 1）优先使用 BFF 已经解析好的 imageUrl（可能是 data URL）
  if (typeof anyData.imageUrl === "string" && anyData.imageUrl.trim()) {
    return anyData.imageUrl.trim();
  }

  // 2）从 raw.afr_data.pic 或 afr_data.pic 中提取 base64，并拼成 data URL
  const candidatesForAfrData: Array<() => unknown> = [
    () => anyData.raw?.afr_data?.pic,
    () => anyData.raw?.afr_data?.[0]?.pic,
    () => anyData.raw?.data?.afr_data?.pic,
    () => anyData.raw?.data?.afr_data?.[0]?.pic,
    () => anyData.raw?.result?.afr_data?.pic,
    () => anyData.raw?.result?.afr_data?.[0]?.pic,
    () => anyData.afr_data?.pic,
    () => anyData.afr_data?.[0]?.pic,
    () => anyData.data?.afr_data?.pic,
    () => anyData.data?.afr_data?.[0]?.pic,
    () => anyData.result?.afr_data?.pic,
    () => anyData.result?.afr_data?.[0]?.pic,
  ];

  for (const getter of candidatesForAfrData) {
    const picBase64 = getter();
    if (typeof picBase64 === "string" && picBase64.trim()) {
      const trimmed = picBase64.trim();
      if (trimmed.startsWith("data:")) {
        return trimmed;
      }
      return `data:image/png;base64,${trimmed}`;
    }
  }

  // 3）兜底：兼容旧版直接返回 URL 的情况
  const candidatesUrlLike: Array<() => unknown> = [
    () => anyData.raw?.imageUrl,
    () => anyData.raw?.image_url,
    () => anyData.raw?.data?.imageUrl,
    () => anyData.raw?.data?.image_url,
    () => anyData.raw?.data?.url,
    () => anyData.raw?.data?.[0]?.url,
    () => anyData.raw?.data?.[0]?.image_url,
    () => anyData.raw?.result?.imageUrl,
    () => anyData.raw?.result?.image_url,
    () => anyData.raw?.url,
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

  for (const getter of candidatesUrlLike) {
    const value = getter();
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

/**
 * 前端请求调度：
 * - 组装 Prompt（场景 + 标签）
 * - 抓取静态参考图（/refs/luker_ref.jpg 或 /refs/tea_spillers_ref.jpg）
 * - 以 FormData 形式 POST 到本地 /api/generate
 */
export async function generateBadge(
  params: GenerateBadgeParams
): Promise<GenerateBadgeResult> {
  const { scenario, avatar1, avatar2, tags } = params;

  const prompt = buildPrompt(scenario, tags);
  const referenceImage = await loadReferenceImageAsFile(scenario);

  const formData = new FormData();
  formData.append("prompt", prompt);
  formData.append("referenceImage", referenceImage);
  formData.append("userAvatar1", avatar1);
  if (avatar2) {
    formData.append("userAvatar2", avatar2);
  }

  const res = await fetch("/api/generate", {
    method: "POST",
    body: formData,
  });

  let data: unknown;
  try {
    data = await res.json();
  } catch (error) {
    console.error("[apiService.generateBadge] 解析 JSON 失败", error);
    throw new Error("生成服务返回的内容无法解析，请稍后重试。");
  }

  const imageUrl = extractImageUrlFromResponse(data);

  if (!res.ok) {
    console.error(
      "[apiService.generateBadge] 底层 AFR 接口返回错误状态码",
      res.status,
      data
    );
    throw new Error(
      (data as any)?.error ??
        `底层生成服务返回错误（HTTP ${res.status}），请稍后重试。`
    );
  }

  if (!imageUrl) {
    console.warn(
      "[apiService.generateBadge] 未从返回结果中解析到明确的图片 URL，将原始结果一并返回。",
      data
    );
  }

  return {
    imageUrl,
    raw: data,
  };
}

