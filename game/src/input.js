// Keyboard, mouse and touch input. Held directions feed smooth movement;
// taps feed dash, echo-ping, pause and restart.
export function createInput(canvas, handlers) {
  const held = new Set();
  const touch = new Set();
  let pointer = null;

  const directionKeys = {
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
  };

  window.addEventListener("keydown", (event) => {
    if (directionKeys[event.code]) {
      held.add(directionKeys[event.code]);
      event.preventDefault();
    }
    if (event.repeat) return;
    if (event.code === "Space" || event.code === "ShiftLeft" || event.code === "ShiftRight") {
      handlers.dash();
      event.preventDefault();
    }
    if (event.code === "KeyE" || event.code === "KeyQ") handlers.ping();
    if (event.code === "KeyP" || event.code === "Escape") handlers.pause();
    if (event.code === "KeyR") handlers.restart();
    if (event.code === "KeyM") handlers.mute();
    if (event.code === "KeyH") handlers.help();
    if (event.code === "Enter") handlers.confirm();
  });
  window.addEventListener("keyup", (event) => {
    if (directionKeys[event.code]) held.delete(directionKeys[event.code]);
  });
  window.addEventListener("blur", () => {
    held.clear();
    touch.clear();
  });

  canvas.addEventListener("pointerdown", (event) => {
    pointer = canvasPoint(canvas, event);
    handlers.pointer(pointer, event);
  });
  canvas.addEventListener("pointermove", (event) => {
    pointer = canvasPoint(canvas, event);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  document.querySelectorAll("[data-dir]").forEach((button) => {
    const dir = button.dataset.dir;
    const on = (event) => {
      event.preventDefault();
      if (dir === "dash") handlers.dash();
      else touch.add(dir);
      handlers.confirm();
    };
    const off = (event) => {
      event.preventDefault();
      touch.delete(dir);
    };
    button.addEventListener("pointerdown", on);
    button.addEventListener("pointerup", off);
    button.addEventListener("pointercancel", off);
    button.addEventListener("pointerleave", off);
  });

  return {
    axis() {
      let x = 0;
      let y = 0;
      if (held.has("left") || touch.has("left")) x -= 1;
      if (held.has("right") || touch.has("right")) x += 1;
      if (held.has("up") || touch.has("up")) y -= 1;
      if (held.has("down") || touch.has("down")) y += 1;
      const length = Math.hypot(x, y) || 1;
      return { x: x / length, y: y / length, moving: x !== 0 || y !== 0 };
    },
    pointer: () => pointer,
  };
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}
