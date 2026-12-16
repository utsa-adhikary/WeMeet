import { Link } from "react-router-dom";
import copyText from "../utils/copyText";
export default function JoinPanel({ name, meetingCode, meetingLink, joinMeeting, initials }) {
  return (
    <aside
      aria-label="Meeting join details"
      className={
        "w-full rounded-[28px] border border-[#e3e8de] bg-white/95 p-5 shadow-[0_18px_55px_rgba(23,59,50,0.08)] backdrop-blur-xs sm:p-7"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
          1-on-1 call
        </span>
        <span className="rounded-full bg-[#eef5ec] px-2.5 py-0.5 text-[10px] font-semibold text-brand">
          Lobby
        </span>
      </div>

      <h2 className="mb-1.5 mt-2 text-2xl font-bold tracking-[-0.04em] text-ink">
        Join the call
      </h2>
      <p className="mb-6 text-sm leading-6 text-muted">
        Check your framing and audio before stepping into the room.
      </p>

      <div
        aria-label={`Joining as ${name}`}
        className="mb-5 flex items-center gap-3.5 rounded-2xl border border-[#e6ebe1] bg-[#f9fbf7] px-4 py-3"
      >
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e3f0e4] text-xs font-bold text-brand ring-1 ring-brand/15"
        >
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Joining as
          </span>
          <span className="block truncate text-sm font-bold text-ink">
            {name}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-xl bg-brand px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(21,123,104,0.22)] transition duration-150 hover:-translate-y-0.5 hover:bg-brand-dark"
          onClick={joinMeeting}
          type="button"
        >
          Join now
          <span
            aria-hidden="true"
            className="material-icons"
            style={{ fontSize: "17px" }}
          >
            arrow_forward
          </span>
        </button>
        <Link
          aria-label="Leave preview"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-[#d7463f] text-white shadow-md ring-1 ring-[#e25a53]/30 transition duration-150 hover:-translate-y-0.5 hover:bg-[#bd3530] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d7463f]"
          title="Leave preview"
          to="/"
        >
          <span
            aria-hidden="true"
            className="material-icons"
            style={{ fontSize: "20px" }}
          >
            logout
          </span>
        </Link>
      </div>

      <div className="my-6 h-px bg-[#edf0e8]" />

      <div className="mb-3 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          Invite one person
        </span>
        <span className="grid size-7 place-items-center rounded-full bg-[#edf4ea] text-brand">
          <span
            aria-hidden="true"
            className="material-icons"
            style={{ fontSize: "14px" }}
          >
            ios_share
          </span>
        </span>
      </div>

      <div className="mb-2.5 flex items-center gap-2">
        <div className="min-w-0 flex-1 rounded-xl border border-[#e5e9df] bg-[#f9fbf7] px-3.5 py-2.5">
          <span className="block text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Meeting code
          </span>
          <span className="mt-0.5 block truncate font-mono text-sm font-bold tracking-[0.08em] text-ink">
            {meetingCode}
          </span>
        </div>
        <button
          aria-label="Copy meeting code"
          className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#e5e9df] bg-white text-brand transition hover:-translate-y-0.5 hover:border-brand/35 hover:bg-[#edf4ea]"
          onClick={() => copyText(displayRoomId || "", "Meeting code copied")}
          type="button"
        >
          <span
            aria-hidden="true"
            className="material-icons"
            style={{ fontSize: "18px" }}
          >
            content_copy
          </span>
        </button>
      </div>

      <button
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#e5e9df] bg-white text-xs font-bold text-ink transition hover:border-brand/35 hover:bg-[#f7faf5]"
        onClick={() => copyText(meetingLink, "Meeting link copied")}
        type="button"
      >
        <span
          aria-hidden="true"
          className="material-icons"
          style={{ fontSize: "16px" }}
        >
          link
        </span>
        Copy meeting link
      </button>
    </aside>
  );
}
