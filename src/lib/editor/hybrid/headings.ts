import type { Node as PmNode } from "@milkdown/kit/prose/model";
import { NodeSelection, type EditorState } from "@milkdown/kit/prose/state";
import { Decoration } from "@milkdown/kit/prose/view";
import { createMarkChip } from "./sourceRowUi";

function headingHashes(level: number): string {
  return "#".repeat(Math.min(6, Math.max(1, level))) + " ";
}

function isBlankHeading(node: PmNode): boolean {
  if (node.type.name !== "heading") return false;
  return node.textContent.trim().length === 0;
}

function headingWidget(pos: number, level: number): Decoration {
  const hashes = headingHashes(level);
  return Decoration.widget(
    pos,
    () => {
      const el = createMarkChip(hashes);
      el.classList.add("lunark-md-heading-mark");
      return el;
    },
    { side: -1, key: `lunark-h-${pos}-${level}` },
  );
}

/**
 * 标题 `#` 前缀：
 * - 空选区（光标）：光标所在标题露出
 * - 非空选区：**与选区相交的标题保持露出**
 *
 * 与行内 mark 分隔符同理——划词时装饰集合保持稳定，
 * 避免 `#` 出现/消失导致标题行重排引起的正文抖动。
 */
export function collectHeadingDecoration(state: EditorState): Decoration[] {
  const { selection } = state;
  if (selection instanceof NodeSelection) return [];

  if (selection.empty) {
    const $from = selection.$from;
    const parent = $from.parent;
    if (parent.type.name !== "heading") return [];
    if (isBlankHeading(parent)) return [];
    const level = Number(parent.attrs.level ?? 1);
    return [headingWidget($from.start(), level)];
  }

  const out: Decoration[] = [];
  state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
    if (node.type.name !== "heading") return true;
    if (isBlankHeading(node)) return true;
    out.push(headingWidget(pos + 1, Number(node.attrs.level ?? 1)));
    return true;
  });
  return out;
}

/** 空标题（无有效正文）始终露出 `#` */
export function collectEmptyHeadingDecorations(
  state: EditorState,
): Decoration[] {
  const out: Decoration[] = [];
  state.doc.descendants((node, pos) => {
    if (node.type.name !== "heading") return true;
    if (!isBlankHeading(node)) return true;
    const level = Number(node.attrs.level ?? 1);
    const hashes = headingHashes(level);
    const contentStart = pos + 1;
    out.push(
      Decoration.node(pos, pos + node.nodeSize, {
        class: "lunark-empty-heading-block",
        "data-lunark-h-level": String(level),
      }),
    );
    out.push(
      Decoration.widget(
        contentStart,
        () => {
          const el = createMarkChip(hashes);
          el.classList.add("lunark-md-heading-mark", "lunark-md-empty-heading");
          return el;
        },
        { side: -1, key: `lunark-empty-h-${pos}-${level}` },
      ),
    );
    return true;
  });
  return out;
}
