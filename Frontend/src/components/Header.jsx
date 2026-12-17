import { Link, useNavigate } from "react-router-dom";
import { useContext, useState } from "react";
import toast from "react-hot-toast";
import AuthContext from "../contexts/AuthContext.jsx";
import { fetchApi } from "../utils/fetchApi.js";

export default function Header() {
  const { logined, setLogined, setUser, user } = useContext(AuthContext);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const userName = user?.userName?.trim() || user?.name?.trim();

  async function handleLogout() {
    try {
      const response = await fetchApi("/api/auth/logout", { method: "POST" });

      if (!response.ok) {
        const data = await response.json();
        toast.error(data.message || "Could not log out.");
        return;
      }

      setLogined(false);
      setUser(null);
      setProfileMenuOpen(false);
      navigate("/", { replace: true });
      toast.success("Logged out.");
    } catch {
      toast.error("Could not log out. Please try again.");
    }
  }

  return (
    <header className="relative z-10 w-full shrink-0 bg-cream">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-8 max-sm:px-5">
        <Link
          aria-label="WeMeet home"
          className="font-bold tracking-[-0.06em] text-ink text-[22px]"
          to="/"
        >
          WeMeet
        </Link>
        <nav
          aria-label="Account navigation"
          className="flex items-center gap-2"
        >
          {logined ? (
            <div className="relative">
              <button
                aria-expanded={profileMenuOpen}
                aria-label={`${userName || "Account"} menu`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-ink transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                onClick={() => setProfileMenuOpen((open) => !open)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="material-icons text-brand"
                  style={{ fontSize: "32px" }}
                >
                  account_circle
                </span>
                <span
                  className="max-w-32 truncate"
                  title={userName || "Account"}
                >
                  {userName || "Account"}
                </span>
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 top-full z-20 mt-2 min-w-36 rounded-xl border border-slate-100 bg-white p-1.5 shadow-lg">
                  <button
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-ink transition hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    onClick={handleLogout}
                    type="button"
                  >
                    <span
                      aria-hidden="true"
                      className="material-icons"
                      style={{ fontSize: "18px" }}
                    >
                      logout
                    </span>
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                to="/signin"
              >
                Sign in
              </Link>
              <Link
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-4 text-xs font-bold text-white transition hover:-translate-y-px hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                to="/signup"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
