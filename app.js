const STORAGE_KEY = "aif-c01-example-question-bank-state-v4";
const V3_STORAGE_KEY = "aif-c01-example-question-bank-state-v3";
const V2_STORAGE_KEY = "aif-c01-example-question-bank-state-v2";
const LETTERS = ["A", "B", "C", "D", "E", "F"];

let state = loadState();
let currentQuestionId = questions[0].id;
let pendingSelections = [];

const elements = {
  completedCount: document.querySelector("#completed-count"),
  accuracy: document.querySelector("#accuracy"),
  favoriteCount: document.querySelector("#favorite-count"),
  questionTotal: document.querySelector("#question-total"),
  filter: document.querySelector("#filter-select"),
  themeToggle: document.querySelector("#theme-toggle"),
  questionDomain: document.querySelector("#question-domain"),
  questionType: document.querySelector("#question-type"),
  questionNumber: document.querySelector("#question-number"),
  questionText: document.querySelector("#question-text"),
  favoriteButton: document.querySelector("#favorite-button"),
  options: document.querySelector("#options"),
  answerActions: document.querySelector("#answer-actions"),
  submitButton: document.querySelector("#submit-button"),
  explanation: document.querySelector("#explanation"),
  resultTitle: document.querySelector("#result-title"),
  explanationText: document.querySelector("#explanation-text"),
  previous: document.querySelector("#previous-button"),
  next: document.querySelector("#next-button"),
  random: document.querySelector("#random-button"),
  reset: document.querySelector("#reset-button"),
  jump: document.querySelector("#jump-input"),
};

/**
 * 读取保存在浏览器本机的答题、收藏和主题状态，并把旧版选项位置迁移到当前随机顺序。
 * @returns {{answers: Record<string, boolean>, selectedAnswers: Record<string, number[]>, favorites: number[], theme: string}}
 */
function loadState() {
  try {
    const v4State = localStorage.getItem(STORAGE_KEY);
    const v3State = localStorage.getItem(V3_STORAGE_KEY);
    const v2State = localStorage.getItem(V2_STORAGE_KEY);
    const saved = JSON.parse(v4State ?? v3State ?? v2State);
    const sourceVersion = v4State !== null ? "v4" : v3State !== null ? "v3" : "v2";
    const selectedAnswers = Object.fromEntries(Object.entries(saved?.selectedAnswers ?? {}).map(([id, answer]) => {
      const previousSelections = Array.isArray(answer) ? answer : [answer];
      const question = questions.find((item) => item.id === Number(id));
      if (sourceVersion === "v4" || !question) return [id, previousSelections.sort((left, right) => left - right)];

      // v2 的下标对应原始选项；v3 的下标须先还原为原始选项，再映射到当前顺序。
      const originalSelections = sourceVersion === "v3"
        ? previousSelections.map((index) => question.v3OptionOrder[index]).filter((index) => index !== undefined)
        : previousSelections;
      const selections = originalSelections
        .map((index) => question.optionOrder.indexOf(index))
        .filter((index) => index >= 0);
      return [id, selections.sort((left, right) => left - right)];
    }));
    const migratedState = {
      answers: saved?.answers ?? {},
      selectedAnswers,
      favorites: saved?.favorites ?? [],
      theme: saved?.theme === "dark" ? "dark" : "light",
    };
    // 迁移完成后立即写入 v4，后续加载无需反复转换旧版下标。
    if (sourceVersion !== "v4") localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedState));
    return migratedState;
  } catch {
    return { answers: {}, selectedAnswers: {}, favorites: [], theme: "light" };
  }
}

/**
 * 将当前学习状态写回浏览器本机，避免刷新页面后丢失进度。
 */
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * 根据当前筛选范围取得可导航题目；空的收藏或错题筛选会回退到全部题目。
 * @returns {typeof questions}
 */
function getVisibleQuestions() {
  const filter = elements.filter.value;
  const filtered = questions.filter((question) => {
    if (filter === "favorite") return state.favorites.includes(question.id);
    if (filter === "wrong") return state.answers[question.id] === false;
    return true;
  });
  return filtered.length ? filtered : questions;
}

