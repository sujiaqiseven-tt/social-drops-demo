"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  fusion,
  GeneratedImage,
  GeneratedVideo,
  seedance,
  seedream,
  Scenario,
} from "../lib/apiService";

type Step =
  | "select-scenario"
  | "upload-avatar"
  | "select-tags"
  | "generating"
  | "evaluation"
  | "animating"
  | "result";

const LUKER_TAGS = ["#cat", "#music", "#art"];
const TEA_SPILLERS_TAGS = ["#tennis", "#outdoors", "#yoga"];

const STEPS: { id: Step; label: string }[] = [
  { id: "select-scenario", label: "选择场景" },
  { id: "upload-avatar", label: "上传头像" },
  { id: "select-tags", label: "选择标签" },
  { id: "generating", label: "生成静态勋章" },
  { id: "evaluation", label: "审稿打分" },
  { id: "animating", label: "生成动效视频" },
  { id: "result", label: "最终结果" },
];

const BadgeWizard: React.FC = () => {
  const [step, setStep] = useState<Step>("select-scenario");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [avatarUrls, setAvatarUrls] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [originalImage, setOriginalImage] = useState<GeneratedImage | null>(
    null
  );
  const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
  const [video, setVideo] = useState<GeneratedVideo | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentStepIndex = useMemo(
    () => STEPS.findIndex((s) => s.id === step),
    [step]
  );

  const availableTags = useMemo(() => {
    if (scenario === "Luker") return LUKER_TAGS;
    if (scenario === "Tea Spillers") return TEA_SPILLERS_TAGS;
    return [];
  }, [scenario]);

  const requiredAvatarCount = scenario === "Tea Spillers" ? 2 : 1;

  const handleScenarioSelect = (value: Scenario) => {
    setScenario(value);
    setAvatarUrls([]);
    setSelectedTags([]);
    setOriginalImage(null);
    setCurrentImage(null);
    setVideo(null);
    setError(null);
    setStep("upload-avatar");
  };

  const handleAvatarChange = (index: number, file: File | null) => {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setAvatarUrls((prev) => {
      const next = [...prev];
      next[index] = url;
      return next;
    });
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  useEffect(() => {
    if (
      step !== "generating" ||
      !scenario ||
      avatarUrls.length < requiredAvatarCount
    ) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      setIsBusy(true);
      setError(null);
      try {
        const image = await seedream({
          scenario,
          avatars: avatarUrls,
          tags: selectedTags,
        });
        if (cancelled) return;
        setOriginalImage(image);
        setCurrentImage(image);
        setStep("evaluation");
      } catch (e) {
        if (cancelled) return;
        console.error(e);
        setError("生成静态勋章时出错，请稍后重试。");
        setStep("evaluation");
      } finally {
        if (!cancelled) {
          setIsBusy(false);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const handleGoToTags = () => {
    if (!scenario) return;
    if (avatarUrls.filter(Boolean).length < requiredAvatarCount) {
      setError(`请先上传 ${requiredAvatarCount} 张头像图片。`);
      return;
    }
    setError(null);
    setStep("select-tags");
  };

  const handleStartGenerating = () => {
    if (!scenario) return;
    if (selectedTags.length === 0) {
      setError("请至少选择一个标签。");
      return;
    }
    setError(null);
    setStep("generating");
  };

  const runSeedance = async () => {
    if (!scenario || !currentImage) return;
    setIsBusy(true);
    setError(null);
    setStep("animating");
    try {
      const videoResult = await seedance({
        scenario,
        imageUrl: currentImage.url,
        tags: selectedTags,
      });
      setVideo(videoResult);
      setStep("result");
    } catch (e) {
      console.error(e);
      setError("生成动效视频时出错，请稍后重试。");
      setStep("evaluation");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSlay = async () => {
    await runSeedance();
  };

  const handleCringe = async () => {
    if (!scenario || !originalImage || !currentImage) {
      return;
    }
    setIsBusy(true);
    setError(null);
    setStep("animating");

    try {
      const fused = await fusion({
        scenario,
        originalImageUrl: originalImage.url,
        currentImageUrl: currentImage.url,
        tags: selectedTags,
      });
      setCurrentImage(fused);
      const videoResult = await seedance({
        scenario,
        imageUrl: fused.url,
        tags: selectedTags,
      });
      setVideo(videoResult);
      setStep("result");
    } catch (e) {
      console.error(e);
      setError("融合或生成动效视频时出错，请稍后重试。");
      setStep("evaluation");
    } finally {
      setIsBusy(false);
    }
  };

  const handleReset = () => {
    setStep("select-scenario");
    setScenario(null);
    setAvatarUrls([]);
    setSelectedTags([]);
    setOriginalImage(null);
    setCurrentImage(null);
    setVideo(null);
    setError(null);
    setIsBusy(false);
  };

  const handleSave = () => {
    // 模拟保存
    // eslint-disable-next-line no-alert
    alert("已保存到主页（模拟）✅");
  };

  const renderScenarioStep = () => (
    <div className="grid gap-6 md:grid-cols-2">
      <ScenarioCard
        title="Luker"
        subtitle="潜水型围观党，悄悄看从不说。"
        active={scenario === "Luker"}
        accent="from-cyan-400 to-fuchsia-500"
        onClick={() => handleScenarioSelect("Luker")}
      />
      <ScenarioCard
        title="Tea Spillers"
        subtitle="爆料王 + 八卦担当，话题中心。"
        active={scenario === "Tea Spillers"}
        accent="from-violet-500 to-emerald-400"
        onClick={() => handleScenarioSelect("Tea Spillers")}
      />
    </div>
  );

  const renderUploadStep = () => (
    <div className="space-y-6">
      <p className="text-sm text-zinc-400">
        {requiredAvatarCount === 1
          ? "上传你的头像，我们会帮你生成 TikTok 风勋章。"
          : "上传两张头像，一张当主角，一张当灵感来源。"}
      </p>

      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: requiredAvatarCount }).map((_, index) => (
          <AvatarUploader
            key={index}
            index={index}
            url={avatarUrls[index]}
            onChange={handleAvatarChange}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 pt-4">
        <button
          type="button"
          onClick={() => setStep("select-scenario")}
          className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          ← 返回选择场景
        </button>
        <button
          type="button"
          onClick={handleGoToTags}
          className="inline-flex items-center justify-center rounded-full border border-cyan-400/60 bg-cyan-400/10 px-6 py-2.5 text-sm font-semibold text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.6)] backdrop-blur hover:bg-cyan-400/20 hover:border-cyan-300/80 transition-all disabled:opacity-40 disabled:shadow-none disabled:hover:bg-cyan-400/10"
          disabled={avatarUrls.filter(Boolean).length < requiredAvatarCount}
        >
          下一步：选择标签
        </button>
      </div>
    </div>
  );

  const renderTagsStep = () => (
    <div className="space-y-6">
      <p className="text-sm text-zinc-400">
        选几个最能代表你气质的标签，我们会基于这些 vibe 帮你生成专属勋章。
      </p>

      <div className="flex flex-wrap gap-3">
        {availableTags.map((tag) => (
          <TagPill
            key={tag}
            label={tag}
            active={selectedTags.includes(tag)}
            onClick={() => toggleTag(tag)}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 pt-4">
        <button
          type="button"
          onClick={() => setStep("upload-avatar")}
          className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          ← 上一步：上传头像
        </button>
        <button
          type="button"
          onClick={handleStartGenerating}
          className="inline-flex items-center justify-center rounded-full border border-fuchsia-500/70 bg-fuchsia-500/10 px-6 py-2.5 text-sm font-semibold text-fuchsia-100 shadow-[0_0_24px_rgba(236,72,153,0.7)] backdrop-blur hover:bg-fuchsia-500/20 hover:border-fuchsia-300/80 transition-all disabled:opacity-40 disabled:shadow-none disabled:hover:bg-fuchsia-500/10"
          disabled={selectedTags.length === 0}
        >
          开始生图 Seedream
        </button>
      </div>
    </div>
  );

  const renderGeneratingStep = () => (
    <div className="flex flex-col items-center justify-center gap-6 py-10">
      <NeonLoader label="正在为你生成 TikTok 勋章..." />
      <p className="max-w-md text-center text-sm text-zinc-400">
        我们会结合你的头像和标签，把你的 TikTok 气质抽象成一枚赛博勋章。
      </p>
    </div>
  );

  const renderEvaluationStep = () => (
    <div className="grid gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center">
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/10 via-fuchsia-500/10 to-transparent shadow-[0_0_40px_rgba(56,189,248,0.5)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.4),_transparent_60%)] opacity-70" />
          <div className="relative aspect-square w-full max-w-md mx-auto flex items-center justify-center p-6">
            {currentImage ? (
              // 为了 demo 使用普通 img，后续可替换成 next/image
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentImage.url}
                alt="Generated badge"
                className="h-full w-full rounded-2xl object-cover border border-white/10 shadow-[0_0_45px_rgba(236,72,153,0.7)]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed border-zinc-600/70 bg-black/40 text-sm text-zinc-500">
                静态勋章生成失败，请重试。
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
            这枚勋章，配得上你的 vibe 吗？
          </h3>
          <p className="mt-2 text-sm text-zinc-400">
            觉得 OK 就直接开动效；如果有点
            <span className="text-fuchsia-400 mx-1">Cringe</span>
            ，我们会先帮你做一次图像融合再上动效。
          </p>
        </div>

        <div className="grid gap-4">
          <button
            type="button"
            onClick={handleSlay}
            disabled={isBusy || !currentImage}
            className="group relative flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/70 bg-emerald-500/15 px-5 py-3.5 text-left text-sm font-semibold text-emerald-100 shadow-[0_0_32px_rgba(52,211,153,0.6)] backdrop-blur transition-all hover:bg-emerald-500/25 hover:border-emerald-300/80 disabled:opacity-40 disabled:hover:bg-emerald-500/15"
          >
            <div>
              <div className="text-base">合格 · Slay! ✨</div>
              <div className="mt-1 text-xs font-normal text-emerald-100/80">
                直接进入 Seedance，为你生成高能动效。
              </div>
            </div>
            <span className="text-xs uppercase tracking-[0.2em] text-emerald-200">
              GO
            </span>
          </button>

          <button
            type="button"
            onClick={handleCringe}
            disabled={isBusy || !currentImage}
            className="group relative flex items-center justify-between gap-3 rounded-2xl border border-fuchsia-500/70 bg-fuchsia-500/10 px-5 py-3.5 text-left text-sm font-semibold text-fuchsia-100 shadow-[0_0_32px_rgba(236,72,153,0.7)] backdrop-blur transition-all hover:bg-fuchsia-500/25 hover:border-fuchsia-300/80 disabled:opacity-40 disabled:hover:bg-fuchsia-500/10"
          >
            <div>
              <div className="text-base">不合格 · Cringe... 💔</div>
              <div className="mt-1 text-xs font-normal text-fuchsia-100/80">
                先走 Fusion，再进入 Seedance，给你更贴脸的版本。
              </div>
            </div>
            <span className="text-xs uppercase tracking-[0.2em] text-fuchsia-200">
              FIX
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setStep("select-tags")}
          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          ← 返回修改标签 / 头像
        </button>
      </div>
    </div>
  );

  const renderAnimatingStep = () => (
    <div className="flex flex-col items-center justify-center gap-6 py-10">
      <NeonLoader label="Seedance 正在为你生成动效视频..." accent="violet" />
      <p className="max-w-md text-center text-sm text-zinc-400">
        我们会基于当前勋章图像，为你生成一段 TikTok 风格的循环动效视频。
      </p>
    </div>
  );

  const renderResultStep = () => (
    <div className="grid gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center">
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl border border-violet-400/60 bg-gradient-to-br from-violet-500/10 via-cyan-500/10 to-transparent shadow-[0_0_40px_rgba(139,92,246,0.7)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(129,140,248,0.6),_transparent_60%)] opacity-80" />
          <div className="relative aspect-video w-full max-w-2xl mx-auto flex items-center justify-center p-4">
            {video ? (
              <video
                src={video.url}
                className="h-full w-full rounded-2xl border border-white/15 bg-black/70 shadow-[0_0_45px_rgba(56,189,248,0.9)]"
                autoPlay
                loop
                muted
                controls
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed border-zinc-600/70 bg-black/40 text-sm text-zinc-500">
                视频生成失败，请重试。
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
            勋章已就绪 · Ready to flex
          </h3>
          <p className="mt-2 text-sm text-zinc-400">
            你可以把它当成 TikTok
            主页的动态 Banner，或者下一条视频的片头动画。
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex w-full items-center justify-center rounded-full border border-cyan-400/80 bg-cyan-500/20 px-6 py-3 text-sm font-semibold text-cyan-50 shadow-[0_0_32px_rgba(34,211,238,0.9)] backdrop-blur transition-all hover:bg-cyan-400/30 hover:border-cyan-200"
          >
            保存到主页（模拟）
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex w-full items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 px-6 py-3 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:border-zinc-500 transition-all"
          >
            再玩一次 · 换个身份
          </button>
        </div>
      </div>
    </div>
  );

  const renderStepContent = () => {
    switch (step) {
      case "select-scenario":
        return renderScenarioStep();
      case "upload-avatar":
        return renderUploadStep();
      case "select-tags":
        return renderTagsStep();
      case "generating":
        return renderGeneratingStep();
      case "evaluation":
        return renderEvaluationStep();
      case "animating":
        return renderAnimatingStep();
      case "result":
        return renderResultStep();
      default:
        return null;
    }
  };

  return (
    <section className="relative z-10 w-full max-w-6xl px-4 py-10 sm:px-8 sm:py-14 lg:px-10">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900/80 via-black/80 to-zinc-900/80 shadow-[0_0_80px_rgba(15,23,42,0.9)] backdrop-blur-xl">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.35),_transparent_55%),radial-gradient(circle_at_bottom_right,_rgba(236,72,153,0.35),_transparent_55%)] opacity-80" />

        <div className="relative z-10 flex flex-col gap-8 p-6 sm:p-10 lg:p-12">
          <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/60 bg-fuchsia-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-fuchsia-200 shadow-[0_0_24px_rgba(236,72,153,0.7)]">
                <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400 shadow-[0_0_10px_rgba(236,72,153,0.9)]" />
                TikTok Badge Lab
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-50">
                你的 TikTok 勋章人格生成器
              </h1>
              <p className="max-w-2xl text-sm text-zinc-400">
                从潜水 Luker 到 Tea Spillers，一起用 AIGC
                把你的社交人格抽象成一枚高能赛博勋章。
              </p>
            </div>

            <StepIndicator
              steps={STEPS}
              currentIndex={currentStepIndex}
              scenario={scenario}
            />
          </header>

          {error && (
            <div className="rounded-2xl border border-red-500/60 bg-red-500/10 px-4 py-3 text-xs text-red-100 shadow-[0_0_24px_rgba(239,68,68,0.6)] backdrop-blur">
              {error}
            </div>
          )}

          <div className="rounded-3xl border border-white/5 bg-black/40 p-5 sm:p-7 lg:p-8 shadow-inner backdrop-blur-xl">
            {renderStepContent()}
          </div>

          <footer className="flex flex-col gap-2 text-[10px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-zinc-700 bg-zinc-900/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                Seedream · Fusion · Seedance
              </span>
              <span>以上 API 仅为占位，方便后续接入真实 AIGC 能力。</span>
            </div>
            <span className="text-zinc-600">
              Demo 设计为纯前端交互，不会真正上传文件。
            </span>
          </footer>
        </div>
      </div>
    </section>
  );
};

interface ScenarioCardProps {
  title: Scenario;
  subtitle: string;
  active: boolean;
  accent: string;
  onClick: () => void;
}

const ScenarioCard: React.FC<ScenarioCardProps> = ({
  title,
  subtitle,
  active,
  accent,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`group relative overflow-hidden rounded-3xl border px-5 py-6 text-left transition-all ${
      active
        ? "border-transparent bg-gradient-to-br from-fuchsia-500/40 via-cyan-400/30 to-emerald-400/25 shadow-[0_0_40px_rgba(236,72,153,0.8)]"
        : "border-zinc-700/80 bg-zinc-900/70 hover:border-cyan-400/70 hover:bg-zinc-900"
    }`}
  >
    <div
      className={`pointer-events-none absolute inset-px rounded-[22px] bg-gradient-to-br ${accent} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-60 ${
        active ? "opacity-60" : ""
      }`}
    />

    <div className="relative z-10 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-black/70 text-lg shadow-[0_0_20px_rgba(15,23,42,1)]">
            {title === "Luker" ? "👀" : "💬"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-base font-semibold tracking-tight text-zinc-50">
                {title}
              </p>
              {active && (
                <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                  已选中
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>
          </div>
        </div>
        <span
          className={`text-[10px] font-semibold uppercase tracking-[0.25em] ${
            active ? "text-cyan-100" : "text-zinc-500 group-hover:text-zinc-300"
          }`}
        >
          {active ? "CURRENT" : "SELECT"}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-3 text-[10px] text-zinc-500">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400 shadow-[0_0_10px_rgba(236,72,153,1)]" />
          {title === "Luker" ? "更偏视觉 & 氛围" : "更偏社交 & 表达"}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1">
          <span className="h-1 w-1 rounded-full bg-cyan-400" />
          生成路线会随场景变化
        </span>
      </div>
    </div>
  </button>
);

interface AvatarUploaderProps {
  index: number;
  url?: string;
  onChange: (index: number, file: File | null) => void;
}

const AvatarUploader: React.FC<AvatarUploaderProps> = ({
  index,
  url,
  onChange,
}) => {
  const label =
    index === 0 ? "主头像 · Main Avatar" : "参考头像 · Reference Avatar";

  return (
    <label className="group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-600/80 bg-zinc-950/60 p-4 text-center text-xs text-zinc-400 shadow-inner transition-all hover:border-cyan-400/80 hover:bg-zinc-900/80">
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onChange(index, e.target.files?.[0] ?? null)}
      />
      <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900/70 shadow-[0_0_26px_rgba(15,23,42,1)]">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={label}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-3xl">+</span>
        )}
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-medium text-zinc-200">{label}</div>
        <div className="text-[10px] text-zinc-500">
          支持拖入或点击上传，本 Demo 不会真正上传到服务器。
        </div>
      </div>
    </label>
  );
};

interface TagPillProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

const TagPill: React.FC<TagPillProps> = ({ label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
      active
        ? "border-cyan-400/80 bg-cyan-500/20 text-cyan-50 shadow-[0_0_18px_rgba(34,211,238,0.8)]"
        : "border-zinc-700 bg-zinc-900/80 text-zinc-300 hover:border-fuchsia-500/80 hover:text-fuchsia-100"
    }`}
  >
    {active && (
      <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,1)]" />
    )}
    {label}
  </button>
);

interface StepIndicatorProps {
  steps: { id: Step; label: string }[];
  currentIndex: number;
  scenario: Scenario | null;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({
  steps,
  currentIndex,
  scenario,
}) => (
  <div className="flex flex-col items-end gap-3">
    {scenario && (
      <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/80 px-3 py-1 text-[10px] text-zinc-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,1)]" />
        当前场景：
        <span className="font-semibold text-zinc-50">{scenario}</span>
      </div>
    )}
    <div className="flex items-center gap-2 text-[10px] text-zinc-400">
      <span className="uppercase tracking-[0.2em] text-zinc-500">
        Progress
      </span>
      <span className="rounded-full bg-zinc-900/80 px-2 py-0.5 text-[10px] text-zinc-300">
        {currentIndex + 1} / {steps.length}
      </span>
    </div>
    <div className="flex w-full max-w-xs items-center gap-1.5">
      {steps.map((step, index) => {
        const isActive = index === currentIndex;
        const isDone = index < currentIndex;
        return (
          <div
            key={step.id}
            className={`flex-1 h-1.5 rounded-full transition-all ${
              isDone
                ? "bg-gradient-to-r from-cyan-400 to-fuchsia-500 shadow-[0_0_18px_rgba(236,72,153,0.9)]"
                : isActive
                ? "bg-zinc-100"
                : "bg-zinc-700/70"
            }`}
          />
        );
      })}
    </div>
  </div>
);

interface NeonLoaderProps {
  label: string;
  accent?: "cyan" | "violet";
}

const NeonLoader: React.FC<NeonLoaderProps> = ({
  label,
  accent = "cyan",
}) => {
  const accentColor =
    accent === "cyan"
      ? "border-cyan-400/80 shadow-[0_0_40px_rgba(34,211,238,0.9)]"
      : "border-violet-400/80 shadow-[0_0_40px_rgba(139,92,246,0.9)]";

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className={`relative h-24 w-24 rounded-full border-2 ${accentColor} bg-black/60`}
      >
        <div className="absolute inset-4 rounded-full border border-white/10" />
        <div className="absolute inset-2 animate-spin-slow rounded-full border-t-2 border-dashed border-white/40" />
        <div className="absolute inset-0 animate-ping-slow rounded-full bg-gradient-to-tr from-fuchsia-500/40 via-cyan-400/40 to-transparent opacity-70" />
        <div className="absolute inset-[26px] rounded-full bg-black/90" />
        <div className="absolute inset-[30px] flex items-center justify-center text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
          AIGC
        </div>
      </div>
      <p className="text-sm text-zinc-200">{label}</p>
    </div>
  );
};

export default BadgeWizard;

