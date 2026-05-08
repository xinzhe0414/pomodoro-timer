// ---- 常量 ----
const WORK_MINUTES = 25;
const BREAK_MINUTES = 5;
const WORK_SECONDS = WORK_MINUTES * 60;
const BREAK_SECONDS = BREAK_MINUTES * 60;
const CIRCUMFERENCE = 2 * Math.PI * 90; // ≈ 565.48

// ---- DOM 元素 ----
const timerText = document.getElementById('timer-text');
const sessionLabel = document.getElementById('session-label');
const progressCircle = document.getElementById('progress-circle');
const countToday = document.getElementById('count-today');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');

// ---- 状态 ----
let totalSeconds = WORK_SECONDS;
let remaining = WORK_SECONDS;
let intervalId = null;
let isWorkSession = true;
let isPaused = false;
let pomodoroCount = 0;

// ---- 初始化 ----
progressCircle.style.strokeDasharray = CIRCUMFERENCE;
progressCircle.style.strokeDashoffset = '0';
loadTodayCount();
updateDisplay();

// ---- 事件监听 ----
btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);

// 窗口控制
document.getElementById('btn-minimize').addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.minimize();
});
document.getElementById('btn-close').addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.close();
});

// ---- 定时器逻辑 ----
function startTimer() {
  if (intervalId) return;

  if (isPaused) {
    isPaused = false;
  } else {
    remaining = totalSeconds;
  }

  btnStart.style.display = 'none';
  btnPause.style.display = 'inline-block';
  updateSessionLabel();

  intervalId = setInterval(tick, 1000);
  tick(); // 立即执行一次
}

function pauseTimer() {
  clearInterval(intervalId);
  intervalId = null;
  isPaused = true;
  btnStart.style.display = 'inline-block';
  btnPause.style.display = 'none';
  btnStart.textContent = '继续';
}

function resetTimer() {
  clearInterval(intervalId);
  intervalId = null;
  isPaused = false;
  isWorkSession = true;
  totalSeconds = WORK_SECONDS;
  remaining = WORK_SECONDS;
  btnStart.style.display = 'inline-block';
  btnPause.style.display = 'none';
  btnStart.textContent = '开始专注';
  progressCircle.classList.remove('break-mode');
  sessionLabel.textContent = '准备开始';
  updateDisplay();
}

function tick() {
  if (remaining <= 0) {
    clearInterval(intervalId);
    intervalId = null;
    switchSession();
    return;
  }

  remaining--;
  updateDisplay();
}

function updateDisplay() {
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // 更新进度环
  const progress = remaining / totalSeconds;
  progressCircle.style.strokeDashoffset = CIRCUMFERENCE * (1 - progress);
}

function updateSessionLabel() {
  if (isWorkSession) {
    sessionLabel.textContent = '🍅 工作中';
  } else {
    sessionLabel.textContent = '☕ 休息中';
  }
}

function switchSession() {
  if (isWorkSession) {
    // 一个番茄完成
    pomodoroCount++;
    saveTodayCount();
    countToday.textContent = pomodoroCount;

    // 发送通知
    notify('🍅 番茄完成！', `已完成 ${pomodoroCount} 个番茄，该休息一下了。`);

    // 切换到休息
    isWorkSession = false;
    totalSeconds = BREAK_SECONDS;
    remaining = BREAK_SECONDS;
    progressCircle.classList.add('break-mode');
    btnStart.textContent = '开始休息';
  } else {
    // 休息结束
    notify('☕ 休息结束', '该开始新的番茄了，加油！');

    // 切换到工作
    isWorkSession = true;
    totalSeconds = WORK_SECONDS;
    remaining = WORK_SECONDS;
    progressCircle.classList.remove('break-mode');
    btnStart.textContent = '开始专注';
  }

  btnStart.style.display = 'inline-block';
  btnPause.style.display = 'none';
  updateSessionLabel();
  updateDisplay();
}

function notify(title, body) {
  // 通过 Electron 通知 / 或浏览器通知
  if (window.electronAPI) {
    window.electronAPI.notify(title, body);
  } else if (window.Notification && Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}

// ---- 持久化今日计数 ----
function getTodayKey() {
  const now = new Date();
  return `pomodoro_${now.getFullYear()}_${now.getMonth()}_${now.getDate()}`;
}

function loadTodayCount() {
  const key = getTodayKey();
  pomodoroCount = parseInt(localStorage.getItem(key) || '0', 10);
  countToday.textContent = pomodoroCount;
}

function saveTodayCount() {
  const key = getTodayKey();
  localStorage.setItem(key, pomodoroCount);
  countToday.textContent = pomodoroCount;
}
