import { mount } from "./ui";

const root = document.querySelector("#app");
if (!root) throw new Error("Missing #app");
const canvas = document.createElement("canvas");
canvas.id = "map";
root.appendChild(canvas);
mount(root as HTMLElement, canvas);
