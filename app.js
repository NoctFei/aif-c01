const STORAGE_KEY = "aif-c01-example-question-bank-state";
const LETTERS = ["A", "B", "C", "D"];

let state = loadState();
let currentQuestionId = getInitialQuestionId();

const elements = {
  completedCount: document.querySelector("#completed-count"),
  accuracy: document.querySelector("#accuracy"),
  favoriteCount: document.querySelector("#favorite-count"),
  filter: document.querySelector("#filter-select"),
  themeToggle: document.querySelector("#theme-toggle"),
  questionDomain: document.querySelector("#question-domain"),
  questionNumber: document.querySelector("#question-number"),
  questionText: document.querySelector("#question-text"),
  favoriteButton: document.querySelector("#favorite-button"),
  options: document.querySelector("#options"),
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
 * 读取保存在浏览器本机的答题、收藏和主题状态；损坏的数据会回退到空状态。
 * @returns {{answers: Record<string, boolean>, selectedAnswers: Record<string, number>, favorites: number[], theme: string}}
 */
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      answers: saved?.answers ?? {},
      selectedAnswers: saved?.selectedAnswers ?? {},
      favorites: saved?.favorites ?? [],
      theme: saved?.theme === "dark" ? "dark" : "light",
    };
  } catch {
    return { answers: {}, selectedAnswers: {}, favorites: [], theme: "light" };
  }
}

/**
 * 将当前学习状态写回本机，避免刷新页面后丢失进度。
 */
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * 根据当前筛选范围取得可导航的题目；筛选为空时回退到全部题目，避免界面无题可做。
 * @returns {typeof questions}
 */
function getVisibleQuestions() {
  const selected = elements.filter?.value ?? "all";
  const filtered = questions.filter((question) => {
    if (selected === "favorite") return state.favorites.includes(question.id);
    if (selected === "wrong") return state.answers[question.id] === false;
    if (selected.startsWith("域 ")) return question.domain.startsWith(selected);
    return true;
  });
  return filtered.length > 0 ? filtered : questions;
}

/**
 * 返回题库首题，作为初始渲染的稳定入口。
 * @returns {number}
 */
function getInitialQuestionId() {
  return questions[0].id;
}

/**
 * 按题号取得题目；异常题号回退到第一题，保证渲染路径稳定。
 * @returns {(typeof questions)[number]}
 */
function getCurrentQuestion() {
  return questions.find((question) => question.id === currentQuestionId) ?? questions[0];
}

/**
 * 重新绘制题干、选项和已作答反馈，并同步统计信息。
 */
function render() {
  const question = getCurrentQuestion();
  const answeredCorrectly = state.answers[question.id];
  const hasAnswered = typeof answeredCorrectly === "boolean";
  const isFavorite = state.favorites.includes(question.id);

  elements.questionDomain.textContent = question.domain;
  elements.questionNumber.textContent = `第 ${question.id} / ${questions.length} 题`;
  elements.questionText.textContent = question.question;
  elements.jump.value = String(question.id);
  elements.favoriteButton.textContent = `${isFavorite ? "★" : "☆"} 收藏`;
  elements.favoriteButton.classList.toggle("is-favorite", isFavorite);
  elements.favoriteButton.setAttribute("aria-label", isFavorite ? "取消收藏本题" : "收藏本题");

  elements.options.replaceChildren(...question.options.map((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "option";
    button.disabled = hasAnswered;
    button.innerHTML = `<span class="option-letter">${LETTERS[index]}</span><span>${option}</span>`;
    if (hasAnswered && index === question.answer) button.classList.add("is-correct");
    if (hasAnswered && !answeredCorrectly && index === state.selectedAnswers[question.id]) button.classList.add("is-wrong");
    button.addEventListener("click", () => answerQuestion(index));
    return button;
  }));

  elements.explanation.hidden = !hasAnswered;
  if (hasAnswered) {
    elements.resultTitle.textContent = answeredCorrectly ? "回答正确" : `正确答案：${LETTERS[question.answer]}`;
    elements.explanationText.textContent = question.explanation;
    elements.explanation.className = `explanation ${answeredCorrectly ? "is-correct" : "is-wrong"}`;
  }
  updateStats();
}

/**
 * 记录一次作答，并保留所选选项以便刷新页面后仍能展示错误答案。
 * @param {number} selectedAnswer 选中的选项下标
 */
function answerQuestion(selectedAnswer) {
  const question = getCurrentQuestion();
  if (typeof state.answers[question.id] === "boolean") return;
  state.answers[question.id] = selectedAnswer === question.answer;
  state.selectedAnswers[question.id] = selectedAnswer;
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
 * 根据当前筛选范围切换前一题或后一题，到达边界时循环。
 * @param {number} direction -1 为前一题，1 为后一题
 */
function moveQuestion(direction) {
  const available = getVisibleQuestions();
  const currentIndex = available.findIndex((question) => question.id === currentQuestionId);
  const nextIndex = (Math.max(currentIndex, 0) + direction + available.length) % available.length;
  currentQuestionId = available[nextIndex].id;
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
  render();
}

/**
 * 清空本机学习状态；此操作不会影响其他设备或 GitHub 仓库内容。
 */
function resetProgress() {
  if (!window.confirm("确定清空本机的答题记录、错题和收藏吗？")) return;
  state = { answers: {}, selectedAnswers: {}, favorites: [], theme: state.theme };
  saveState();
  render();
}

/**
 * 应用深浅主题并保存用户偏好。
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
elements.filter.addEventListener("change", () => { currentQuestionId = getVisibleQuestions()[0].id; render(); });
elements.jump.addEventListener("change", jumpToQuestion);
elements.reset.addEventListener("click", resetProgress);
elements.themeToggle.addEventListener("click", toggleTheme);

applyTheme();
render();
