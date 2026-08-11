import type { Metadata } from "next";
import { Scale, ScrollText, HeartHandshake, TriangleAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "소개 · AI 법률 친구",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <div className="flex items-center gap-2 text-gold">
        <Scale className="h-7 w-7" strokeWidth={1.5} />
        <span className="text-sm font-semibold uppercase tracking-wider">AI 법률 친구</span>
      </div>

      <h1 className="mt-3 font-display text-2xl text-ink">
        억울한 상황에 처한 청소년을 위한 무료 법률 정보 서비스
      </h1>
      <div className="mt-3 h-px w-16 bg-gold" />

      <p className="mt-4 leading-7 text-ink-soft">
        학교폭력, 전세사기, 개인정보침해처럼 억울한 일을 당했을 때, 변호사 상담 비용이나
        어려운 법 용어 때문에 도움받기를 포기하지 않도록 만들었어요. 상황을 자유롭게
        글로 입력하거나 비슷한 카테고리를 선택하면, 쉬운 말로 관련 법률을 설명해주고
        단계별로 어떻게 대처하면 되는지 안내해드려요.
      </p>

      <section className="mt-8 flex gap-3 rounded-lg border border-hairline bg-surface p-5 shadow-sm">
        <ScrollText className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-display text-ink">법률 조항 출처를 함께 보여드려요</h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            답변에 나오는 법률 조항은 AI가 그때그때 지어내는 것이 아니라, 미리 정리해 둔
            자료 중에서만 골라 인용하도록 설계했어요. 그래서 답변마다 실제 조항명과
            출처 링크를 함께 확인할 수 있어요.
          </p>
        </div>
      </section>

      <section className="mt-4 flex gap-3 rounded-lg border border-hairline bg-surface p-5 shadow-sm">
        <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-display text-ink">전문 상담 기관으로 연결해요</h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            답변 하단에는 상황에 맞는 무료 법률 상담 기관의 연락처가 함께 표시돼요. 더
            자세한 도움이 필요하면 언제든 전화로 상담받을 수 있어요.
          </p>
        </div>
      </section>

      <section className="mt-4 flex gap-3 rounded-lg border-l-4 border-gold bg-gold-soft/30 p-5">
        <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
        <div>
          <h2 className="font-display text-ink">이용 시 꼭 알아두세요</h2>
          <p className="mt-1 text-sm leading-6 text-ink">
            이 서비스가 알려주는 내용은 상황을 이해하고 다음 행동을 정하는 데 도움을
            주는 정보이며, 변호사의 법률 자문을 대신하지는 않아요. 정확한 판단이 필요한
            중요한 사안이라면 안내된 상담 기관이나 변호사와 꼭 다시 확인해주세요.
            지금은 로그인 없이 누구나 자유롭게 이용할 수 있고, 상담 기록을 저장하고
            다시 볼 수 있는 계정 기능은 곧 추가될 예정이에요.
          </p>
        </div>
      </section>
    </div>
  );
}
