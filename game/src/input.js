export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 500, y: 300, down: false, clicked: false };
    this._spacePressed = false;
    this._spaceConsumed = true;

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(k) || e.code === 'Space') {
        e.preventDefault();
      }
      this.keys.add(k);
      if (e.code === 'Space') {
        this.keys.add('space');
        if (!this._spacePressed) {
          this._spacePressed = true;
          this._spaceConsumed = false; // new press
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (e.code === 'Space') {
        this.keys.delete('space');
        this._spacePressed = false;
      }
    });

    const updateMouse = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    canvas.addEventListener('mousemove', updateMouse);
    canvas.addEventListener('mousedown', (e) => {
      updateMouse(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });

    // Touch support: tap to kick toward touch point
    canvas.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (t.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (t.clientY - r.top) * (canvas.height / r.height);
      this.mouse.down = true;
      this.mouse.clicked = true;
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      const t = e.changedTouches[0];
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (t.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (t.clientY - r.top) * (canvas.height / r.height);
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchend', () => { this.mouse.down = false; });
  }

  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv; y *= inv;
    }
    return { x, y };
  }

  shootPressed() {
    return this.keys.has(' ') || this.keys.has('space');
  }

  consumeShootPress() {
    if (!this._spaceConsumed && this._spacePressed) {
      this._spaceConsumed = true;
      return true;
    }
    return false;
  }

  consumeClick() {
    if (this.mouse.clicked) {
      this.mouse.clicked = false;
      return true;
    }
    return false;
  }
}
