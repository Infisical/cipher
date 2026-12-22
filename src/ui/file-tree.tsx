import * as React from "react";

import { ROW_WINDOW_THRESHOLD, useRowWindow } from "../lib/row-window";
import { useControllableState } from "../lib/use-controllable-state";
import { AnimatedCollapse } from "./animated-collapse";
import { Checkbox } from "./checkbox";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu";
import { EmptyScope } from "./empty";
import { Icon, type IconSource } from "./icon";
import { Input } from "./input";
import { MiddleTruncate } from "./middle-truncate";

import styles from "./data.module.css";

export interface FileTreeNode {
  id: string;
  name: string;
  type?: "file" | "folder";
  children?: readonly FileTreeNode[];
  meta?: React.ReactNode;
  icon?: IconSource;
  disabled?: boolean;
  /** Keeps the row usable but reads it as inactive, such as one a preview leaves unchanged. */
  muted?: boolean;
  label?: string;
}
export interface FileTreeProps {
  items: readonly FileTreeNode[];
  label: string;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (id: string, node: FileTreeNode) => void;
  selectable?: "all" | "files" | "folders" | "none";
  foldersOnly?: boolean;
  size?: "sm" | "md";
  maxHeight?: number;
  truncate?: "middle" | "end";
  empty?: React.ReactNode;
  /**
   * A checkbox on every row, for picking many. Checking a folder checks it and every row under it
   * that isn't disabled; a folder with only some of those checked reads as mixed. Rows under a
   * disabled folder can't be checked. A click, Enter or Space checks the row instead of selecting it.
   */
  checkable?: boolean;
  checkedIds?: readonly string[];
  defaultCheckedIds?: readonly string[];
  onCheckedChange?: (ids: string[]) => void;
  /**
   * Renders only the rows near the visible part of whatever scrolls the tree: the tree itself with
   * maxHeight, otherwise the scroll area or page around it. Unset, a tree showing more than 100 rows
   * is windowed and looks the same, without the expand and collapse motion. false renders every
   * row; true windows at any size.
   */
  virtual?: boolean;
  /** Buttons at the end of a row, shown while the row is hovered, focused or selected. */
  renderActions?: (node: FileTreeNode) => React.ReactNode;
  /** ContextMenuItem elements for a row's right-click and Shift+F10 menu. */
  renderContextMenu?: (node: FileTreeNode) => React.ReactNode;
  /** The row whose name is being edited in place. F2 starts it when onRename is set. */
  renaming?: string | null;
  onRenamingChange?: (id: string | null) => void;
  /** Called with a changed, non-empty name. Return a message to keep editing and show it. */
  onRename?: (
    id: string,
    name: string,
    node: FileTreeNode
  ) => string | void | Promise<string | void>;
}
type TreeEntry = {
  node: FileTreeNode;
  parent: string | null;
  level: number;
  setSize: number;
  position: number;
};
const folder = (node: FileTreeNode) =>
  node.type ? node.type === "folder" : node.children !== undefined;
const expandable = (node: FileTreeNode, foldersOnly: boolean) =>
  folder(node) && (node.children ?? []).some((child) => !foldersOnly || folder(child));
