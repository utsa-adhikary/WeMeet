import { Link } from "react-router-dom";
import copyText from "../utils/copyText";

export default function CallHeader({meetingCode, meetingLink}) {
  return (
    <header className="relative z-10 flex h-16 w-full items-center justify-between border-b border-white/10 bg-[#121918]/95 px-4 backdrop-blur sm:px-8">
      <div className="flex items-center gap-3">
        <Link
          aria-label="WeMeet home"
          className="text-[22px] font-bold tracking-[-0.06em] text-white"
          to="/"
        >
          WeMeet
        </Link>
        <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 sm:inline-flex">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          1-on-1 call
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-1.5">
          <span
            aria-hidden="true"
            className="material-icons text-white/55"
            style={{ fontSize: "15px" }}
          >
            lock
          </span>
          <span className="font-mono text-xs font-semibold tracking-wider text-white">
            {meetingCode}
          </span>
          <button
            aria-label="Copy meeting code"
            className="grid size-7 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
            onClick={() => copyText(meetingCode || "", "Meeting code copied")}
            type="button"
          >
            <span
              aria-hidden="true"
              className="material-icons"
              style={{ fontSize: "15px" }}
            >
              content_copy
            </span>
          </button>
        </div>

        <button
          aria-label="Copy meeting link"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/4 px-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
          onClick={() => copyText(meetingLink, "Meeting link copied")}
          title="Copy meeting link"
          type="button"
        >
          <span
            aria-hidden="true"
            className="material-icons"
            style={{ fontSize: "15px" }}
          >
            link
          </span>
          <span className="hidden text-xs font-medium sm:inline">
            Copy link
          </span>
        </button>
      </div>
    </header>
  );
}
