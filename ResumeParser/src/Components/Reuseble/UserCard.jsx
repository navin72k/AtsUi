import { useMemo, useState, useEffect } from "react";
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";
import maleImg from "../../assets/MaleUser.png";
import femaleImg from "../../assets/FemaleUser.png";
import userlogin from "../../assets/UserLogin.png";

/**
 * UserCard — Shareable user profile card (Tailwind styled).
 *
 * @param {Object}        props
 * @param {Object}        props.data
 * @param {Array}         [props.availableRoles]  Optional array of pre-fetched system roles to prevent duplicate API hits
 * @param {Function}      [props.onEdit]
 * @param {Function}      [props.onDelete]
 */
function UserCard({ data, availableRoles, onEdit, onDelete }) {
  const [roles, setRoles] = useState(availableRoles || []);

  // ── Fetch roles dynamically only if not supplied by parent list wrapper ──
  useEffect(() => {
    if (availableRoles && availableRoles.length > 0) return;
    
    const token = localStorage.getItem("token");
    if (!token) return;

    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.listItemByType, {
        headers: { Authorization: `Bearer ${token}` },
        params: { listtype: "RoleDropdown" },
      })
      .then((res) => {
        setRoles(Array.isArray(res.data) ? res.data : [res.data]);
      })
      .catch((err) => {
        console.error("Failed to load component roles context:", err.response?.data);
      });
  }, [availableRoles]);

  // ── Avatar Source Allocation ─────────────────────────────────────────────
  const avatarSrc = useMemo(() => {
    if (data?.avatarUrl) return data.avatarUrl;
    const gender = (data?.gender ?? "").toUpperCase();
    if (gender === "M") return maleImg;
    if (gender === "F") return femaleImg;
    return userlogin;
  }, [data]);

  // ── Parsed Full Name ─────────────────────────────────────────────────────
  const fullName = useMemo(() => {
    const parts = [
      data?.firstName ?? "",
      data?.middleName ?? "",
      data?.lastName ?? "",
    ].filter(Boolean);
    return parts.join(" ") || "Unknown User";
  }, [data]);

  // ── System Role Resolution ───────────────────────────────────────────────
  const roleLabel = useMemo(() => {
    const role = data?.userRole;
    if (typeof role === "string" && isNaN(Number(role))) return role;

    const match = roles.find(
      (r) => String(r.id ?? r.value ?? r.itemId) === String(role)
    );
    return match?.name ?? match?.text ?? match?.itemName ?? `Role ID: ${role || '—'}`;
  }, [data, roles]);

  // ── Gender Identifier Badge Matrix ───────────────────────────────────────
  const genderTheme = useMemo(() => {
    const gender = (data?.gender ?? "").toUpperCase();
    if (gender === "M") return { dot: "bg-blue-500", text: "text-blue-700 bg-blue-50 border-blue-100" };
    if (gender === "F") return { dot: "bg-pink-500", text: "text-pink-700 bg-pink-50 border-pink-100" };
    return { dot: "bg-slate-400", text: "text-slate-600 bg-slate-50 border-slate-200" };
  }, [data?.gender]);

  return (
    <div className="w-full max-w-[21rem] sm:max-w-sm mx-auto rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col justify-between">
      
      <div>
        {/* ── Graphic Header Banner Area ── */}
        <div className="relative bg-gradient-to-r from-slate-900 to-indigo-950 pt-7 pb-6 flex justify-center">
          <div className="absolute top-0 right-0 w-24 h-full bg-gradient-to-l from-white/5 to-transparent pointer-events-none" />
          <div className="relative">
            <img
              src={avatarSrc}
              alt={`${fullName} avatar`}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-white shadow-sm bg-white"
              onError={(e) => { e.currentTarget.src = userlogin; }}
            />
            <span className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-white animate-pulse ${genderTheme.dot}`} />
          </div>
        </div>

        {/* ── Main Details Workspace ── */}
        <div className="px-5 pt-4 pb-3 flex flex-col items-center">
          <div className="text-center w-full mb-4">
            <h2 className="text-base font-bold text-slate-900 tracking-tight line-clamp-1">
              {fullName}
            </h2>
            <div className="mt-1.5 flex justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-100/60 px-3 py-0.5 rounded-full block max-w-full truncate">
                {roleLabel}
              </span>
            </div>
          </div>

          <div className="w-full space-y-2">
            <DetailRow label="Email Address" value={data?.emailId} isEmail />
            <DetailRow 
              label="Gender Status" 
              value={
                (data?.gender ?? "").toUpperCase() === "M" ? "Male"
                : (data?.gender ?? "").toUpperCase() === "F" ? "Female"
                : "Not Specified"
              }
              badgeClass={genderTheme.text}
            />
          </div>
        </div>
      </div>

      {/* ── Form Interactive Controls Footer Bar ── */}
      {(onEdit || onDelete) && (
        <div className="px-5 pb-4 pt-1 bg-slate-50/40 border-t border-slate-100 flex gap-2.5">
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(data)}
              className="flex-1 py-2 px-3 text-xs font-bold rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 active:scale-95 transition-all duration-150 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-16v4M4 7h16" />
              </svg>
              Delete
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(data)}
              className="flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 transition-all duration-150 flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Edit Profile
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Shared Sub-component: Grid Rows ─────────────────────────────────────
function DetailRow({ label, value, isEmail, badgeClass }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl gap-0.5 sm:gap-3">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
        {label}
      </span>
      {badgeClass ? (
        <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${badgeClass}`}>
          {value}
        </span>
      ) : (
        <span className={`text-xs font-medium text-slate-700 truncate max-w-full sm:text-right block ${isEmail ? 'lowercase' : ''}`} title={value}>
          {value || <span className="text-slate-300 font-normal">—</span>}
        </span>
      )}
    </div>
  );
}

export default UserCard;