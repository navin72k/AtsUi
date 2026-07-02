import { useMemo, useState, useEffect } from "react";
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json"; // adjust path to your actual config
import maleImg from "../../assets/MaleUser.png";
import femaleImg from "../../assets/FemaleUser.png";
import userlogin from "../../assets/UserLogin.png";
import { useToast, ToastContainer } from '../Reuseble/Toast'
import { useAuthGuard } from "../Reuseble/UserAuthGuard";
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
 * @param {Function}      [props.onDelete]
 */
function UserCard({ data, onEdit, onDelete }) {
  const [roles, setRoles] = useState([]);

  // ── Fetch roles dynamically (no hardcoding) ─────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("token"); // adjust to however you store the token
    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.listItemByType, {
        headers: { Authorization: `Bearer ${token}` },
        params: { listtype: "RoleDropdown" },
      })
      .then((res) => {
        setRoles(Array.isArray(res.data) ? res.data : [res.data]);
      })
      .catch((err) => {
        toast.error(err.response?.data || "Failed to load roles.");
      });
  }, []);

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
      data?.firstName ?? "",
      data?.middleName ?? "",
      data?.lastName ?? "",
    ].filter(Boolean);
    return parts.join(" ") || "Unknown User";
  }, [data]);

  // ── Role label (resolved from fetched roles, not hardcoded) ─────────────
  const roleLabel = useMemo(() => {
    const role = data?.userRole;
    if (typeof role === "string") return role;

    const match = roles.find(
      (r) => String(r.id ?? r.value ?? r.itemId) === String(role)
    );
    return match?.name ?? match?.text ?? match?.itemName ?? `Role ${role}`;
  }, [data, roles]);

  // ── Gender dot colour ────────────────────────────────────────────────────
  const genderDot = {
    M: "bg-blue-400",
    F: "bg-pink-400",
  }[(data?.gender ?? "").toUpperCase()] ?? "bg-gray-400";

  // ────────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full max-w-xs sm:max-w-sm mx-auto rounded-2xl border border-slate-200 bg-white shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden">

      {/* ── Avatar banner ── */}
      <div className="flex justify-center bg-gradient-to-br from-indigo-50 to-indigo-100 pt-3 pb-3">
        <div className="relative">
          <img
            src={avatarSrc}
            alt={`${fullName} avatar`}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-white shadow-md"
            onError={(e) => { e.currentTarget.src = userlogin; }}
          />
          <span
            className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-white ${genderDot}`}
          />
        </div>
      </div>

      {/* ── Card body ── */}
      <div className="flex flex-col items-center gap-3 px-3 py-3">

        <div className="flex flex-col items-center gap-1">
          <h2 className="text-sm sm:text-base font-bold text-slate-800 tracking-tight text-center">
            {fullName}
          </h2>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-0.5 rounded-full">
            {roleLabel}
          </span>
        </div>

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

        {(onEdit || onDelete) && (
          <div className="flex flex-col sm:flex-row gap-2 w-full mt-1">
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(data)}
                className="flex-1 py-2 text-sm font-semibold rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 active:scale-95 transition-all duration-150"
              >
                Delete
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

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline items-start justify-between gap-1 sm:gap-2 bg-slate-50 rounded-lg px-3 py-2">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
        {label}
      </dt>
      <dd className="text-sm text-slate-700 sm:text-right break-words m-0">
        {value || <span className="text-slate-300">—</span>}
      </dd>
    </div>
  );
}

export default UserCard;