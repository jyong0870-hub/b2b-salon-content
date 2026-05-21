import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

type Channel = "linkedin" | "kakao" | "both";
type ContentType = "insight" | "question" | "news_summary" | "tip";

const channelDesc: Record<Channel, string> = {
  linkedin: "링크드인 포스팅 형식 (첫 줄 후킹, 줄바꿈 활용, 해시태그 3-5개)",
  kakao: "카카오톡 오픈채팅방용 (2-3문장, 이모지, 대화체)",
  both: "[링크드인 버전]과 [카카오톡 버전] 두 개 모두 작성",
};

const typeDesc: Record<ContentType, string> = {
  insight: "최근 뉴스/트렌드를 B2B 세일즈 관점으로 해석한 인사이트 글",
  question: "멤버들이 자연스럽게 답하고 싶어지는 토론 유발 질문",
  news_summary: "최신 뉴스 요약 + 세일즈맨에게 의미하는 것",
  tip: "해당 산업 트렌드와 연결된 구체적 실전 영업 팁",
};

export async function POST(request: Request) {
  try {
    const { industry, contentType, channel } = await request.json();

    if (!industry || !contentType || !channel) {
      return Response.json({ error: "필수 파라미터가 누락되었습니다." }, { status: 400 });
    }

    const prompt = `당신은 B2B Sales 살롱 커뮤니티의 콘텐츠 에디터입니다.

웹 검색 시 반드시 한국 국내 뉴스와 자료를 우선 검색하세요.
검색어 예시: "${industry} 국내 트렌드", "${industry} 한국 시장", "site:zdnet.co.kr OR site:bloter.net OR site:itworld.co.kr OR site:etnews.com ${industry}"

최근 1개월 내 국내 ${industry} 산업의 실제 뉴스와 트렌드를 찾아 아래 조건에 맞는 콘텐츠를 작성하세요.

콘텐츠 유형: ${typeDesc[contentType as ContentType]}
채널: ${channelDesc[channel as Channel]}

콘텐츠 구성 (반드시 이 순서로 작성):
1. 국내 최신 트렌드/뉴스 소개 — 구체적 사례, 수치, 기업명 포함 (국내 사례 우선, 해외 사례는 보조적으로만)
2. [B2B 세일즈 시사점] — 이 트렌드가 IT 산업 전반의 B2B 세일즈 담당자에게 의미하는 구조적 접근 방식을 2~3문장으로 제안
   - 특정 기업명, 공공기관, 브랜드에 엮지 말 것
   - "어떤 고객사를 대상으로 하든 적용 가능한" 세일즈 방법론, 접근 전략, 대화 프레임 중심으로 작성
   - 예시 형식: "이런 트렌드 속에서 세일즈 담당자는 ~한 방식으로 고객에게 접근해야 하며, ~를 질문의 출발점으로 삼는 것이 효과적이다."

추가 조건:
- 솔직하고 실전적인 톤, 과장 없이
- 채널 형식에 맞게 작성: ${channelDesc[channel as Channel]}
- 콘텐츠 작성 후 반드시 마지막에 아래 형식으로 참고 출처를 명시:

[참고 출처]
- 제목: (기사/자료 제목)
  URL: (실제 URL)
- 제목: ...
  URL: ...

콘텐츠만 출력하세요. 추가 설명 없이.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1500,
      tools: [{ type: "web_search_20250305" as const, name: "web_search" }],
      messages: [{ role: "user", content: prompt }],
    });

    // 텍스트 블록만 추출
    const fullText = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    // 콘텐츠와 출처 분리 파싱
    const sourcesSplit = fullText.split("[참고 출처]");
    const content = sourcesSplit[0].trim();
    const sourcesRaw = sourcesSplit[1] || "";

    // 출처 파싱
    const sources: Array<{ title: string; url: string }> = [];
    const sourceLines = sourcesRaw.split("\n").filter((l) => l.trim());
    let currentTitle = "";
    for (const line of sourceLines) {
      if (line.includes("제목:")) {
        currentTitle = line.replace(/.*제목:/, "").trim();
      } else if (line.includes("URL:")) {
        const url = line.replace(/.*URL:/, "").trim();
        if (currentTitle && url) {
          sources.push({ title: currentTitle, url });
          currentTitle = "";
        }
      }
    }

    return Response.json({ content, sources });
  } catch (error) {
    console.error("Generate API error:", error);
    const message = error instanceof Error ? error.message : "콘텐츠 생성 중 오류가 발생했습니다.";
    return Response.json({ error: message }, { status: 500 });
  }
}
