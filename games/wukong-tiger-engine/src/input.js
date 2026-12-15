// Powered by 3a/core Input (keyboard, mouse, safe lockPointer, touch stick/buttons, subscription & resetId tracking).
import { Input as BaseInput } from "3a/core";

export class Input extends BaseInput {
  constructor(dom) {
    super(dom, { pointerLock: true, ignoreTyping: false, preventKeys: ["Space", "Tab"] });
    if (typeof window !== "undefined") {
      removeEventListener("blur", this._onBlur);
      this._onBlur = () => this.reset();
      addEventListener("blur", this._onBlur);
    }
  }
}
