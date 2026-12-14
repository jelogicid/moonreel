// Keyboard and mouse/touch input handler for MOONREEL.

export class InputController {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.actionHeld = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.clickQueue = [];
    this._bind();
  }

  _toViewCoords(clientX, clientY, viewWidth, viewHeight) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * viewWidth,
      y: ((clientY - rect.top) / rect.height) * viewHeight,
    };
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) {
          this.actionHeld = true;
          this.onAction({ type: 'press' });
        }
      } else if (e.code === 'KeyJ') {
        this.onAction({ type: 'toggleJournal' });
      } else if (e.code === 'KeyS') {
        this.onAction({ type: 'toggleShop' });
      } else if (e.code === 'KeyM') {
        this.onAction({ type: 'toggleMute' });
      } else if (e.code === 'Digit1') {
        this.onAction({ type: 'spot', index: 0 });
      } else if (e.code === 'Digit2') {
        this.onAction({ type: 'spot', index: 1 });
      } else if (e.code === 'Digit3') {
        this.onAction({ type: 'spot', index: 2 });
      } else if (e.code === 'Escape') {
        this.onAction({ type: 'closeOverlay' });
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.actionHeld = false;
        this.onAction({ type: 'release' });
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.canvas.setPointerCapture?.(e.pointerId);
      this.actionHeld = true;
      this.clickQueue.push({ clientX: e.clientX, clientY: e.clientY, down: true });
    });

    window.addEventListener('pointerup', (e) => {
      if (this.actionHeld) {
        this.actionHeld = false;
        this.onAction({ type: 'release' });
      }
      this.pointerUp = { clientX: e.clientX, clientY: e.clientY };
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this.lastPointer = { clientX: e.clientX, clientY: e.clientY };
    });
  }

  consumeClicks(viewWidth, viewHeight) {
    const out = [];
    while (this.clickQueue.length > 0) {
      const c = this.clickQueue.shift();
      out.push(this._toViewCoords(c.clientX, c.clientY, viewWidth, viewHeight));
    }
    return out;
  }

  getPointer(viewWidth, viewHeight) {
    if (!this.lastPointer) return null;
    return this._toViewCoords(this.lastPointer.clientX, this.lastPointer.clientY, viewWidth, viewHeight);
  }
}
