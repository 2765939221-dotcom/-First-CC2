// 常量
const FOCUS_TIME = 25 * 60;   // 专注 25 分钟
const BREAK_TIME = 5 * 60;    // 休息 5 分钟

// 状态
const STATE = { IDLE: 'idle', RUNNING: 'running', PAUSED: 'paused' };

let currentState = STATE.IDLE;
let isFocusMode = true;        // true=专注, false=休息
let remaining = FOCUS_TIME;    // 剩余秒数
let timerInterval = null;
let pomodoroCount = 0;

// DOM 元素
const timerEl = document.getElementById('timer');
const modeIndicator = document.getElementById('modeIndicator');
const btnStartPause = document.getElementById('btnStartPause');
const btnReset = document.getElementById('btnReset');
const countEl = document.getElementById('count');
const iconPlay = document.getElementById('iconPlay');
const iconPause = document.getElementById('iconPause');

// 格式化 mm:ss
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

// 更新界面
function updateUI() {
  timerEl.textContent = formatTime(remaining);

  // 模式标签
  if (isFocusMode) {
    modeIndicator.textContent = '专注中';
    modeIndicator.className = 'mode-indicator focus';
  } else {
    modeIndicator.textContent = '休息中';
    modeIndicator.className = 'mode-indicator break';
  }

  // 播放/暂停图标切换
  if (currentState === STATE.RUNNING) {
    iconPlay.style.display = 'none';
    iconPause.style.display = '';
    btnStartPause.title = '暂停';
  } else {
    iconPlay.style.display = '';
    iconPause.style.display = 'none';
    btnStartPause.title = '开始';
  }

  countEl.textContent = pomodoroCount;
}

// 开始计时
function start() {
  if (currentState === STATE.RUNNING) return;

  if (currentState === STATE.IDLE) {
    remaining = isFocusMode ? FOCUS_TIME : BREAK_TIME;
  }

  currentState = STATE.RUNNING;
  updateUI();

  timerInterval = setInterval(() => {
    remaining--;

    if (remaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      onTimerEnd();
      return;
    }

    timerEl.textContent = formatTime(remaining);
  }, 1000);
}

// 暂停计时
function pause() {
  if (currentState !== STATE.RUNNING) return;

  clearInterval(timerInterval);
  timerInterval = null;
  currentState = STATE.PAUSED;
  updateUI();
}

// 重置到当前模式的初始时间
function reset() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  currentState = STATE.IDLE;
  remaining = isFocusMode ? FOCUS_TIME : BREAK_TIME;
  updateUI();
}

// 播放提示音（使用 Web Audio API）
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 800;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
  } catch (e) {
    // 静默忽略
  }
}

// 计时结束
function onTimerEnd() {
  playBeep();

  if (isFocusMode) {
    // 专注结束 → 完成一个番茄 → 进入休息
    pomodoroCount++;
    if (window.electronAPI) {
      window.electronAPI.notify('番茄钟', '专注结束，休息一下吧！');
    }
    isFocusMode = false;
  } else {
    // 休息结束 → 进入专注
    if (window.electronAPI) {
      window.electronAPI.notify('番茄钟', '休息结束，开始专注！');
    }
    isFocusMode = true;
  }

  currentState = STATE.IDLE;
  remaining = isFocusMode ? FOCUS_TIME : BREAK_TIME;
  updateUI();
}

// 事件绑定
btnStartPause.addEventListener('click', () => {
  if (currentState === STATE.RUNNING) {
    pause();
  } else {
    start();
  }
});

btnReset.addEventListener('click', reset);
