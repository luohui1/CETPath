import { useState } from "react";
import { agentHeaders } from "@/lib/agent";
import { updateAttempt } from "@/lib/attempts";
import type { AttemptRow } from "@/lib/db";
import type { Paper } from "@/lib/papers";
import { finalResult, type WritingGrades } from "@/lib/finalExam";
import { Button } from "@/components/ui";

export function FinalResult({ paper, attempt }: { paper: Paper; attempt: AttemptRow }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { parts, objective, writing, total } = finalResult(paper, attempt);

  async function grade() {
    setBusy(true);
    setError("");
    try {
      const texts = Object.fromEntries(writing.filter(t => !t.grade).map(t => [t.id, attempt.texts[t.id]]));
      const response = await fetch("/api/agent/final-grade", {
        method: "POST", headers: agentHeaders(true), body: JSON.stringify({ texts, paperId: paper.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "批改失败，请重试");
      const grades: WritingGrades = data.grades;
      await updateAttempt(attempt.paperId, current => {
        if (current.submittedAt !== attempt.submittedAt || current.startedAt !== attempt.startedAt ||
            Object.entries(texts).some(([id, text]) => current.texts[id] !== text)) {
          throw new Error("答卷已更换，请重新打开交卷单");
        }
        current.finalGrades = { ...grades, ...current.finalGrades };
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "批改失败，请重试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-4 space-y-3" aria-live="polite">
      <h2 className="text-2xl font-semibold">{total === null ? "总分待批改" : `预估总分 ${total} / 100`}</h2>
      <p className="font-semibold">客观题 {objective} / 70</p>
      {parts.map(part => <div key={part.name} className="flex justify-between">
        <span>{part.name} · 答对 {part.correct} 题</span><span>{part.points} / {part.max}</span>
      </div>)}
      {writing.map(task => <div key={task.id} className="rule pt-3">
        <div className="flex justify-between font-semibold"><span>{task.name}</span>
          <span>{task.grade?.score ?? "待批改"} / {task.max}</span></div>
        {task.grade && <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{task.grade.feedback}</p>}
      </div>)}
      {total === null && <>
        <p className="text-sm">将已输入的作文及相应题目发给本站 AI 助教。空白作文计零分。</p>
        <Button variant="primary" disabled={busy} onClick={grade}>{busy ? "批改中…" : "AI 批改写作并计算总分"}</Button>
      </>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </section>
  );
}
