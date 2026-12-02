const questions = [];

/**
 * 添加一道题目并自动分配连续题号；答案传入数组时自动作为多选题处理。
 * @param {string} domain 所属考试域
 * @param {string} question 情景化题干
 * @param {string[]} options 候选选项
 * @param {number|number[]} answer 正确选项的零起始下标
 * @param {string} explanation 与知识点对应的解析
 */
function addQuestion(domain, question, options, answer, explanation) {
  const answers = Array.isArray(answer) ? answer : [answer];
  questions.push({
    id: questions.length + 1,
    domain,
    question,
    options,
    answer: answers.sort((left, right) => left - right),
    type: answers.length > 1 ? "multiple" : "single",
    explanation,
  });
}
