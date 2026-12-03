const questions = [];

/**
 * 为指定题目生成稳定且无规律的选项顺序；同一道题在刷新后保持一致。
 * @param {number} questionId 题目编号
 * @param {number} optionCount 选项数量
 * @returns {number[]} 显示顺序对应的原始选项下标
 */
function createShuffledOptionOrder(questionId, optionCount) {
  const order = Array.from({ length: optionCount }, (_, index) => index);
  let seed = (questionId + 0x5a7) >>> 0;
  seed = Math.imul(seed ^ (seed >>> 16), 0x85ebca6b) >>> 0;
  seed = Math.imul(seed ^ (seed >>> 13), 0xc2b2ae35) >>> 0;
  seed ^= seed >>> 16;

  // 使用哈希后的固定伪随机序列，避免题号相邻时出现可预测的答案循环。
  for (let index = order.length - 1; index > 0; index -= 1) {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let random = seed;
    random = Math.imul(random ^ (random >>> 15), random | 1);
    random ^= random + Math.imul(random ^ (random >>> 7), random | 61);
    random = (random ^ (random >>> 14)) >>> 0;
    const swapIndex = Math.floor((random / 0x100000000) * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }
  return order;
}

/**
 * 还原 v3 题库的选项顺序，仅用于迁移已保存的本机答题记录。
 * @param {number} questionId 题目编号
 * @param {number} optionCount 选项数量
 * @param {number[]} answers 原始正确选项下标
 * @returns {number[]} v3 展示顺序对应的原始选项下标
 */
function createV3OptionOrder(questionId, optionCount, answers) {
  const order = Array.from({ length: optionCount }, (_, index) => index);
  let seed = (questionId * 1103515245 + 12345) >>> 0;

  for (let index = order.length - 1; index > 0; index -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const swapIndex = seed % (index + 1);
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }

  const targetIndex = (questionId - 1) % optionCount;
  const correctIndex = order.indexOf(answers[0]);
  [order[targetIndex], order[correctIndex]] = [order[correctIndex], order[targetIndex]];
  return order;
}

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
  const id = questions.length + 1;
  const optionOrder = createShuffledOptionOrder(id, options.length);
  const v3OptionOrder = createV3OptionOrder(id, options.length, answers);
  questions.push({
    id,
    domain,
    question,
    options: optionOrder.map((index) => options[index]),
    answer: answers.map((index) => optionOrder.indexOf(index)).sort((left, right) => left - right),
    optionOrder,
    v3OptionOrder,
    type: answers.length > 1 ? "multiple" : "single",
    explanation,
  });
}
