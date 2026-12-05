import type { Mark, MarkType, Node as PmNode } from "@milkdown/kit/prose/model";
import { NodeSelection, type EditorState } from "@milkdown/kit/prose/state";
import { Decoration } from "@milkdown/kit/prose/view";
import { MARK_DELIMS } from "./constants";
import { createMarkChip } from "./sourceRowUi";

function findMarkRange(
  doc: PmNode,
  pos: number,
  type: MarkType,
): { from: number; to: number } | null {
  const $pos = doc.resolve(pos);
  const { parent, parentOffset } = $pos;
  if (!parent.isTextblock) return null;

  const start = $pos.start();
  const childAfter = parent.childAfter(parentOffset);
  let probe: Mark | undefined;

  if (childAfter.node) {
    probe = type.isInSet(childAfter.node.marks) ?? undefined;
  }
  if (!probe && parentOffset > 0) {
    const before = parent.childBefore(parentOffset);
    if (before.node) {
      probe = type.isInSet(before.node.marks) ?? undefined;
    }
  }
  if (!probe) return null;

  let startIndex = $pos.index();
  if (!childAfter.node && startIndex > 0) {
    startIndex -= 1;
  }
  let endIndex = startIndex + 1;

  let from = start;
  for (let i = 0; i < startIndex; i++) from += parent.child(i)!.nodeSize;
  let to = from + parent.child(startIndex)!.nodeSize;

  while (
    startIndex > 0 &&
    probe.isInSet(parent.child(startIndex - 1)!.marks)
  ) {
    startIndex -= 1;
    from -= parent.child(startIndex)!.nodeSize;
  }
  while (
    endIndex < parent.childCount &&
    probe.isInSet(parent.child(endIndex)!.marks)
  ) {
    to += parent.child(endIndex)!.nodeSize;
    endIndex += 1;
  }
  return { from, to };
}

function linkCloseDelim(mark: Mark): string {
  const href = String(mark.attrs.href ?? "");
  const title = mark.attrs.title ? String(mark.attrs.title) : "";
  if (title) return `](${href} "${title}")`;
  return `](${href})`;
}

function isRelevantMark(mark: Mark): boolean {
  return mark.type.name === "link" || !!MARK_DELIMS[mark.type.name];
}

function markKey(mark: Mark): string {
  return `${mark.type.name}|${JSON.stringify(mark.attrs)}`;
}

function nearbyMarks(state: EditorState): Mark[] {
  const $pos = state.selection.$from;
  const found = new Map<string, Mark>();
  const add = (marks: readonly Mark[]) => {
    for (const mark of marks) {
      if (isRelevantMark(mark)) {
        found.set(markKey(mark), mark);
      }
    }
  };
  add($pos.marks());
  const { parent, parentOffset } = $pos;
  if (parentOffset > 0) {
    const before = parent.childBefore(parentOffset);
    if (before.node?.isText) add(before.node.marks);
  }
  if (parentOffset < parent.content.size) {
    const after = parent.childAfter(parentOffset);
    if (after.node?.isText) add(after.node.marks);
  }
  return [...found.values()];
}

/** 非空选区：收集与选区相交的全部行内 mark（各带一个选区内探测点） */
function marksIntersectingSelection(
  state: EditorState,
): Array<{ mark: Mark; pos: number }> {
  const { selection } = state;
  const out: Array<{ mark: Mark; pos: number }> = [];
  const seen = new Set<string>();
  state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
    if (!node.isText) return true;
    for (const mark of node.marks) {
      if (!isRelevantMark(mark)) continue;
      const key = markKey(mark);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ mark, pos });
    }
    return true;
  });
  return out;
}

function pushMarkDecorations(
  out: Decoration[],
  seen: Set<string>,
  state: EditorState,
  mark: Mark,
  probe: number,
  requireContain: number | null,
): void {
  const range =
    findMarkRange(state.doc, probe, mark.type) ??
    (probe > 0
      ? findMarkRange(state.doc, probe - 1, mark.type)
      : null) ??
    findMarkRange(state.doc, probe + 1, mark.type);
  if (!range) return;
  if (requireContain != null) {
    if (requireContain < range.from || requireContain > range.to) return;
  }
  const key = `${mark.type.name}:${range.from}:${range.to}`;
  if (seen.has(key)) return;
  seen.add(key);

  if (mark.type.name === "link") {
    out.push(
      Decoration.widget(range.from, () => createMarkChip("["), {
        side: -1,
        key: `lunark-open-${key}`,
      }),
      Decoration.widget(
        range.to,
        () => {
          const el = createMarkChip(linkCloseDelim(mark));
          el.classList.add("lunark-md-link-close");
          return el;
        },
        { side: 1, key: `lunark-close-${key}` },
      ),
    );
    return;
  }

  const delim = MARK_DELIMS[mark.type.name];
  if (!delim) return;
  const [open, close] = delim;
  out.push(
    Decoration.widget(range.from, () => createMarkChip(open), {
      side: -1,
      key: `lunark-open-${key}`,
    }),
    Decoration.widget(range.to, () => createMarkChip(close), {
      side: 1,
      key: `lunark-close-${key}`,
    }),
  );
}

/**
 * 露出语法糖的 mark 装饰：
 * - 空选区（光标）：光标在 mark 内或紧贴前后时露出（Typora 风格）
 * - 非空选区：**与选区相交的 mark 保持露出**
 *
 * 划词瞬间（选区空 ↔ 非空切换）装饰集合不变，避免分隔符出现/消失
 * 造成行宽突变、正文换行重排的「抖一下」。
 */
export function collectInlineMarkDecorations(state: EditorState): Decoration[] {
  const { selection } = state;
  if (selection instanceof NodeSelection) return [];

  if (selection.empty) {
    const $from = selection.$from;
    const parent = $from.parent;
    if (parent.type.name === "code_block" || parent.type.spec.code) {
      return [];
    }
  }

  const out: Decoration[] = [];
  const seen = new Set<string>();

  if (selection.empty) {
    const $from = selection.$from;
    for (const mark of nearbyMarks(state)) {
      pushMarkDecorations(out, seen, state, mark, $from.pos, $from.pos);
    }
    return out;
  }

  for (const { mark, pos } of marksIntersectingSelection(state)) {
    pushMarkDecorations(out, seen, state, mark, pos, null);
  }
  return out;
}