function selectedAncestors(
  nodes: readonly FileTreeNode[],
  selected: string | null
): string[] | null {
  if (selected === null) return [];
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (!node) return null;
    if (node.id === selected) return [];
    const childPath = selectedAncestors(node.children ?? [], selected);
    if (childPath) return [node.id, ...childPath];
  }
  return null;
}
export function FileTree({
  items,
  label,
  expanded,
  defaultExpanded = [],
  onExpandedChange,
  selected,
  defaultSelected = null,
  onSelect,
  selectable = "all",
  foldersOnly = false,
  size = "md",
  maxHeight,
  truncate = "middle",
  empty = "No files",
  renderActions,
  renderContextMenu,
  renaming,
  onRenamingChange,
  onRename,
  checkable = false,
  checkedIds,
  defaultCheckedIds = [],
  onCheckedChange,
  virtual
}: FileTreeProps) {
  const [editing, setEditing] = useControllableState<string | null>({
    value: renaming,
    defaultValue: null,
    onChange: onRenamingChange
  });
  const [renameError, setRenameError] = React.useState<{
    id: string;
    message: string;
  }>();
  const editingRef = React.useRef(editing);
  React.useLayoutEffect(() => {
    editingRef.current = editing;
  });
  const error = renameError && renameError.id === editing ? renameError.message : undefined;
  const [renamePending, setRenamePending] = React.useState(false);
  const [ownExpanded, setOwnExpanded] = React.useState<readonly string[]>(() => [
    ...new Set([
      ...defaultExpanded,
      ...(selectedAncestors(items, selected ?? defaultSelected) ?? [])
    ])
  ]);
  const [ownSelected, setOwnSelected] = React.useState<string | null>(defaultSelected);
  const [focused, setFocused] = React.useState<string | null>(null);
  const open = expanded ?? ownExpanded;
  const current = selected === undefined ? ownSelected : selected;
  const revealedSelection = React.useRef<string | null>(undefined);
  React.useEffect(() => {
    if (revealedSelection.current === current) return;
    const ancestors = selectedAncestors(items, current);
    if (!ancestors) return;
    revealedSelection.current = current;
    const next = [...new Set([...open, ...ancestors])];
    if (next.length !== open.length) {
      if (expanded === undefined) setOwnExpanded(next);
      onExpandedChange?.(next);
    }
  }, [current, items, open, expanded, onExpandedChange]);
  const targets = React.useRef(new Map<string, HTMLLIElement>());
  const tree = React.useRef<HTMLUListElement>(null);
  const focusWithin = React.useRef(false);
  const search = React.useRef({ text: "", time: 0 });
  const uid = React.useId();
  const openIds = React.useMemo(() => new Set(open), [open]);
  const visible = React.useMemo(() => {
    const entries: TreeEntry[] = [];
    const flatten = (nodes: readonly FileTreeNode[], parent: string | null, level: number) => {
      const shown = foldersOnly ? nodes.filter(folder) : nodes;
      shown.forEach((node, index) => {
        entries.push({ node, parent, level, setSize: shown.length, position: index + 1 });
        if (openIds.has(node.id)) flatten(node.children ?? [], node.id, level + 1);
      });
    };
    flatten(items, null, 1);
    return entries;
  }, [items, openIds, foldersOnly]);
  const visibleIds = React.useMemo(() => visible.map(({ node }) => node.id), [visible]);
  const shownIds = React.useMemo(() => new Set(visibleIds), [visibleIds]);
  const first = visible[0]?.node.id;
  const focusId =
    focused && shownIds.has(focused) ? focused : current && shownIds.has(current) ? current : first;
  const [checkedList, setCheckedList] = useControllableState<readonly string[]>({
    value: checkedIds,
    defaultValue: defaultCheckedIds,
    onChange: onCheckedChange && ((ids) => onCheckedChange([...ids]))
  });
  const checkedSet = React.useMemo(() => new Set(checkedList), [checkedList]);
  const checkGroups = React.useMemo(
    () => new WeakMap<FileTreeNode, string[]>(),
    [items, foldersOnly]
  );
  const checkGroup = (node: FileTreeNode): string[] => {
    const known = checkGroups.get(node);
    if (known) return known;
    const ids = node.disabled
      ? []
      : [
          node.id,
          ...(node.children ?? [])
            .filter((child) => !foldersOnly || folder(child))
            .flatMap(checkGroup)
        ];
    checkGroups.set(node, ids);
    return ids;
  };
  const blocked = React.useMemo(() => {
    const ids = new Set<string>();
    const block = (nodes: readonly FileTreeNode[]) =>
      nodes.forEach((node) => {
        ids.add(node.id);
        block(node.children ?? []);
      });
    const visit = (nodes: readonly FileTreeNode[]) =>
      nodes.forEach((node) =>
        node.disabled ? block(node.children ?? []) : visit(node.children ?? [])
      );
    if (checkable) visit(items);
    return ids;
  }, [checkable, items]);
  const canCheck = (node: FileTreeNode) => !blocked.has(node.id) && checkGroup(node).length > 0;
  const checkState = (node: FileTreeNode): boolean | "indeterminate" => {
    const ids = checkGroup(node);
    const count = ids.reduce((sum, id) => sum + (checkedSet.has(id) ? 1 : 0), 0);
    if (!count) return false;
    return count === ids.length ? true : "indeterminate";
  };
  const toggleCheck = (node: FileTreeNode) => {
    if (!canCheck(node)) return;
    const ids = checkGroup(node);
    if (checkState(node) === true) {
      const removed = new Set(ids);
      setCheckedList(checkedList.filter((id) => !removed.has(id)));
    } else setCheckedList([...checkedList, ...ids.filter((id) => !checkedSet.has(id))]);
  };
  const lastWindowed = React.useRef<boolean | null>(null);
  // Switching modes remounts every row, which would drop a rename draft.
  const windowed =
    editing != null && lastWindowed.current !== null
      ? lastWindowed.current
      : virtual === true || (virtual !== false && visible.length > ROW_WINDOW_THRESHOLD);
  React.useLayoutEffect(() => {
    lastWindowed.current = windowed;
  });
  const rowWindow = useRowWindow({
    enabled: windowed,
    track: false,
    holdTouched: false,
    keys: visibleIds,
    keepMounted: [focusId, editing].filter((id): id is string => Boolean(id)),
    estimate: size === "sm" ? 28 : 32
  });
  const pendingFocus = React.useRef<string | null>(null);
  const lostFocus = React.useRef(false);
  const expand = (id: string, value: boolean) => {
    if (openIds.has(id) === value) return;
    const next = value ? [...open.filter((x) => x !== id), id] : open.filter((x) => x !== id);
    if (expanded === undefined) setOwnExpanded(next);
    onExpandedChange?.(next);
  };
  const focus = (id: string | undefined) => {
    if (!id) return;
    setFocused(id);
    const target = targets.current.get(id);
    if (target) {
      pendingFocus.current = null;
      target.focus();
    } else pendingFocus.current = id;
  };
  React.useLayoutEffect(() => {
    // A row outside the window mounts on the render after it gains focus, and a tree that starts
    // or stops windowing mounts its rows again.
    const lost =
      lostFocus.current && (!document.activeElement || document.activeElement === document.body);
    lostFocus.current = false;
    const id = pendingFocus.current ?? (lost ? focusId : null);
    const target = id ? targets.current.get(id) : undefined;
    if (!target) return;
    pendingFocus.current = null;
    if (document.activeElement !== target) target.focus();
  });
  React.useLayoutEffect(() => {
    if (!focused || shownIds.has(focused)) return;
    const parents = new Map<string, string | null>();
    const visit = (nodes: readonly FileTreeNode[], parent: string | null) =>
      nodes.forEach((node) => {
        parents.set(node.id, parent);
        visit(node.children ?? [], node.id);
      });
    visit(items, null);
    let next = parents.get(focused);
    while (next && !shownIds.has(next)) next = parents.get(next);
    const target = next ?? first;
    if (target) {
      setFocused(target);
      if (focusWithin.current) targets.current.get(target)?.focus();
    }
  }, [focused, shownIds, items, first]);
  const canSelect = (node: FileTreeNode) =>
    !node.disabled &&
    (selectable === "all" ||
      (selectable === "files" && !folder(node)) ||
      (selectable === "folders" && folder(node)));
  const pick = (node: FileTreeNode) => {
    if (canSelect(node)) {
      if (selected === undefined) setOwnSelected(node.id);
      onSelect?.(node.id, node);
    } else if (expandable(node, foldersOnly) && !node.disabled)
      expand(node.id, !openIds.has(node.id));
  };
  const activate = (node: FileTreeNode) => {
    if (checkable && canCheck(node)) toggleCheck(node);
    else pick(node);
  };
  const startRename = (id: string) => {
    setRenameError(undefined);
    setEditing(id);
  };
  const stopRename = (id: string) => {
    setRenameError(undefined);
    setEditing(null);
    requestAnimationFrame(() => focus(id));
  };
  const commitRename = async (node: FileTreeNode, input: HTMLInputElement) => {
    const name = input.value.trim();
    if (renamePending) return;
    if (!name || name === node.name || !onRename) {
      stopRename(node.id);
      return;
    }
    setRenamePending(true);
    let message: string | void;
    try {
      message = await onRename(node.id, name, node);
    } catch (failure) {
      message = failure instanceof Error ? failure.message : "Couldn't rename. Try again.";
    } finally {
      setRenamePending(false);
    }
    if (editingRef.current !== node.id) return;
    if (message) setRenameError({ id: node.id, message });
    else if (input.value.trim() === name) stopRename(node.id);
  };
  const onKey = (event: React.KeyboardEvent<HTMLLIElement>, node: FileTreeNode) => {
    if (event.target !== event.currentTarget) return;
    const index = visible.findIndex((entry) => entry.node.id === node.id);
    const parent = visible[index]?.parent;
    let handled = true;
    switch (event.key) {
      case "ArrowDown":
        focus(visible[Math.min(visible.length - 1, index + 1)]?.node.id);
        break;
      case "ArrowUp":
        focus(visible[Math.max(0, index - 1)]?.node.id);
        break;
      case "Home":
        focus(visible[0]?.node.id);
        break;
      case "End":
        focus(visible[visible.length - 1]?.node.id);
        break;
      case "ArrowRight":
        if (expandable(node, foldersOnly) && !node.disabled) {
          if (!openIds.has(node.id)) expand(node.id, true);
          else
            focus(visible[index + 1]?.parent === node.id ? visible[index + 1]?.node.id : undefined);
        }
        break;
      case "ArrowLeft":
        if (expandable(node, foldersOnly) && openIds.has(node.id)) expand(node.id, false);
        else focus(parent ?? undefined);
        break;
      case "Enter":
      case " ":
        activate(node);
        break;
      case "F2":
        if (onRename && !node.disabled) startRename(node.id);
        else handled = false;
        break;
      default:
        handled = false;
        if (
          event.key.length === 1 &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey &&
          !event.nativeEvent.isComposing
        ) {
          const now = Date.now();
          search.current = {
            text: now - search.current.time < 500 ? search.current.text + event.key : event.key,
            time: now
          };
          const rest = [...visible.slice(index + 1), ...visible.slice(0, index + 1)];
          focus(
            rest.find((entry) =>
              entry.node.name.toLowerCase().startsWith(search.current.text.toLowerCase())
            )?.node.id
          );
        }
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const withMenu = (node: FileTreeNode, item: React.ReactElement) =>
    renderContextMenu ? (
      <ContextMenu key={node.id}>
        <ContextMenuTrigger asChild disabled={editing === node.id}>
          {item}
        </ContextMenuTrigger>
        <ContextMenuContent
          aria-label={`Actions for ${node.name}`}
          onClick={(event) => event.stopPropagation()}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const row = targets.current.get(node.id);
            if (editingRef.current === node.id) row?.querySelector("input")?.focus();
            else row?.focus();
          }}
        >
          {renderContextMenu(node)}
        </ContextMenuContent>
      </ContextMenu>
    ) : (
      item
    );
  const row = (
    { node, level, setSize, position }: TreeEntry,
    flat: boolean
  ): React.ReactElement => {
    const checked = checkable ? checkState(node) : undefined;
    const isOpen = openIds.has(node.id);
    return withMenu(
      node,
      <li
        key={node.id}
        ref={(element) => {
          if (element) {
            targets.current.set(node.id, element);
            return;
          }
          const previous = targets.current.get(node.id);
          if (previous?.contains(document.activeElement)) lostFocus.current = true;
          targets.current.delete(node.id);
        }}
        role="treeitem"
        aria-level={level}
        aria-setsize={setSize}
        aria-posinset={position}
        aria-expanded={expandable(node, foldersOnly) ? isOpen : undefined}
        aria-selected={checkable ? undefined : current === node.id}
        aria-checked={checked === "indeterminate" ? "mixed" : checked}
        aria-disabled={node.disabled || undefined}
        aria-label={node.label ?? node.name}
        tabIndex={focusId === node.id ? 0 : -1}
        data-row-item={flat ? node.id : undefined}
        style={flat ? ({ "--cipher-tree-depth": level - 1 } as React.CSSProperties) : undefined}
        onFocus={(event) => {
          // A control inside the row, such as a meta button, holds focus too, so the row stays mounted.
          if (
            event.target === event.currentTarget ||
            (event.target instanceof Element &&
              event.target.closest('[role="treeitem"]') === event.currentTarget)
          )
            setFocused(node.id);
        }}
        onKeyDown={(event) => onKey(event, node)}
        onClick={(event) => {
          event.stopPropagation();
          const control =
            event.target instanceof Element
              ? event.target.closest("button, a[href], input, select, textarea")
              : null;
          if (control && event.currentTarget.contains(control)) return;
          focus(node.id);
          activate(node);
        }}
      >
        <div
          className={styles.treeRow}
          data-size={size}
          data-selected={current === node.id}
          data-muted={node.muted || undefined}
          aria-disabled={node.disabled || undefined}
        >
          {expandable(node, foldersOnly) && (
            <button
              type="button"
              tabIndex={-1}
              disabled={node.disabled}
              aria-label={`${openIds.has(node.id) ? "Collapse" : "Expand"} ${node.name}`}
              aria-expanded={openIds.has(node.id)}
              aria-controls={flat ? undefined : `${uid}-${node.id}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                focus(node.id);
                expand(node.id, !openIds.has(node.id));
              }}
            >
              {" "}
              {openIds.has(node.id) ? "▾" : "▸"}{" "}
            </button>
          )}
          {checkable && (
            <Checkbox
              tabIndex={-1}
              aria-hidden
              checked={checked === true}
              indeterminate={checked === "indeterminate"}
              disabled={!canCheck(node)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                focus(node.id);
              }}
              onCheckedChange={() => toggleCheck(node)}
            />
          )}
          <Icon
            icon={
              node.icon ??
              (folder(node) ? (openIds.has(node.id) ? "folder-open" : "folder") : "file")
            }
            className={
              (node.icon === undefined && folder(node)) ||
              node.icon === "folder" ||
              node.icon === "folder-open"
                ? styles.treeFolder
                : undefined
            }
          />
          {editing === node.id ? (
            <Input
              size="xs"
              aria-label={`Rename ${node.name}`}
              defaultValue={node.name}
              aria-busy={renamePending || undefined}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${uid}-${node.id}-error` : undefined}
              className={styles.treeRename}
              data-cipher-escape-owner=""
              ref={(input: HTMLInputElement | null) => {
                if (!input || input.dataset.ready) return;
                input.dataset.ready = "true";
                input.focus();
                const dot = folder(node) ? -1 : node.name.lastIndexOf(".");
                input.setSelectionRange(0, dot > 0 ? dot : node.name.length);
              }}
              onClick={(event) => event.stopPropagation()}
              onContextMenu={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitRename(node, event.currentTarget);
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  stopRename(node.id);
                }
              }}
              onChange={() => setRenameError(undefined)}
              onBlur={(event) => {
                if (!error) commitRename(node, event.currentTarget);
              }}
            />
          ) : (
            <span className={styles.treeName} title={node.name}>
              {truncate === "middle" ? <MiddleTruncate text={node.name} keepEnd={8} /> : node.name}
            </span>
          )}
          {editing === node.id && error ? (
            <span
              id={`${uid}-${node.id}-error`}
              role="alert"
              title={error}
              className={styles.treeError}
            >
              {error}
            </span>
          ) : (
            node.meta && <span className={styles.treeMeta}>{node.meta}</span>
          )}
          {renderActions && editing !== node.id && (
            <span
              className={styles.treeActions}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            >
              {renderActions(node)}
            </span>
          )}
        </div>
        {!flat && expandable(node, foldersOnly) && (
          <AnimatedCollapse open={isOpen} lazy>
            <ul role="group" id={`${uid}-${node.id}`}>
              {render(node.children ?? [], level + 1)}
            </ul>
          </AnimatedCollapse>
        )}
      </li>
    );
  };
  const render = (nodes: readonly FileTreeNode[], level: number): React.ReactNode => {
    const shown = nodes.filter((node) => !foldersOnly || folder(node));
    return shown.map((node, index) =>
      row({ node, parent: null, level, setSize: shown.length, position: index + 1 }, false)
    );
  };
  return visible.length ? (
    <ul
      ref={tree}
      role="tree"
      aria-label={label}
      aria-multiselectable={checkable || undefined}
      data-slot="file-tree"
      data-size={size}
      data-scroll-fade="both"
      data-row-window={windowed ? "" : undefined}
      className={styles.tree}
      style={{ maxHeight }}
      onFocusCapture={() => {
        focusWithin.current = true;
      }}
      onBlurCapture={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          focusWithin.current = false;
      }}
    >
      {windowed
        ? rowWindow.items.map((item) => {
            if (item.type === "gap")
              return (
                <li
                  key={`\u0000gap:${item.id}`}
                  role="none"
                  aria-hidden
                  data-row-gap=""
                  ref={item.anchor ? rowWindow.anchorRef : undefined}
                  style={{ height: item.height }}
                />
              );
            const entry = visible[item.index];
            return entry ? row(entry, true) : null;
          })
        : render(items, 1)}
    </ul>
  ) : (
    <div className={styles.empty}>
      <EmptyScope size="sm">{empty}</EmptyScope>
    </div>
  );
}
