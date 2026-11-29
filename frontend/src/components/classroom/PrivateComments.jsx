import { useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { Avatar, Icon } from "../ui";
import { timeAgo } from "../../lib/format";

// One private thread between a student and their Faculty. Faculty pass studentId; students do not.
export default function PrivateComments({ assignmentId, studentId, comments: initial, collapsible = false }) {
  const toast = useToast();
  const [comments, setComments] = useState(initial);
  const [open, setOpen] = useState(!collapsible);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const data = await api(`/assignments/${assignmentId}/private-comments`, {
        method: "POST",
        body: { body: text, ...(studentId ? { studentId } : {}) },
      });
      setComments((c) => [...c, data.comment]);
      setText("");
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
      <Icon name="lock" className="h-4 w-4 text-accent" />
      Private comments
      {comments.length > 0 && <span className="font-normal text-muted">({comments.length})</span>}
    </span>
  );

  return (
    <div>
      {collapsible ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-lg py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"
        >
          {header}
          <Icon name="chevdown" className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      ) : (
        header
      )}

      {open && (
        <div className="mt-3">
          {comments.length === 0 ? (
            <p className="text-sm text-muted">No private comments yet.</p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li key={c.id} className="flex gap-3">
                  <Avatar name={c.author.name} size="sm" />
                  <div className="min-w-0 flex-1 rounded-2xl bg-surface-2 px-4 py-2.5">
                    <p className="text-sm font-semibold text-ink">
                      {c.author.name}
                      {c.author.role === "FACULTY" && <span className="ml-2 rounded bg-pup-maroon/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">Faculty</span>}
                      <span className="ml-2 text-xs font-normal text-muted">{timeAgo(c.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={send} className="mt-3 flex items-center gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={studentId ? "Reply privately" : "Add private comment"}
              aria-label="Private comment"
              className="min-w-0 flex-1 rounded-full border-[1.5px] border-muted/40 bg-surface-2 px-4 py-2 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]"
            />
            <button type="submit" disabled={!text.trim() || busy} aria-label="Send private comment" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-accent transition hover:bg-pup-maroon/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold disabled:opacity-40 dark:hover:bg-pup-gold/10">
              <Icon name="send" className="h-5 w-5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
