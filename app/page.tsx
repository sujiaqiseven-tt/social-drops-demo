/* eslint-disable @next/next/no-img-element */
"use client";

import { AnimatePresence, motion } from "framer-motion";
import React, { useMemo, useState } from "react";
import { generateBadge, Scenario } from "../lib/apiService";

type Step =
  | "select-scenario"
  | "upload-avatar"
  | "select-tags"
  | "generating"
  | "evaluation"
  | "result";

const LUKER_TAGS = ["#cat", "#music", "#art"];
const TEA_SPILLERS_TAGS = ["#tennis", "#outdoors", "#yoga"];

interface AvatarState {
  file: File | null;
  previewUrl: string | null;
}

const initialAvatar: AvatarState = {
  file: null,
  previewUrl: null,
};

export default function Home() {
  const [step, setStep] = useState<Step>("select-scenario");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [avatars, setAvatars] = useState<AvatarState[]>([
    initialAvatar,
    initialAvatar,
  ]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(
    null
  );
  const [resultMood, setResultMood] = useState<"slay" | "cringe" | null>(null);

  const requiredAvatarCount = useMemo(
    () => (scenario === "tea_spillers" ? 2 : 1),
    [scenario]
  );

  const availableTags = useMemo(() => {
    if (scenario === "luker") return LUKER_TAGS;
    if (scenario === "tea_spillers") return TEA_SPILLERS_TAGS;
    return [];
  }, [scenario]);

  const currentStepIndex = useMemo(() => {
    const order: Step[] = [
      "select-scenario",
      "upload-avatar",
      "select-tags",
      "generating",
      "evaluation",
      "result",
    ];
    return order.indexOf(step);
  }, [step]);

  const resetAll = () => {
    setStep("select-scenario");
    setScenario(null);
    setAvatars([initialAvatar, initialAvatar]);
    setSelectedTags([]);
    setIsGenerating(false);
    setError(null);
    setGeneratedImageUrl(null);
    setResultMood(null);
  };

  const handleSelectScenario = (value: Scenario) => {
    setScenario(value);
    setStep("upload-avatar");
    setAvatars([initialAvatar, initialAvatar]);
    setSelectedTags([]);
    setGeneratedImageUrl(null);
    setResultMood(null);
    setError(null);
  };

  const handleAvatarChange = (index: number, file: File | null): void => {
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);

    setAvatars((prev) => {
      const clone = [...prev];
      clone[index] = {
        file,
        previewUrl,
      };
      return clone;
    });
    setError(null);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const canProceedToTags = avatars
    .slice(0, requiredAvatarCount)
    .every((a) => a.file);

  const handleGoToTags = () => {
    if (!scenario) return;
    if (!canProceedToTags) {
      setError("请先上传所需数量的头像。");
      return;
    }
    setError(null);
    setStep("select-tags");
  };

  const handleStartGenerating = async () => {
    if (!scenario) return;
    if (selectedTags.length === 0) {
      setError("请至少选择一个标签。");
      return;
    }

    const avatar1 = avatars[0].file;
    const avatar2 =
      requiredAvatarCount === 2 ? avatars[1].file ?? undefined : undefined;

    if (!avatar1 || (requiredAvatarCount === 2 && !avatar2)) {
      setError("请完成头像上传后再生成。");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setStep("generating");

    try {
      const result = await generateBadge({
        scenario,
        avatar1,
        avatar2,
        tags: selectedTags,
      });
      setGeneratedImageUrl(result.imageUrl);
      setStep("evaluation");
    } catch (err: any) {
      console.error(err);
      setGeneratedImageUrl(null);
      setError(
        err?.message ?? "生成失败，请稍后重试或检查后端 AFR 接口配置。"
      );
      setStep("evaluation");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEvaluate = (mood: "slay" | "cringe") => {
    setResultMood(mood);
    setStep("result");
  };

  const scenarioLabel =
    scenario === "luker" ? "Luker" : scenario === "tea_spillers" ? "Tea Spillers" : "";

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#020617] font-sans text-zinc-50">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_#22d3ee40,_transparent_60%),radial-gradient(circle_at_bottom,_#ec489940,_transparent_60%)]" />
      <div className="pointer-events-none absolute -left-40 top-10 -z-10 h-80 w-80 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />

      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-8 sm:py-12 lg:px-10">
        <header className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/60 bg-fuchsia-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-fuchsia-200 shadow-[0_0_24px_rgba(236,72,153,0.7)]">
              <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400 shadow-[0_0_10px_rgba(236,72,153,1)]" />
              TikTok Social Drops
            </div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              TikTok Social Drops · 社交彩蛋
            </h1>
            <p className="max-w-2xl text-sm text-zinc-400">
              选择授勋场景，上传头像 + 选择兴趣标签，让 AI 给你一张 Social Drops 赛博拍立得勋章。
            </p>
          </div>

          <div className="flex flex-col items-end gap-3 text-[10px] text-zinc-400">
            {scenario && (
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/80 px-3 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,1)]" />
                当前场景：
                <span className="font-semibold text-zinc-50">
                  {scenarioLabel}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-[0.2em] text-zinc-500">
                Progress
              </span>
              <div className="flex w-40 items-center gap-1.5">
                {["select-scenario", "upload-avatar", "select-tags", "generating", "evaluation", "result"].map(
                  (s, idx) => {
                    const isActive = step === s;
                    const isDone = currentStepIndex > idx;
                    return (
                      <div
                        key={s}
                        className={`h-1.5 flex-1 rounded-full transition-all ${
                          isDone
                            ? "bg-gradient-to-r from-cyan-400 to-fuchsia-500 shadow-[0_0_14px_rgba(236,72,153,0.8)]"
                            : isActive
                            ? "bg-zinc-100"
                            : "bg-zinc-700/70"
                        }`}
                      />
                    );
                  }
                )}
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-4 rounded-2xl border border-red-500/60 bg-red-500/10 px-4 py-3 text-xs text-red-100 shadow-[0_0_24px_rgba(248,113,113,0.7)] backdrop-blur">
            {error}
          </div>
        )}

        <section className="relative flex-1 rounded-3xl border border-white/10 bg-black/40 p-5 shadow-[0_0_60px_rgba(15,23,42,0.9)] backdrop-blur-xl sm:p-7 lg:p-8">
          <AnimatePresence mode="wait">
            {step === "select-scenario" && (
              <motion.div
                key="select-scenario"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="grid gap-6 md:grid-cols-2"
              >
                <ScenarioCard
                  title="Luker"
                  subtitle="潜水围观型玩家，只看视频从不投稿。"
                  active={scenario === "luker"}
                  accent="from-cyan-400 to-fuchsia-500"
                  onClick={() => handleSelectScenario("luker")}
                />
                <ScenarioCard
                  title="Tea Spillers"
                  subtitle="聊了一千条文字消息。"

                  active={scenario === "tea_spillers"}
                  accent="from-violet-500 to-emerald-400"
                  onClick={() => handleSelectScenario("tea_spillers")}
                />
              </motion.div>
            )}

            {step === "upload-avatar" && (
              <motion.div
                key="upload-avatar"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="space-y-6"
              >
                <p className="text-sm text-zinc-400">
                  {requiredAvatarCount === 1
                    ? "上传一张头像，我们会把你做成 TikTok 赛博拍立得。"
                    : "上传两张头像：让你和朋友一起出现在同一张拍立得里。"}
                </p>

                <div className="grid gap-6 md:grid-cols-2">
                  {Array.from({ length: requiredAvatarCount }).map((_, idx) => (
                    <AvatarUploader
                      key={idx}
                      index={idx}
                      state={avatars[idx]}
                      onChange={handleAvatarChange}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between gap-4 pt-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setStep("select-scenario")}
                    className="text-zinc-500 transition-colors hover:text-zinc-200"
                  >
                    ← 返回选择场景
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToTags}
                    disabled={!canProceedToTags}
                    className="inline-flex items-center justify-center rounded-full border border-cyan-400/70 bg-cyan-500/20 px-5 py-2.5 text-xs font-semibold text-cyan-50 shadow-[0_0_24px_rgba(34,211,238,0.9)] backdrop-blur transition-all hover:bg-cyan-400/30 hover:border-cyan-200 disabled:opacity-40 disabled:shadow-none disabled:hover:bg-cyan-500/20"
                  >
                    下一步：选择兴趣标签
                  </button>
                </div>
              </motion.div>
            )}

            {step === "select-tags" && (
              <motion.div
                key="select-tags"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="space-y-6"
              >
                <p className="text-sm text-zinc-400">
                  选1个最能代表你 vibe 的标签，假装这是你的兴趣标签或你和朋友经常分享的视频们的hashtag。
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

                <div className="flex items-center justify-between gap-4 pt-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setStep("upload-avatar")}
                    className="text-zinc-500 transition-colors hover:text-zinc-200"
                  >
                    ← 上一步：头像上传
                  </button>
                  <button
                    type="button"
                    onClick={handleStartGenerating}
                    disabled={selectedTags.length === 0 || isGenerating}
                    className="inline-flex items-center justify-center rounded-full border border-fuchsia-500/80 bg-fuchsia-500/20 px-5 py-2.5 text-xs font-semibold text-fuchsia-50 shadow-[0_0_26px_rgba(236,72,153,0.9)] backdrop-blur transition-all hover:bg-fuchsia-500/30 hover:border-fuchsia-200 disabled:opacity-40 disabled:shadow-none disabled:hover:bg-fuchsia-500/20"
                  >
                    {isGenerating ? "生成中..." : "开始生成勋章啦"}
                  </button>
                </div>
              </motion.div>
            )}

            {step === "generating" && (
              <motion.div
                key="generating"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="flex h-full flex-col items-center justify-center gap-6"
              >
                <NeonLoader />
                <p className="max-w-md text-center text-sm text-zinc-400">
                  正在把你的头像和兴趣标签抽象成一张 TikToK 社交彩蛋勋章，模型调取有点慢哦。
                </p>
              </motion.div>
            )}

            {step === "evaluation" && (
              <motion.div
                key="evaluation"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="grid gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center"
              >
                <div className="space-y-4">
                  <div className="relative overflow-hidden rounded-3xl border border-cyan-400/60 bg-gradient-to-br from-cyan-500/10 via-fuchsia-500/10 to-transparent shadow-[0_0_40px_rgba(56,189,248,0.6)]">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.4),_transparent_60%)] opacity-80" />
                    <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center p-6">
                      {generatedImageUrl ? (
                        <img
                          src={generatedImageUrl}
                          alt="Generated cyber polaroid badge"
                          className="h-full w-full rounded-2xl border border-white/10 object-cover shadow-[0_0_40px_rgba(236,72,153,0.8)]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed border-zinc-700 bg-black/60 text-sm text-zinc-500">
                          暂未拿到生成图片，可能是 AFR 返回结构变化，请检查后端日志。
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-6 text-sm">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight">
                      假装后台有个图片评分系统？
                    </h2>
                    <p className="mt-2 text-xs text-zinc-400">
                      如果觉得 Slay，就直接收下；如果有点 Cringe，我们也会直接进入结果页，只是用不同的情绪状态展示。
                    </p>
                  </div>

                  <div className="grid gap-4">
                    <button
                      type="button"
                      onClick={() => handleEvaluate("slay")}
                      className="group relative flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/70 bg-emerald-500/20 px-5 py-3.5 text-left text-xs font-semibold text-emerald-50 shadow-[0_0_26px_rgba(52,211,153,0.9)] backdrop-blur transition-all hover:bg-emerald-500/30 hover:border-emerald-200"
                    >
                      <div>
                        <div className="text-sm">合格 · Slay! ✨</div>
                        <div className="mt-1 text-[11px] font-normal text-emerald-100/80">
                          完全就是你的 vibe，快去挂到bio上吧！
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-emerald-100">
                        ACCEPT
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEvaluate("cringe")}
                      className="group relative flex items-center justify-between gap-3 rounded-2xl border border-fuchsia-500/80 bg-fuchsia-500/20 px-5 py-3.5 text-left text-xs font-semibold text-fuchsia-50 shadow-[0_0_30px_rgba(236,72,153,0.9)] backdrop-blur transition-all hover:bg-fuchsia-500/30 hover:border-fuchsia-200"
                    >
                      <div>
                        <div className="text-sm">不合格 · Cringe... 💔</div>
                        <div className="mt-1 text-[11px] font-normal text-fuchsia-100/80">
                          不合格。
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-fuchsia-100">
                        STILL SAVE
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep("select-tags")}
                    className="text-[11px] text-zinc-500 transition-colors hover:text-zinc-200"
                  >
                    ← 返回修改标签 / 头像
                  </button>
                </div>
              </motion.div>
            )}

            {step === "result" && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="grid items-center gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
              >
                <div className="space-y-4">
                  <div className="relative overflow-hidden rounded-3xl border border-violet-400/70 bg-gradient-to-br from-violet-500/15 via-cyan-500/15 to-transparent shadow-[0_0_50px_rgba(129,140,248,0.9)]">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(129,140,248,0.6),_transparent_60%)] opacity-90" />
                    <div className="relative mx-auto flex aspect-video w-full max-w-2xl items-center justify-center overflow-hidden p-4">
                      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/20 bg-black/70">
                        {generatedImageUrl ? (
                          <img
                            src={generatedImageUrl}
                            alt="Final cyber polaroid badge"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-sm text-zinc-500">
                            暂无可展示图片。
                          </div>
                        )}

                        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(236,72,153,0.45),rgba(34,211,238,0.35),rgba(96,165,250,0.35))] mix-blend-soft-light opacity-60" />

                        <div className="pointer-events-none absolute inset-x-0 -bottom-full h-full animate-[slideUp_2.5s_linear_infinite] bg-[linear-gradient(to_top,transparent_0%,rgba(15,23,42,0.4)_40%,rgba(15,23,42,0.9)_100%)]" />

                        <div className="pointer-events-none absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_top,_rgba(248,250,252,0.15),transparent_55%)] opacity-60" />

                        <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-200">
                          TikTok · Cyber Video Mock
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 text-sm">
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight">
                      勋章生成完成 · Ready to flex
                    </h2>
                    <p className="mt-2 text-xs text-zinc-400">
                      这是一段前端模拟的赛博风 Video
                      动效，用来预览你最终的拍立得勋章效果。
                    </p>
                    {resultMood && (
                      <p className="mt-2 text-xs text-zinc-300">
                        你的选择：{" "}
                        <span className="font-semibold text-fuchsia-300">
                          {resultMood === "slay"
                            ? "合格 · Slay!"
                            : "不合格 · Cringe..."}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 text-xs">
                    <button
                      type="button"
                      className="inline-flex w-full items-center justify-center rounded-full border border-cyan-400/80 bg-cyan-500/20 px-6 py-2.5 font-semibold text-cyan-50 shadow-[0_0_28px_rgba(34,211,238,0.9)] backdrop-blur transition-all hover:bg-cyan-400/30 hover:border-cyan-200"
                    >
                      设置为bio
                    </button>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex w-full items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 px-6 py-2.5 font-medium text-zinc-300 transition-all hover:border-zinc-500 hover:bg-zinc-800"
                    >
                      再玩一次
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <footer className="mt-4 flex flex-col gap-2 text-[10px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-zinc-700 bg-zinc-900/70 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-zinc-300">
              Frontend-only Demo · AFR Proxy via /api/generate
            </span>
            <span>
              视频动效为 CSS 模拟，真实 AFR 返回的图片 URL
              已通过后端代理获取并透传。
            </span>
          </div>
          <span>头像仅用于本地预览，不会上传到远端服务。</span>
        </footer>
      </div>
    </main>
  );
}

