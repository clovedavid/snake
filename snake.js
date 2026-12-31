(function () {
  'use strict';

  const COLS = 20;
  const ROWS = 20;
  const CELL = 20;
  const TICK_MS = 140;

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayText = document.getElementById('overlay-text');
  const startBtn = document.getElementById('start-btn');

  const UP = { x: 0, y: -1 };
  const DOWN = { x: 0, y: 1 };
  const LEFT = { x: -1, y: 0 };
  const RIGHT = { x: 1, y: 0 };

  let snake = [];
  let direction = RIGHT;
  let pendingDirection = RIGHT;
  let food = null;
  let score = 0;
  let state = 'ready'; // ready | running | paused | over
  let timer = null;

  function reset() {
    snake = [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 }
    ];
    direction = RIGHT;
    pendingDirection = RIGHT;
    score = 0;
    scoreEl.textContent = '0';
    food = spawnFood();
    state = 'ready';
    stopTimer();
  }

  function start() {
    if (state === 'over') reset();
    state = 'running';
    hideOverlay();
    startTimer();
    draw();
  }

  function togglePause() {
    if (state === 'running') {
      state = 'paused';
      stopTimer();
      showOverlay('已暂停', '按空格或点击按钮继续游戏。', '继续游戏');
    } else if (state === 'paused') {
      state = 'running';
      hideOverlay();
      startTimer();
    }
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(step, TICK_MS);
  }

  function stopTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function spawnFood() {
    const free = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!snake.some(function (seg) { return seg.x === x && seg.y === y; })) {
          free.push({ x: x, y: y });
        }
      }
    }
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  function step() {
    direction = pendingDirection;

    const head = snake[0];
    const next = { x: head.x + direction.x, y: head.y + direction.y };

    const hitWall = next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS;
    const hitSelf = snake.some(function (seg) {
      return seg.x === next.x && seg.y === next.y;
    });

    if (hitWall || hitSelf) {
      gameOver();
      return;
    }

    snake.unshift(next);

    if (food && next.x === food.x && next.y === food.y) {
      score += 10;
      scoreEl.textContent = String(score);
      food = spawnFood();
      if (!food) {
        win();
        return;
      }
    } else {
      snake.pop();
    }

    draw();
  }

  function gameOver() {
    state = 'over';
    stopTimer();
    showOverlay('游戏结束', '本局得分：' + score + '。按 R 或点击按钮再玩一次。', '重新开始');
  }

  function win() {
    state = 'over';
    stopTimer();
    showOverlay('通关了！', '整块棋盘都被你填满了，得分：' + score + '。', '重新开始');
  }

  function showOverlay(title, text, buttonText) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    startBtn.textContent = buttonText;
    overlay.classList.remove('hidden');
  }

  function hideOverlay() {
    overlay.classList.add('hidden');
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#1a2233';
    ctx.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, canvas.height);
      ctx.stroke();
    }
    for (let i = 1; i < ROWS; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(canvas.width, i * CELL);
      ctx.stroke();
    }

    if (food) {
      ctx.fillStyle = '#f87171';
      roundRect(food.x * CELL + 3, food.y * CELL + 3, CELL - 6, CELL - 6, 5);
      ctx.fill();
    }

    snake.forEach(function (seg, index) {
      ctx.fillStyle = index === 0 ? '#22c55e' : '#4ade80';
      roundRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4, index === 0 ? 6 : 4);
      ctx.fill();
    });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function queueDirection(next) {
    // 禁止 180° 掉头；以当前实际方向为准，避免同一 tick 内连续按键导致自撞
    if (next.x === -direction.x && next.y === -direction.y) return;
    if (next.x === direction.x && next.y === direction.y) return;
    pendingDirection = next;
  }

  document.addEventListener('keydown', function (event) {
    switch (event.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        queueDirection(UP);
        event.preventDefault();
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        queueDirection(DOWN);
        event.preventDefault();
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        queueDirection(LEFT);
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        queueDirection(RIGHT);
        event.preventDefault();
        break;
      case ' ':
        event.preventDefault();
        if (state === 'ready' || state === 'over') start();
        else togglePause();
        break;
      case 'r':
      case 'R':
        reset();
        start();
        break;
    }
  });

  startBtn.addEventListener('click', function () {
    if (state === 'paused') togglePause();
    else start();
  });

  reset();
  draw();
})();
