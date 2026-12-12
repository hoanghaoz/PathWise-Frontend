/** 1-2 easy, 3 medium, 4-5 hard (Skill.difficulty is 1 to 5). */
export const difficultyLabel = (
  difficulty: number | undefined,
): string | null => {
  if (difficulty === undefined) return null;
  if (difficulty <= 2) return "Dễ";
  if (difficulty === 3) return "Trung bình";
  return "Khó";
};
