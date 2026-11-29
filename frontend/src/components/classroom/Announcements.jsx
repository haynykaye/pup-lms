import { useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { ActionMenu, Avatar, Icon, btnPrimary, btnSecondary } from "../ui";
import { timeAgo } from "../../lib/format";

function Composer({ courseId, user, onPosted }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      const data = await api(`/courses/${courseId}/announcements`, { method: "POST", body: { body } });
      toast(data.report, "success");
      onPosted(data.announcement);
      setBody("");
      setOpen(false);
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-pup-maroon/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"
      >
        <Avatar name={user.name} />
        <span className="text-sm text-muted">Announce something to your class</span>
      </button>
    );
  }
  return (
    <form onSubmit={post} className="rounded-2xl border border-line bg-surface p-5">
      <label htmlFor="announce" className="mb-2 block text-sm font-semibold text-ink">Announcement</label>
      <textarea
        id="announce"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        autoFocus
        placeholder="Share something with your class"
        className="w-full rounded-lg border-[1.5px] border-muted/50 bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70 outline-none transition focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]"
      />
      <div className="mt-4 flex justify-end gap-3">
        <button type="button" onClick={() => { setOpen(false); setBody(""); }} className={btnSecondary}>Cancel</button>
        <button type="submit" disabled={busy || !body.trim()} className={btnPrimary}>{busy ? "Posting..." : "Post"}</button>
      </div>
    </form>
  );
}

function CommentBox({ announcementId, user, onAdded }) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const data = await api(`/announcements/${announcementId}/comments`, { method: "POST", body: { body: text } });
      onAdded(data.comment);
      setText("");
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send} className="mt-3 flex items-center gap-3">
      <Avatar name={user.name} size="sm" />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add class comment"
        aria-label="Add class comment"
        className="min-w-0 flex-1 rounded-full border-[1.5px] border-muted/40 bg-surface-2 px-4 py-2 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]"
      />
      <button type="submit" disabled={!text.trim() || busy} aria-label="Post comment" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-accent transition hover:bg-pup-maroon/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold disabled:opacity-40 dark:hover:bg-pup-gold/10">
        <Icon name="send" className="h-5 w-5" />
      </button>
    </form>
  );
}

const areaCls =
  "w-full rounded-lg border-[1.5px] border-muted/50 bg-surface px-4 py-3 text-base text-ink placeholder:text-muted/70 outline-none transition focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]";

function CommentItem({ c, user, isFaculty, onUpdate, onDrop }) {
  const toast = useToast();
  const mine = c.author.id === user.id;
  const [mode, setMode] = useState(null); // null | "edit" | "confirm"
  const [text, setText] = useState(c.body);
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const res = await api(`/comments/${c.id}`, { method: "PATCH", body: { body: text } });
      onUpdate(res.comment);
      setMode(null);
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await api(`/comments/${c.id}`, { method: "DELETE" });
      toast(res.report, "success");
      onDrop(c.id);
    } catch (err) {
      toast(err.message);
      setBusy(false);
    }
  }

  const items = [
    ...(mine ? [{ label: "Edit", icon: "edit", onClick: () => { setText(c.body); setMode("edit"); } }] : []),
    ...(mine || isFaculty ? [{ label: mine ? "Delete" : "Remove", icon: "archive", danger: true, onClick: () => setMode("confirm") }] : []),
  ];

  return (
    <li className="flex gap-3">
      <Avatar name={c.author.name} size="sm" />
      <div className="min-w-0 flex-1 rounded-2xl bg-surface-2 px-4 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-ink">
            {c.author.name}
            {c.author.role === "FACULTY" && <span className="ml-2 rounded bg-pup-maroon/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">Faculty</span>}
            <span className="ml-2 text-xs font-normal text-muted">{timeAgo(c.createdAt)}{c.editedAt ? " · Edited" : ""}</span>
          </p>
          {items.length > 0 && mode === null && (
            <div className="-my-1.5 -mr-2 scale-90"><ActionMenu label="Comment options" items={items} /></div>
          )}
        </div>
        {mode === "edit" ? (
          <form onSubmit={save} className="mt-2 flex flex-wrap items-center gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit comment" autoFocus className="min-w-0 flex-1 rounded-lg border-[1.5px] border-muted/50 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold" />
            <button type="submit" disabled={!text.trim() || busy} className={`${btnPrimary} !px-3 !py-2`}>Save</button>
            <button type="button" onClick={() => setMode(null)} className={`${btnSecondary} !px-3 !py-2`}>Cancel</button>
          </form>
        ) : (
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{c.body}</p>
        )}
        {mode === "confirm" && (
          <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">{mine ? "Delete" : "Remove"} this comment?</span>
            <button type="button" onClick={remove} disabled={busy} className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold disabled:opacity-50">{busy ? "Removing..." : "Yes, remove"}</button>
            <button type="button" onClick={() => setMode(null)} className={`${btnSecondary} !px-3 !py-1.5 !text-xs`}>Cancel</button>
          </div>
        )}
      </div>
    </li>
  );
}

