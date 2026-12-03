import { mount, reportError } from "./ui";

function guard(err: unknown) {
  const text = err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err);
  reportError(text);
}

window.addEventListener("error", (ev) => guard(ev.error ?? ev.message));
window.addEventListener("unhandledrejection", (ev) => guard(ev.reason));

const root = document.querySelector("#app");
if (!root) throw new Error("Missing #app");
const canvas = document.createElement("canvas");
canvas.id = "map";
root.appendChild(canvas);
try {
  mount(root as HTMLElement, canvas);
} catch (err) {
  guard(err);
}