interface ScenarioCardProps {
  title: string;
  subtitle: string;
  active: boolean;
  accent: string;
  onClick: () => void;
}

function ScenarioCard({
  title,
  subtitle,
  active,
  accent,
  onClick,
}: ScenarioCardProps) {
  return (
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
                <p className="text-base font-semibold tracking-tight">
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
              active
                ? "text-cyan-100"
                : "text-zinc-500 group-hover:text-zinc-300"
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
            {title === "Luker" ? "单人场景" : "多人场景"}
          </span>
        </div>
      </div>
    </button>
  );
}

interface AvatarUploaderProps {
  index: number;
  state: AvatarState;
  onChange: (index: number, file: File | null) => void;
}

function AvatarUploader({ index, state, onChange }: AvatarUploaderProps) {
  const label =
    index === 0 ? "主头像 · Main Avatar" : "搭子头像 · Partner Avatar";

  return (
    <label className="group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-600/80 bg-zinc-950/60 p-4 text-center text-xs text-zinc-400 shadow-inner transition-all hover:border-cyan-400/80 hover:bg-zinc-900/80">
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onChange(index, e.target.files?.[0] ?? null)}
      />
      <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900/70 shadow-[0_0_26px_rgba(15,23,42,1)]">
        {state.previewUrl ? (
          <img
            src={state.previewUrl}
            alt={label}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-3xl">+</span>
        )}
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-medium text-zinc-200">{label}</div>
        <div className="text-[10px] text-zinc-400">
          {state.file ? "已选择头像，可以继续下一步。" : "等待上传头像。"}
        </div>
        <div className="text-[10px] text-zinc-500">
          Demo 不会把图片上传到远端，仅在浏览器内做本地预览。
        </div>
      </div>
    </label>
  );
}

interface TagPillProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

function TagPill({ label, active, onClick }: TagPillProps) {
  return (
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
}

function NeonLoader() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-24 w-24 rounded-full border-2 border-cyan-400/80 bg-black/60 shadow-[0_0_40px_rgba(34,211,238,0.9)]">
        <div className="absolute inset-3 rounded-full border border-white/10" />
        <div className="absolute inset-1 animate-spin rounded-full border-t-2 border-dashed border-fuchsia-400/80" />
        <div className="absolute inset-[18px] rounded-full bg-black/90" />
        <div className="absolute inset-[22px] flex items-center justify-center text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
          AIGC
        </div>
      </div>
      <p className="text-sm text-zinc-200">
        正在召唤 TikTok 赛博拍立得勋章...
      </p>
    </div>
  );
}

