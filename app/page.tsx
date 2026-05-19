"use client";

import { useState } from "react";

type Channel = "linkedin" | "kakao" | "both";
type Industry = "AI" | "SaaS" | "IT" | "B2B Sales";
type ContentType = "insight" | "question" | "news_summary" | "tip";

interface Source {
  title: string;
  url: string;
}

const INDUSTRIES: { value: Industry; label: string }[] = [
  { value: "AI", label: "AI / 생성형 AI" },
  { value: "SaaS", label: "SaaS / 클라우드" },
  { value: "IT", label: "IT / 테크 전반" },
  { value: "B2B Sales", label: "B2B 세일즈" },
];

const CONTENT_TYPES: { value: ContentType; label: string; desc: string }[] = [
  { value: "insight", label: "인사이트 글", desc: "뉴스/트렌드를 세일즈 관점으로 해석" },
  { value: "question", label: "토론 질문", desc: "멤버들이 답하고 싶어지는 질문" },
  { value: "news_summary", label: "뉴스 요약 + 세일즈 관점", desc: "최신 뉴스 + 세일즈맨에게의 의미" },
  { value: "tip", label: "실전 팁", desc: "트렌드와 연결된 구체적 영업 팁" },
];

const CHANNELS: { value: Channel; label: string; emoji: string }[] = [
  { value: "linkedin", label: "링크드인", emoji: "💼" },
  { value: "kakao", label: "카카오톡", emoji: "💬" },
  { value: "both", label: "둘 다", emoji: "✨" },
];

export default function Home() {
  const [industry, setIndustry] = useState<Industry>("AI");
  const [contentType, setContentType] = useState<ContentType>("insight");
  const [channel, setChannel] = useState<Channel>("linkedin");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    setContent("");
    setSources([]);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ industry, contentType, channel }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `서버 오류 (${res.status})`);
      }

      const data = await res.json();
      setContent(data.content);
      setSources(data.sources || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function copyContent() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[#6c63ff] text-2xl">◆</span>
          <h1 className="text-2xl font-bold tracking-tight">B2B Sales 살롱</h1>
        </div>
        <p className="text-gray-400 text-sm pl-8">콘텐츠 에이전트 — 최신 뉴스 기반 자동 생성</p>
      </div>

      {/* Controls */}
      <div className="space-y-6 mb-8">
        {/* Industry */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            산업 분야
          </label>
          <select
            value={industry}
            onChange={(e) => setIndustry(e.target.value as Industry)}
            className="w-full bg-[#13131a] border border-gray-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#6c63ff] transition-colors cursor-pointer"
          >
            {INDUSTRIES.map((i) => (
              <option key={i.value} value={i.value}>{i.label}</option>
            ))}
          </select>
        </div>

        {/* Content Type */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            콘텐츠 유형
          </label>
          <div className="grid grid-cols-2 gap-2">
            {CONTENT_TYPES.map((ct) => (
              <button
                key={ct.value}
                onClick={() => setContentType(ct.value)}
                className={`text-left p-3 rounded-lg border text-sm transition-all ${
                  contentType === ct.value
                    ? "border-[#6c63ff] bg-[#6c63ff]/10 text-white"
                    : "border-gray-700 bg-[#13131a] text-gray-400 hover:border-gray-500"
                }`}
              >
                <div className="font-medium">{ct.label}</div>
                <div className="text-xs opacity-70 mt-0.5">{ct.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Channel */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            채널
          </label>
          <div className="flex gap-2">
            {CHANNELS.map((ch) => (
              <button
                key={ch.value}
                onClick={() => setChannel(ch.value)}
                className={`flex-1 py-2.5 px-4 rounded-lg border text-sm font-medium transition-all ${
                  channel === ch.value
                    ? "border-[#6c63ff] bg-[#6c63ff] text-white"
                    : "border-gray-700 bg-[#13131a] text-gray-400 hover:border-gray-500"
                }`}
              >
                {ch.emoji} {ch.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={generate}
        disabled={loading}
        className="w-full py-4 rounded-xl font-semibold text-white bg-[#6c63ff] hover:bg-[#5a52e0] disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm tracking-wide"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            뉴스 검색 및 생성 중...
          </span>
        ) : (
          "콘텐츠 생성하기"
        )}
      </button>

      {/* Error */}
      {error && (
        <div className="mt-4 p-4 bg-red-900/20 border border-red-700/50 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Output */}
      {content && (
        <div className="mt-8 space-y-4">
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">생성된 콘텐츠</span>
              <button
                onClick={copyContent}
                className="text-xs text-[#6c63ff] hover:text-[#5a52e0] transition-colors font-medium"
              >
                {copied ? "✓ 복사됨" : "복사"}
              </button>
            </div>
            <textarea
              readOnly
              value={content}
              rows={12}
              className="w-full bg-[#13131a] border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-200 resize-y focus:outline-none leading-relaxed"
            />
          </div>

          {/* Sources */}
          {sources.length > 0 && (
            <div className="p-4 bg-[#13131a] rounded-xl border border-gray-700">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                참고 출처
              </p>
              <div className="space-y-2">
                {sources.map((source, i) => (
                  <a
                    key={i}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    <span className="mt-0.5 text-gray-600 shrink-0">↗</span>
                    <span className="underline underline-offset-2">{source.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