/**
 * 按题号取得当前题目；异常题号回退到首题，保证渲染路径稳定。
 * @returns {(typeof questions)[number]}
 */
function getCurrentQuestion() {
  return questions.find((question) => question.id === currentQuestionId) ?? questions[0];
}

/**
 * 判断两个选项下标集合是否完全一致，顺序不会影响多选题判分。
 * @param {number[]} left 第一组选项下标
 * @param {number[]} right 第二组选项下标
 * @returns {boolean}
 */
function sameSelections(left, right) {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

/**
 * 将选项下标格式化为 A、B 等题面标记。
 * @param {number[]} answers 选项下标集合
 * @returns {string}
 */
function formatAnswers(answers) {
  return answers.map((answer) => LETTERS[answer]).join("、");
}

/**
 * 重新绘制题干、选项、作答状态和解析，并同步全部统计信息。
 */
function render() {
  const question = getCurrentQuestion();
  const correctAnswers = question.answer;
  const answeredCorrectly = state.answers[question.id];
  const hasAnswered = typeof answeredCorrectly === "boolean";
  const isMultiple = question.type === "multiple";
  const selectedAnswers = hasAnswered ? state.selectedAnswers[question.id] ?? [] : pendingSelections;
  const isFavorite = state.favorites.includes(question.id);

  elements.questionTotal.textContent = String(questions.length);
  elements.questionDomain.textContent = question.domain;
  elements.questionType.textContent = isMultiple ? `多选题 · 选 ${correctAnswers.length} 项` : "单选题";
  elements.questionNumber.textContent = `第 ${question.id} / ${questions.length} 题`;
  elements.questionText.textContent = question.question;
  elements.jump.value = String(question.id);
  elements.jump.max = String(questions.length);
  elements.favoriteButton.textContent = `${isFavorite ? "★" : "☆"} 收藏`;
  elements.favoriteButton.classList.toggle("is-favorite", isFavorite);
  elements.favoriteButton.setAttribute("aria-label", isFavorite ? "取消收藏本题" : "收藏本题");
  elements.options.setAttribute("role", isMultiple ? "group" : "radiogroup");

  elements.options.replaceChildren(...question.options.map((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    button.disabled = hasAnswered;
    button.setAttribute("aria-pressed", String(selectedAnswers.includes(index)));
    button.innerHTML = `<span class="option-letter">${LETTERS[index]}</span><span>${option}</span>`;
    if (!hasAnswered && selectedAnswers.includes(index)) button.classList.add("is-selected");
    if (hasAnswered && correctAnswers.includes(index)) button.classList.add("is-correct");
    if (hasAnswered && !correctAnswers.includes(index) && selectedAnswers.includes(index)) button.classList.add("is-wrong");
    button.addEventListener("click", () => {
      if (isMultiple) togglePendingSelection(index);
      else submitAnswer([index]);
    });
    return button;
  }));

  elements.answerActions.hidden = !isMultiple || hasAnswered;
  elements.submitButton.disabled = pendingSelections.length !== correctAnswers.length;
  elements.submitButton.textContent = `提交答案（已选 ${pendingSelections.length} / ${correctAnswers.length}）`;

  elements.explanation.hidden = !hasAnswered;
  if (hasAnswered) {
    elements.resultTitle.textContent = answeredCorrectly ? "回答正确" : `正确答案：${formatAnswers(correctAnswers)}`;
    elements.explanationText.textContent = question.explanation;
    elements.explanation.className = `explanation ${answeredCorrectly ? "is-correct" : "is-wrong"}`;
  }
  updateStats();
}

/**
 * 切换多选题的待提交选项；达到题目要求数量时需先取消一个已选项才能更换。
 * @param {number} optionIndex 被点击选项的下标
 */
function togglePendingSelection(optionIndex) {
  if (pendingSelections.includes(optionIndex)) {
    pendingSelections = pendingSelections.filter((selection) => selection !== optionIndex);
  } else if (pendingSelections.length < getCurrentQuestion().answer.length) {
    pendingSelections = [...pendingSelections, optionIndex].sort((left, right) => left - right);
  }
  render();
}

/**
 * 对单选或已提交的多选答案判分，并将选项集合和对错结果保存到本机。
 * @param {number[]} selectedAnswers 用户选择的选项下标集合
 */
function submitAnswer(selectedAnswers) {
  const question = getCurrentQuestion();
  if (typeof state.answers[question.id] === "boolean") return;
  const normalized = [...selectedAnswers].sort((left, right) => left - right);
  state.answers[question.id] = sameSelections(normalized, question.answer);
  state.selectedAnswers[question.id] = normalized;
  pendingSelections = [];
  saveState();
  render();
}

/**
 * 更新学习进度、正确率和收藏数；未答题时不展示误导性的正确率。
 */
function updateStats() {
  const results = Object.values(state.answers);
  const correct = results.filter(Boolean).length;
  elements.completedCount.textContent = `${results.length} / ${questions.length}`;
  elements.accuracy.textContent = results.length ? `${Math.round((correct / results.length) * 100)}%` : "--";
  elements.favoriteCount.textContent = String(state.favorites.length);
}

/**
 * 根据当前筛选范围切换前一题或后一题，到达边界时循环，并清空未提交的多选。
 * @param {number} direction -1 为前一题，1 为后一题
 */
function moveQuestion(direction) {
  const available = getVisibleQuestions();
  const currentIndex = available.findIndex((question) => question.id === currentQuestionId);
  const nextIndex = (Math.max(currentIndex, 0) + direction + available.length) % available.length;
  currentQuestionId = available[nextIndex].id;
  pendingSelections = [];
  render();
}

/**
 * 在当前筛选范围内随机跳转，题目不足两道时保持原题。
 */
function moveRandomQuestion() {
  const available = getVisibleQuestions();
  if (available.length < 2) return;
  const alternatives = available.filter((question) => question.id !== currentQuestionId);
  currentQuestionId = alternatives[Math.floor(Math.random() * alternatives.length)].id;
  pendingSelections = [];
  render();
}

/**
 * 收藏或取消收藏当前题目，并立即保存到本机。
 */
function toggleFavorite() {
  const id = getCurrentQuestion().id;
  state.favorites = state.favorites.includes(id)
    ? state.favorites.filter((favoriteId) => favoriteId !== id)
    : [...state.favorites, id];
  saveState();
  render();
}

/**
 * 根据用户输入题号跳转；仅接受题库实际存在的整数题号。
 */
function jumpToQuestion() {
  const requestedId = Number(elements.jump.value);
  if (!Number.isInteger(requestedId) || !questions.some((question) => question.id === requestedId)) {
    elements.jump.value = String(getCurrentQuestion().id);
    return;
  }
  currentQuestionId = requestedId;
  pendingSelections = [];
  render();
}

/**
 * 清空本机学习状态；此操作不会影响其他设备或 GitHub 仓库内容。
 */
function resetProgress() {
  if (!window.confirm("确定清空本机的答题记录、错题和收藏吗？")) return;
  state = { answers: {}, selectedAnswers: {}, favorites: [], theme: state.theme };
  pendingSelections = [];
  saveState();
  render();
}

/**
 * 应用深浅主题并更新切换按钮图标。
 */
function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  elements.themeToggle.textContent = state.theme === "dark" ? "☀" : "☾";
}

/**
 * 切换深浅主题，主题仅保存在当前浏览器本机。
 */
function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  saveState();
  applyTheme();
}

elements.previous.addEventListener("click", () => moveQuestion(-1));
elements.next.addEventListener("click", () => moveQuestion(1));
elements.random.addEventListener("click", moveRandomQuestion);
elements.favoriteButton.addEventListener("click", toggleFavorite);
elements.filter.addEventListener("change", () => { currentQuestionId = getVisibleQuestions()[0].id; pendingSelections = []; render(); });
elements.jump.addEventListener("change", jumpToQuestion);
elements.submitButton.addEventListener("click", () => submitAnswer(pendingSelections));
elements.reset.addEventListener("click", resetProgress);
elements.themeToggle.addEventListener("click", toggleTheme);

applyTheme();
render();
