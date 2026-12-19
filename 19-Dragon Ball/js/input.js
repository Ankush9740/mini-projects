(function (DB) {
  "use strict";

  const ACTIONS = [
    "left",
    "right",
    "jump",
    "punch",
    "kick",
    "ki",
    "kame",
    "charge",
    "transform",
    "pause",
  ];

  const DEFAULT_BINDINGS = {
    left: "KeyA",
    right: "KeyD",
    jump: "KeyW",
    punch: "KeyJ",
    kick: "KeyK",
    ki: "KeyL",
    kame: "Space",
    charge: "ShiftLeft",
    transform: "KeyT",
    pause: "Escape",
  };

  // Secondary ergonomic defaults preserved automatically if not reassigned to another action
  const SECONDARY_DEFAULTS = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "jump",
    ShiftRight: "charge",
  };

  class InputManager {
    constructor() {
      this.down = Object.create(null);
      this.pressed = Object.create(null);
      this.touchDown = Object.create(null);
      this.touchPressed = Object.create(null);
      this.bindings = { ...DEFAULT_BINDINGS };
      this._codeToAction = Object.create(null);
      this._captureCb = null;
      this._rebuildLookup();

      this._boundKeyDown = this._onKeyDown.bind(this);
      this._boundKeyUp = this._onKeyUp.bind(this);
      this._boundBlur = this._onBlur.bind(this);
      window.addEventListener("keydown", this._boundKeyDown);
      window.addEventListener("keyup", this._boundKeyUp);
      window.addEventListener("blur", this._boundBlur);
    }

    getDefaultBindings() {
      return { ...DEFAULT_BINDINGS };
    }

    getBindings() {
      return { ...this.bindings };
    }

    getActions() {
      return ACTIONS.slice();
    }

    setBindings(map) {
      this.bindings = { ...DEFAULT_BINDINGS };
      if (map && typeof map === "object") {
        for (const action of ACTIONS) {
          if (typeof map[action] === "string" && map[action].length > 0) {
            this.bindings[action] = map[action];
          }
        }
      }
      this._rebuildLookup();
    }

    rebind(action, code) {
      if (!ACTIONS.includes(action) || !code) return { swappedWith: null };
      let swappedWith = null;
      const oldCode = this.bindings[action];
      for (const other of ACTIONS) {
        if (other !== action && this.bindings[other] === code) {
          this.bindings[other] = oldCode;
          swappedWith = other;
          break;
        }
      }
      this.bindings[action] = code;
      this._rebuildLookup();
      return { swappedWith };
    }

    resetBindings() {
      this.bindings = { ...DEFAULT_BINDINGS };
      this._rebuildLookup();
      return this.getBindings();
    }

    _rebuildLookup() {
      const map = Object.create(null);
      for (const action of ACTIONS) {
        const code = this.bindings[action];
        if (code) map[code] = action;
      }
      for (const [secCode, secAction] of Object.entries(SECONDARY_DEFAULTS)) {
        // Keep Arrow / right-Shift secondary shortcuts unless user explicitly bound that key elsewhere
        if (!map[secCode]) {
          map[secCode] = secAction;
        }
      }
      this._codeToAction = map;
    }

    formatCode(code) {
      if (!code) return "?";
      if (code === "Space") return "SPACE";
      if (code === "Escape") return "ESC";
      if (code === "Enter") return "ENTER";
      if (code === "ShiftLeft") return "L-SHIFT";
      if (code === "ShiftRight") return "R-SHIFT";
      if (code === "ControlLeft") return "L-CTRL";
      if (code === "ControlRight") return "R-CTRL";
      if (code === "AltLeft") return "L-ALT";
      if (code === "AltRight") return "R-ALT";
      if (code === "ArrowLeft") return "\u2190";
      if (code === "ArrowRight") return "\u2192";
      if (code === "ArrowUp") return "\u2191";
      if (code === "ArrowDown") return "\u2193";
      if (code.startsWith("Key")) return code.slice(3);
      if (code.startsWith("Digit")) return code.slice(5);
      if (code.startsWith("Numpad")) return "NUM " + code.slice(6);
      return code.toUpperCase();
    }

    startCapture(cb) {
      this._captureCb = cb;
      this._onBlur();
    }

    cancelCapture() {
      this._captureCb = null;
    }

    isCapturing() {
      return typeof this._captureCb === "function";
    }

    _normalizeCode(e) {
      if (e.code) return e.code;
      const k = (e.key || "").toLowerCase();
      if (k === " ") return "Space";
      if (k === "escape") return "Escape";
      if (k === "shift") return "ShiftLeft";
      if (k === "arrowleft") return "ArrowLeft";
      if (k === "arrowright") return "ArrowRight";
      if (k === "arrowup") return "ArrowUp";
      if (k === "arrowdown") return "ArrowDown";
      if (k.length === 1 && k >= "a" && k <= "z") return "Key" + k.toUpperCase();
      if (k.length === 1 && k >= "0" && k <= "9") return "Digit" + k;
      return k;
    }

    _resolveAction(e) {
      const code = this._normalizeCode(e);
      if (code && this._codeToAction[code]) return this._codeToAction[code];
      return null;
    }

    _onKeyDown(e) {
      DB.Audio.unlock();
      if (this._captureCb) {
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        const code = this._normalizeCode(e);
        const cb = this._captureCb;
        this._captureCb = null;
        cb(code);
        return;
      }

      const action = this._resolveAction(e);
      if (!action) return;
      if (
        e.code === "Space" ||
        e.key === " " ||
        (e.code && e.code.startsWith("Arrow")) ||
        (e.key && e.key.startsWith("Arrow"))
      ) {
        e.preventDefault();
      }
      if (e.repeat) return; // Prevent OS auto-repeat triggering attacks
      if (!this.down[action]) {
        this.pressed[action] = true;
      }
      this.down[action] = true;
    }

    _onKeyUp(e) {
      if (this._captureCb) return;
      const action = this._resolveAction(e);
      if (!action) return;
      this.down[action] = false;
    }

    _onBlur() {
      for (const k in this.down) this.down[k] = false;
      for (const k in this.touchDown) this.touchDown[k] = false;
    }

    setTouch(action, isActive) {
      DB.Audio.unlock();
      if (isActive && !this.touchDown[action]) {
        this.touchPressed[action] = true;
      }
      this.touchDown[action] = isActive;
    }

    isDown(action) {
      return !!(this.down[action] || this.touchDown[action]);
    }

    justPressed(action) {
      return !!(this.pressed[action] || this.touchPressed[action]);
    }

    endFrame() {
      for (const k in this.pressed) this.pressed[k] = false;
      for (const k in this.touchPressed) this.touchPressed[k] = false;
    }

    destroy() {
      window.removeEventListener("keydown", this._boundKeyDown);
      window.removeEventListener("keyup", this._boundKeyUp);
      window.removeEventListener("blur", this._boundBlur);
    }
  }

  DB.Input = new InputManager();
})(window.DB = window.DB || {});