function AnnouncementCard({ a, user, isFaculty, handlers }) {
  const toast = useToast();
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(a.body);
  const [busy, setBusy] = useState(false);
  const hidden = !showAll && a.comments.length > 3 ? a.comments.length - 3 : 0;
  const comments = hidden ? a.comments.slice(-3) : a.comments;

  async function save(e) {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true);
    try {
      const res = await api(`/announcements/${a.id}`, { method: "PATCH", body: { body } });
      handlers.replace(res.announcement);
      toast(res.report, "success");
      setEditing(false);
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function setPinned(pinned) {
    try {
      const res = await api(`/announcements/${a.id}/pin`, { method: "PATCH", body: { pinned } });
      handlers.replace(res.announcement);
      toast(res.report, "success");
    } catch (err) {
      toast(err.message);
    }
  }

  async function setArchived(archived) {
    try {
      const res = await api(`/announcements/${a.id}/archive`, { method: "PATCH", body: { archived } });
      handlers.replace(res.announcement);
      toast(res.report, "success");
    } catch (err) {
      toast(err.message);
    }
  }

  return (
    <article className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <header className="flex items-center gap-3">
        <Avatar name={a.author.name} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-semibold text-ink">{a.author.name}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            {a.isPinned && <Icon name="pin" className="h-3.5 w-3.5 text-accent" />}
            {a.isPinned && <span className="font-semibold text-accent">Pinned</span>}
            {a.isPinned && "·"} {timeAgo(a.createdAt)}{a.editedAt ? " · Edited" : ""}
          </p>
        </div>
        {isFaculty && !editing && (
          <ActionMenu
            label="Announcement options"
            items={[
              { label: "Edit", icon: "edit", onClick: () => { setBody(a.body); setEditing(true); } },
              { label: a.isPinned ? "Unpin" : "Pin to top", icon: "pin", onClick: () => setPinned(!a.isPinned) },
              { label: "Archive", icon: "archive", onClick: () => setArchived(true) },
            ]}
          />
        )}
      </header>

      {editing ? (
        <form onSubmit={save} className="mt-4">
          <label htmlFor={`edit-${a.id}`} className="sr-only">Edit announcement</label>
          <textarea id={`edit-${a.id}`} value={body} onChange={(e) => setBody(e.target.value)} rows={4} autoFocus className={areaCls} />
          <div className="mt-3 flex justify-end gap-3">
            <button type="button" onClick={() => setEditing(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" disabled={!body.trim() || busy} className={btnPrimary}>{busy ? "Saving..." : "Save"}</button>
          </div>
        </form>
      ) : (
        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{a.body}</p>
      )}

      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted">
          <Icon name="users" className="h-4 w-4" />
          {a.comments.length} class comment{a.comments.length === 1 ? "" : "s"}
        </p>
        {hidden > 0 && (
          <button onClick={() => setShowAll(true)} className="mb-3 text-sm font-semibold text-accent hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
            View {hidden} earlier comment{hidden === 1 ? "" : "s"}
          </button>
        )}
        <ul className="space-y-3">
          {comments.map((c) => (
            <CommentItem key={c.id} c={c} user={user} isFaculty={isFaculty} onUpdate={(nc) => handlers.updateComment(a.id, nc)} onDrop={(id) => handlers.dropComment(a.id, id)} />
          ))}
        </ul>
        <CommentBox announcementId={a.id} user={user} onAdded={(c) => handlers.addComment(a.id, c)} />
      </div>
    </article>
  );
}

function ArchivedAnnouncements({ list, onRestore }) {
  const [open, setOpen] = useState(false);
  if (list.length === 0) return null;
  return (
    <section>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-5 py-3 text-left text-sm font-semibold text-muted transition hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
        <span className="flex items-center gap-2"><Icon name="archive" className="h-4 w-4" />Archived announcements ({list.length})</span>
        <Icon name="chevdown" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-3 space-y-3">
          {list.map((a) => (
            <li key={a.id} className="flex items-start gap-4 rounded-2xl border border-dashed border-line bg-surface p-4 opacity-80 sm:px-6">
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{a.body}</p>
              <button onClick={() => onRestore(a)} className={`${btnSecondary} shrink-0 !px-3 !py-2`}>
                <Icon name="restore" className="h-4 w-4" />
                Restore
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AnnouncementsFeed({ data, setData, user }) {
  const toast = useToast();
  const isFaculty = data.role === "FACULTY";
  const courseId = data.course.id;

  const active = data.announcements.filter((a) => !a.isArchived);
  const archived = data.announcements.filter((a) => a.isArchived);
  const pinned = active.filter((a) => a.isPinned);
  const rest = active.filter((a) => !a.isPinned);

  const mapAnnouncements = (fn) => setData((d) => ({ ...d, announcements: fn(d.announcements) }));
  const handlers = {
    replace: (updated) => mapAnnouncements((list) => list.map((x) => (x.id === updated.id ? updated : x))),
    addComment: (id, comment) => mapAnnouncements((list) => list.map((a) => (a.id === id ? { ...a, comments: [...a.comments, comment] } : a))),
    updateComment: (id, comment) =>
      mapAnnouncements((list) => list.map((a) => (a.id === id ? { ...a, comments: a.comments.map((c) => (c.id === comment.id ? comment : c)) } : a))),
    dropComment: (id, commentId) =>
      mapAnnouncements((list) => list.map((a) => (a.id === id ? { ...a, comments: a.comments.filter((c) => c.id !== commentId) } : a))),
  };
  const restore = async (a) => {
    try {
      const res = await api(`/announcements/${a.id}/archive`, { method: "PATCH", body: { archived: false } });
      handlers.replace(res.announcement);
      toast(res.report, "success");
    } catch (err) {
      toast(err.message);
    }
  };

  const heading = (text) => <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">{text}</h3>;
  const cards = (list) => list.map((a) => <AnnouncementCard key={a.id} a={a} user={user} isFaculty={isFaculty} handlers={handlers} />);

  return (
    <div className="space-y-6">
      {isFaculty && <Composer courseId={courseId} user={user} onPosted={(a) => mapAnnouncements((list) => [a, ...list])} />}
      {pinned.length > 0 && (
        <section>
          {heading("Pinned")}
          <div className="space-y-5">{cards(pinned)}</div>
        </section>
      )}
      {active.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="text-lg font-bold tracking-tight text-ink">No announcements yet</p>
          <p className="mt-2 text-sm text-muted">{isFaculty ? "Post an announcement to start the conversation." : "Your Faculty has not posted anything yet."}</p>
        </div>
      ) : (
        rest.length > 0 && (
          <section>
            {pinned.length > 0 && heading("Announcements")}
            <div className="space-y-5">{cards(rest)}</div>
          </section>
        )
      )}
      {isFaculty && <ArchivedAnnouncements list={archived} onRestore={restore} />}
    </div>
  );
}
