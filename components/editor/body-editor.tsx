"use client";
import * as React from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Heading2, Italic, List, ListOrdered } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  initial: unknown;
  placeholder: string;
  onChange: (json: unknown, text: string) => void;
  autoFocus?: boolean;
};

export function BodyEditor({ initial, placeholder, onChange, autoFocus }: Props) {
  const changeRef = React.useRef(onChange);
  React.useEffect(() => {
    changeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    autofocus: autoFocus ? "end" : false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: false, codeBlock: false, code: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: (initial as object) ?? "",
    editorProps: {
      attributes: {
        class: "entry-prose min-h-[40vh] focus:outline-none",
        "aria-label": "Entry",
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onUpdate: ({ editor }) => changeRef.current(editor.getJSON(), editor.getText({ blockSeparator: "\n" })),
  });

  // Keep the placeholder in step with the entry type.
  React.useEffect(() => {
    if (!editor) return;
    const ext = editor.extensionManager.extensions.find((e) => e.name === "placeholder");
    if (ext) {
      ext.options.placeholder = placeholder;
      editor.view.dispatch(editor.state.tr);
    }
  }, [editor, placeholder]);

  return (
    <>
      <EditorContent editor={editor} />
      {editor && <Toolbar editor={editor} />}
    </>
  );
}

/** Formatting bar. On phones it rides above the on-screen keyboard. */
function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      focused: e.isFocused,
    }),
  });
  const keyboardOffset = useKeyboardOffset();

  const items = [
    { label: "Bold", icon: Bold, on: s.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, on: s.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Heading", icon: Heading2, on: s.h2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Bulleted list", icon: List, on: s.bullet, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, on: s.ordered, run: () => editor.chain().focus().toggleOrderedList().run() },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      style={{ transform: keyboardOffset ? `translateY(-${keyboardOffset}px)` : undefined }}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-paper/95 backdrop-blur-md safe-bottom",
        "lg:sticky lg:bottom-4 lg:mx-auto lg:mt-8 lg:w-max lg:rounded-full lg:border lg:px-2 lg:shadow-[var(--shadow-2)]",
      )}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-1 px-3 py-1 lg:px-0">
        {items.map(({ label, icon: Icon, on, run }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-pressed={on}
            onMouseDown={(e) => e.preventDefault()} // keep the keyboard open
            onClick={run}
            className={cn(
              "grid size-11 place-items-center rounded-[var(--radius-control)] text-ink-2 transition-colors active:scale-95",
              on ? "bg-emerald-soft text-emerald" : "hover:bg-paper-sunk hover:text-ink",
            )}
          >
            <Icon className="size-5" aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}

/** How far the on-screen keyboard covers the layout viewport (iOS Safari doesn't resize it). */
function useKeyboardOffset() {
  const [offset, setOffset] = React.useState(0);
  React.useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setOffset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
  return offset;
}
