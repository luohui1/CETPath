export const finalExamEnabled = import.meta.env?.VITE_UCAS_B === "1";
import type { AttemptRow } from "./db";
import type { PaperIndexItem, Paper } from "./papers";

export const FINAL_ID = "ucas-b-1ce9c5f1";
export const finalEntry: PaperIndexItem = {
  id: FINAL_ID, exam: "ucas-b", title: "国科大博士学位英语 B · 期末考试",
  year: 0, label: "期末考试", durationMinutes: 150, hasAudio: true, questionCount: 47,
  sections: [
    { id: "s1", part: "Part I", kind: "listening", title: "听力", questionCount: 10, choiceCount: 10 },
    { id: "s11", part: "Part II A", kind: "reading", title: "阅读理解", questionCount: 20, choiceCount: 20 },
    { id: "s31", part: "Part II B", kind: "cloze", title: "完形填空", questionCount: 10, choiceCount: 10 },
    { id: "s41", part: "Part II C", kind: "banked", title: "七选五", questionCount: 5, choiceCount: 5 },
    { id: "s46", part: "Paper II A", kind: "writing", title: "摘要写作", questionCount: 1, choiceCount: 0 },
    { id: "s47", part: "Paper II B", kind: "writing", title: "议论文写作", questionCount: 1, choiceCount: 0 },
  ],
};

export const mockEntries: PaperIndexItem[] = ["基础衔接卷", "能力提升卷", "新版结构模考卷"].map((name, i) => {
  const title = `第${i + 1}套 · ${name}`;
  const parts = ["I", "II", "III", "IV", "V", "VI"];
  return {
    ...finalEntry, id: `ucas-b-mock-${i + 1}`, title, label: title,
    sections: finalEntry.sections.map((s, j) => ({ ...s, part: "Part " + parts[j] })),
  };
});

export const writingTasks = [
  { id: "q46", name: "摘要写作", max: 10 },
  { id: "q47", name: "议论文写作", max: 20 },
] as const;

export type WritingGrade = { score: number; feedback: string };
export type WritingGrades = Partial<Record<"q46" | "q47", WritingGrade>>;

export function finalResult(paper: Paper, attempt: AttemptRow) {
  const weights: Record<string, number> = { s1: 1.5, s11: 2, s31: 1, s41: 1 };
  const parts = paper.sections.filter(s => weights[s.id]).map(s => {
    const questions = s.groups.flatMap(g => g.questions);
    const correct = questions.filter(q => q.answer && q.answer === attempt.answers[q.id]).length;
    return { name: s.title, correct, points: correct * weights[s.id], max: questions.length * weights[s.id] };
  });
  const objective = parts.reduce((sum, part) => sum + part.points, 0);
  const writing = writingTasks.map(task => {
    const blank = !attempt.texts[task.id]?.trim();
    const grade = blank ? { score: 0, feedback: "未作答" } : attempt.finalGrades?.[task.id];
    return { ...task, grade };
  });
  const pending = writing.some(task => !task.grade);
  const total = pending ? null : objective + writing.reduce((sum, task) => sum + task.grade!.score, 0);
  return { parts, objective, writing, total };
}
