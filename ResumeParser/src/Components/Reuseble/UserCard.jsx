import { useMemo,useState } from "react";
import maleImg from "../../assets/MaleUser.png";
import femaleImg from "../../assets/FemaleUser.png";
import userlogin from "../../assets/UserLogin.png";
import axios from "axios";
/**
 * UserCard — Shareable user profile card (Tailwind styled).
 *
 * @param {Object}        props
 * @param {Object}        props.data
 * @param {string}        [props.data.firstName]
 * @param {string}        [props.data.middleName]
 * @param {string}        [props.data.lastName]
 * @param {string}        [props.data.emailId]
 * @param {string}        [props.data.gender]     "M" | "F" | other
 * @param {string|number} [props.data.userRole]
 * @param {string}        [props.data.avatarUrl]  Optional custom avatar URL
 * @param {Function}      [props.onEdit]
 * @param {Function}      [props.onMessage]
 */
function UserCard({ data, onEdit, onMessage }) {
    const [userRole,setuserRole]=useState([])
  // ── Avatar source ────────────────────────────────────────────────────────
  const avatarSrc = useMemo(() => {
    if (data?.avatarUrl) return data.avatarUrl;
    const gender = (data?.gender ?? "").toUpperCase();
    if (gender === "M") return maleImg;
    if (gender === "F") return femaleImg;
    return userlogin;
  }, [data]);

  // ── Full name ────────────────────────────────────────────────────────────
  const fullName = useMemo(() => {
    const parts = [
      data?.firstName  ?? "",
      data?.middleName ?? "",
      data?.lastName   ?? "",
    ].filter(Boolean);
    return parts.join(" ") || "Unknown User";
  }, [data]);

  // ── Role label ───────────────────────────────────────────────────────────
  const roleLabel = useMemo(() => {
    const roleMap = { 1: "SuperUser", 2: "HR", 3: "Interviewer", 4: "User",5:"Candidate" };
    const role = data?.userRole;
    return typeof role === "string" ? role : (roleMap[role] ?? `Role ${role}`);
  }, [data]);

  // ── Gender dot colour ────────────────────────────────────────────────────
  const genderDot = {
    M: "bg-blue-400",
    F: "bg-pink-400",
  }[(data?.gender ?? "").toUpperCase()] ?? "bg-gray-400";

  // ────────────────────────────────────────────────────────────────────────
  return (
    <div className="w-64 rounded-2xl border border-slate-200 bg-white shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden">

      {/* ── Avatar banner ── */}
      <div className="flex justify-center bg-gradient-to-br from-indigo-50 to-indigo-100 pt-3 pb-3">
        <div className="relative">
          <img
            src={avatarSrc}
            alt={`${fullName} avatar`}
            className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
            onError={(e) => { e.currentTarget.src = userlogin; }}
          />
          {/* gender indicator dot */}
          <span
            className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-white ${genderDot}`}
          />
        </div>
      </div>

      {/* ── Card body ── */}
      <div className="flex flex-col items-center gap-3 px-3 py-3">

        {/* Name + role chip */}
        <div className="flex flex-col items-center gap-1">
          <h2 className="text-base font-bold text-slate-800 tracking-tight text-center">
            {fullName}
          </h2>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-0.5 rounded-full">
            {roleLabel}
          </span>
        </div>

        {/* Detail rows */}
        <dl className="w-full flex flex-col gap-2 mt-1">
          <DetailRow label="Email" value={data?.emailId} />
          <DetailRow
            label="Gender"
            value={
              (data?.gender ?? "").toUpperCase() === "M" ? "Male"
              : (data?.gender ?? "").toUpperCase() === "F" ? "Female"
              : "Other / Unspecified"
            }
          />
        </dl>

        {/* Action buttons — rendered only when callbacks are provided */}
        {(onEdit || onMessage) && (
          <div className="flex gap-2 w-full mt-1">
            {onMessage && (
              <button
                type="button"
                onClick={() => onMessage(data)}
                className="flex-1 py-2 text-sm font-semibold rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 active:scale-95 transition-all duration-150"
              >
                Message
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(data)}
                className="flex-1 py-2 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 transition-all duration-150"
              >
                Edit
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Reusable detail row ───────────────────────────────────────────────────
function DetailRow({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-2 bg-slate-50 rounded-lg px-3 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
        {label}
      </dt>
      <dd className="text-sm text-slate-700 text-right break-words m-0">
        {value || <span className="text-slate-300">—</span>}
      </dd>
    </div>
  );
}

export default UserCard;
