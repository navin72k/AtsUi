import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuSearch as Search,
  LuSlidersHorizontal as SlidersHorizontal,
  LuChevronDown as ChevronDown,
  LuChevronUp as ChevronUp,
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuUsers as Users,
  LuCircleCheck as CheckCircle2,
  LuClock as Clock,
  LuCalendarClock as CalendarClock,
  LuMail as MailIcon,
  LuSend as Send,
  LuUserCheck as UserCheck,
  LuPhone as Phone,
  LuBuilding2 as Building2,
  LuFileText as FileText,
  LuEye as Eye,
  LuDownload as Download,
  LuRotateCcw as RotateCcw,
} from "react-icons/lu";
import { useToast, ToastContainer } from "../Reuseble/Toast";
import { useAuthGuard } from "../Reuseble/UserAuthGuard";
import Debounce from "../Reuseble/Debounce";
import axios from "axios";
import ServerConfig from "../../../ServierConfig/ServierConfig.json";

// ---- Status configuration -------------------------------------------------
// Every status the business uses, grouped into a small set of visual
// families so the badge always communicates "where in the pipeline" at a
// glance, even though the underlying list of literal strings is long.
const STATUS_STYLES = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  "Waiting For Approval": "bg-amber-50 text-amber-700 border-amber-200",
  Stagged: "bg-amber-50 text-amber-700 border-amber-200",

  Shortlist: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Offer letter approved Approved": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Offer Letter Accepted": "bg-emerald-50 text-emerald-700 border-emerald-200",

  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Reject: "bg-rose-50 text-rose-700 border-rose-200",
  "Offer Letter Rejected": "bg-rose-50 text-rose-700 border-rose-200",

  Inprogress: "bg-sky-50 text-sky-700 border-sky-200",
  "Interview Process": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Hr Process": "bg-violet-50 text-violet-700 border-violet-200",

  "Offer Letter Release": "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
  "Offer Letter Sent": "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",

  Joined: "bg-teal-50 text-teal-700 border-teal-200",
};

const ALL_STATUSES = [
  "Approved",
  "Rejected",
  "Pending",
  "Stagged",
  "Inprogress",
  "Shortlist",
  "Reject",
  "Interview Process",
  "Hr Process",
  "Offer Letter Release",
  "Waiting For Approval",
  "Offer letter approved Approved",
  "Offer Letter Sent",
  "Offer Letter Accepted",
  "Offer Letter Rejected",
  "Joined",
];

function statusBadgeClass(status) {
  return STATUS_STYLES[status] || "bg-slate-100 text-slate-600 border-slate-200";
}

function splitSkills(raw) {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function fullName(row) {
  return `${row.firstName ?? ""} ${row.middleName ?? ""} ${row.lastName ?? ""}`
    .replace(/\s+/g, " ")
    .trim();
}

function formatCurrency(value) {
  if (value === undefined || value === null || value === "") return "—";
  return `₹ ${Number(value).toLocaleString("en-IN")}`;
}

// ---- Small presentational pieces ------------------------------------------

function StatCard({ icon: Icon, iconBg, iconColor, label, value }) {
  return (
    <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3.5 shadow-sm min-w-[150px]">
      <div className={`h-11 w-11 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon className={`h-5 w-5 ${iconColor}`} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 whitespace-nowrap">{label}</p>
        <p className="text-xl font-bold text-slate-900 leading-tight">{value}</p>
      </div>
    </div>
  );
}

function SkillGroup({ title, chips, tone }) {
  if (!chips.length) return null;
  const toneClasses = {
    critical: "bg-indigo-50 text-indigo-700 border-indigo-100",
    soft: "bg-emerald-50 text-emerald-700 border-emerald-100",
    optional: "bg-orange-50 text-orange-700 border-orange-100",
  }[tone];

  return (
    <div>
      <p className="text-xs font-semibold text-slate-500 mb-1.5">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <span
            key={chip}
            className={`text-xs font-medium px-2 py-1 rounded border ${toneClasses}`}
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}

function CandidateRow({ row, expanded, onToggle, selected, onSelect, onPreview, onDownload, onViewProfile }) {
  const criticalSkills = useMemo(() => splitSkills(row.crit_Skills), [row.crit_Skills]);
  const softSkills = useMemo(() => splitSkills(row.soft_Skills), [row.soft_Skills]);
  const optionalSkills = useMemo(() => splitSkills(row.opt_Skills), [row.opt_Skills]);

  const initials = (row.firstName?.[0] || "?").toUpperCase();

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Summary row */}
      <div
        className="flex items-start gap-4 px-5 py-4 cursor-pointer hover:bg-slate-50/70 transition-colors"
        onClick={() => onToggle(row.cid)}
      >
        <input
          type="checkbox"
          className="mt-1.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          checked={selected}
          onClick={(e) => e.stopPropagation()}
          onChange={() => onSelect(row.cid)}
        />

        <div className="h-11 w-11 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-semibold shrink-0">
          {initials}
        </div>

        <div className="min-w-[190px]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tracking-wide">
              {row.cid}
            </span>
            <span className="font-semibold text-slate-900 text-sm">{fullName(row) || "—"}</span>
          </div>
          <div className="mt-1.5 space-y-1">
            {row.emaiL_ID && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <MailIcon className="h-3.5 w-3.5" /> {row.emaiL_ID}
              </p>
            )}
            {row.phonE_NO && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Phone className="h-3.5 w-3.5" /> {row.phonE_NO}
              </p>
            )}
            {row.current_Org && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Building2 className="h-3.5 w-3.5" /> {row.current_Org}
              </p>
            )}
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
          <div>
            <p className="text-xs text-slate-400">Experience</p>
            <p className="font-medium text-slate-800">{row.exP_YEAR ?? 0} Years</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Current CTC</p>
            <p className="font-medium text-slate-800">{formatCurrency(row.curr_CTC)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Expected CTC</p>
            <p className="font-medium text-slate-800">{formatCurrency(row.exP_CTC)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Notice Period</p>
            <p className="font-medium text-slate-800">
              {row.noticePeriod !== undefined && row.noticePeriod !== null ? `${row.noticePeriod} Days` : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Status</p>
            <span
              className={`inline-block mt-0.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${statusBadgeClass(
                row.candidatE_STATUS
              )}`}
            >
              {row.candidatE_STATUS || "—"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle(row.cid);
          }}
          className="ml-3 h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0"
          aria-label={expanded ? "Collapse candidate" : "Expand candidate"}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-slate-100 px-5 py-5 grid grid-cols-1 lg:grid-cols-[1fr_1.2fr_0.9fr] gap-6 bg-slate-50/40">
          <div className="space-y-3 text-sm">
            <DetailRow label="Aadhar ID" value={row.aadahR_ID} />
            <DetailRow label="PAN No" value={row.panNo} />
            <DetailRow label="Job Code" value={row.joB_CODE} />
            <DetailRow
              label="Serving Notice Period"
              value={
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    row.isServingNoticePeriod
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {row.isServingNoticePeriod ? "Yes" : "No"}
                </span>
              }
            />
            <DetailRow label="Reference By" value={row.reF_id || "-"} />
            <DetailRow label="Reference Name" value={row.ref_name || "-"} />
          </div>

          <div className="space-y-4">
            <SkillGroup title="Critical Skills" chips={criticalSkills} tone="critical" />
            <SkillGroup title="Soft Skills" chips={softSkills} tone="soft" />
            <SkillGroup title="Optional Skills" chips={optionalSkills} tone="optional" />
            {!criticalSkills.length && !softSkills.length && !optionalSkills.length && (
              <p className="text-xs text-slate-400">No skills recorded for this candidate.</p>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Resume</p>
            {row.resumE_NAME ? (
              <p className="flex items-center gap-2 text-indigo-600 text-sm font-medium mb-4">
                <FileText className="h-4 w-4 shrink-0" />
                <span className="truncate">{row.resumE_NAME}</span>
              </p>
            ) : (
              <p className="text-xs text-slate-400 mb-4">No resume uploaded.</p>
            )}

            <p className="text-xs font-semibold text-slate-500 mb-2">Actions</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onPreview(row)}
                disabled={!row.resumE_PATH}
                className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Eye className="h-3.5 w-3.5" /> Preview
              </button>
              <button
                type="button"
                onClick={() => onDownload(row)}
                disabled={!row.resumE_PATH}
                className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            </div>
            <button
              type="button"
              onClick={() => onViewProfile(row)}
              className="mt-2 w-full text-xs font-semibold px-3 py-2.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              View Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-slate-500 text-xs">{label}</span>
      <span className="text-slate-800 font-medium text-xs text-right">{value ?? "-"}</span>
    </div>
  );
}

// ---- Main component ---------------------------------------------------

const PAGE_SIZE = 10;

function GetResumes() {
  const [candiatedata, setCandidateData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState("All");
  const [experienceFilter, setExperienceFilter] = useState("All");
  const [orgFilter, setOrgFilter] = useState("All");
  const [jobCodeFilter, setJobCodeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("recent");

  const navigate = useNavigate();
  const token = useAuthGuard(navigate);
  const { toasts, removeToast, toast } = useToast();
  const debouncedSearch = Debounce(searchTerm, 400);

  useEffect(() => {
    if (!token) {
      toast.error("Session Expired");
      navigate("/login");
      return;
    }

    setLoading(true);
    axios
      .get(ServerConfig.api.baseURL + ServerConfig.api.endpoints.GetAllCandidates, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [res.data];
        setCandidateData(data);
      })
      .catch((err) => {
        const errorData = err.response?.data;
        if (errorData?.errors) {
          const messages = Object.values(errorData.errors).flat().join(", ");
          toast.error(messages || "Failed to load candidates.");
        } else if (typeof errorData === "string") {
          toast.error(errorData);
        } else {
          toast.error("Failed to load candidates.");
        }
      })
      .finally(() => {
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, navigate]);

  const orgOptions = useMemo(
    () => Array.from(new Set(candiatedata.map((c) => c.current_Org).filter(Boolean))),
    [candiatedata]
  );
  const jobCodeOptions = useMemo(
    () => Array.from(new Set(candiatedata.map((c) => c.joB_CODE).filter(Boolean))),
    [candiatedata]
  );

  const stats = useMemo(() => {
    const total = candiatedata.length;
    const shortlisted = candiatedata.filter((c) =>
      ["Shortlist", "Approved"].includes(c.candidatE_STATUS)
    ).length;
    const inProgress = candiatedata.filter((c) => c.candidatE_STATUS === "Inprogress").length;
    const interview = candiatedata.filter((c) => c.candidatE_STATUS === "Interview Process").length;
    const offerReleased = candiatedata.filter((c) =>
      ["Offer Letter Release", "Offer Letter Sent", "Offer Letter Accepted", "Offer letter approved Approved"].includes(
        c.candidatE_STATUS
      )
    ).length;
    const joined = candiatedata.filter((c) => c.candidatE_STATUS === "Joined").length;
    return { total, shortlisted, inProgress, interview, offerReleased, joined };
  }, [candiatedata]);

  const filteredData = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();

    let result = candiatedata.filter((candidate) => {
      if (statusFilter !== "All" && candidate.candidatE_STATUS !== statusFilter) return false;
      if (orgFilter !== "All" && candidate.current_Org !== orgFilter) return false;
      if (jobCodeFilter !== "All" && candidate.joB_CODE !== jobCodeFilter) return false;
      if (experienceFilter !== "All") {
        const yrs = Number(candidate.exP_YEAR) || 0;
        if (experienceFilter === "0-1" && !(yrs >= 0 && yrs <= 1)) return false;
        if (experienceFilter === "1-3" && !(yrs > 1 && yrs <= 3)) return false;
        if (experienceFilter === "3-5" && !(yrs > 3 && yrs <= 5)) return false;
        if (experienceFilter === "5+" && !(yrs > 5)) return false;
      }
      return true;
    });

    if (term) {
      result = result.filter((candidate) => {
        const searchable = [
          candidate.cid,
          fullName(candidate),
          candidate.emaiL_ID,
          candidate.exP_YEAR,
          candidate.phonE_NO,
          candidate.resumE_NAME,
          candidate.candidatE_STATUS,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return searchable.includes(term);
      });
    }

    const sorted = [...result];
    if (sortBy === "expHigh") sorted.sort((a, b) => (b.exP_YEAR || 0) - (a.exP_YEAR || 0));
    if (sortBy === "expLow") sorted.sort((a, b) => (a.exP_YEAR || 0) - (b.exP_YEAR || 0));
    if (sortBy === "nameAZ") sorted.sort((a, b) => fullName(a).localeCompare(fullName(b)));

    return sorted;
  }, [debouncedSearch, candiatedata, statusFilter, orgFilter, jobCodeFilter, experienceFilter, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, orgFilter, jobCodeFilter, experienceFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
  const pageData = useMemo(
    () => filteredData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredData, page]
  );

  const toggleExpand = (cid) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(cid) ? next.delete(cid) : next.add(cid);
      return next;
    });
  };

  const toggleSelect = (cid) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(cid) ? next.delete(cid) : next.add(cid);
      return next;
    });
  };

  const clearFilters = () => {
    setStatusFilter("All");
    setExperienceFilter("All");
    setOrgFilter("All");
    setJobCodeFilter("All");
    setSortBy("recent");
    setSearchTerm("");
  };

  const handlePreview = (row) => {
    if (!row.resumE_PATH) return;
    window.open(row.resumE_PATH, "_blank", "noopener,noreferrer");
  };

  const handleDownload = (row) => {
    if (!row.resumE_PATH) return;
    const link = document.createElement("a");
    link.href = row.resumE_PATH;
    link.download = row.resumE_NAME || "resume";
    link.click();
  };

  const handleViewProfile = (row) => {
    navigate(`/resume-bank/${row.cid}`);
  };

  return (
    <>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="p-3 sm:p-6 max-w-[1400px] mx-auto bg-slate-50 min-h-screen">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Resume Bank</h1>
            <p className="text-sm text-slate-500 mt-0.5">Manage all candidate resumes in one place</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Candidate Id, Name, Email, Phone..."
                className="w-72 pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400"
              />
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <StatCard icon={Users} iconBg="bg-indigo-100" iconColor="text-indigo-600" label="Total Candidates" value={stats.total} />
          <StatCard icon={CheckCircle2} iconBg="bg-emerald-100" iconColor="text-emerald-600" label="Shortlisted" value={stats.shortlisted} />
          <StatCard icon={Clock} iconBg="bg-amber-100" iconColor="text-amber-600" label="In Progress" value={stats.inProgress} />
          <StatCard icon={CalendarClock} iconBg="bg-violet-100" iconColor="text-violet-600" label="Interview Process" value={stats.interview} />
          <StatCard icon={Send} iconBg="bg-rose-100" iconColor="text-rose-600" label="Offer Released" value={stats.offerReleased} />
          <StatCard icon={UserCheck} iconBg="bg-teal-100" iconColor="text-teal-600" label="Joined" value={stats.joined} />
        </div>

        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap items-end gap-4 shadow-sm">
          <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={["All", ...ALL_STATUSES]} />
          <FilterSelect
            label="Experience"
            value={experienceFilter}
            onChange={setExperienceFilter}
            options={["All", "0-1", "1-3", "3-5", "5+"]}
          />
          <FilterSelect label="Current Organization" value={orgFilter} onChange={setOrgFilter} options={["All", ...orgOptions]} />
          <FilterSelect label="Job Code" value={jobCodeFilter} onChange={setJobCodeFilter} options={["All", ...jobCodeOptions]} />

          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear Filters
          </button>

          <div className="ml-auto">
            <FilterSelect
              label="Sort By"
              value={sortBy}
              onChange={setSortBy}
              options={["recent", "expHigh", "expLow", "nameAZ"]}
              labels={{ recent: "Recently Added", expHigh: "Experience: High to Low", expLow: "Experience: Low to High", nameAZ: "Name: A to Z" }}
            />
          </div>
        </div>

        {/* Candidate list */}
        <div className="space-y-3">
          {loading && (
            <div className="text-center py-16 text-slate-400 text-sm">Loading candidates…</div>
          )}

          {!loading && pageData.length === 0 && (
            <div className="text-center py-16 text-slate-400 text-sm bg-white border border-slate-200 rounded-xl">
              No matching candidates found.
            </div>
          )}

          {!loading &&
            pageData.map((row) => (
              <CandidateRow
                key={row.cid}
                row={row}
                expanded={expandedIds.has(row.cid)}
                onToggle={toggleExpand}
                selected={selectedIds.has(row.cid)}
                onSelect={toggleSelect}
                onPreview={handlePreview}
                onDownload={handleDownload}
                onViewProfile={handleViewProfile}
              />
            ))}
        </div>

        {/* Pagination */}
        {!loading && filteredData.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6">
            <p className="text-xs text-slate-500">
              Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, filteredData.length)} of{" "}
              {filteredData.length} candidates
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .slice(0, 5)
                .map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`h-8 w-8 flex items-center justify-center rounded-lg text-sm font-semibold border ${
                      p === page
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              {totalPages > 5 && <span className="text-slate-400 px-1">…</span>}
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function FilterSelect({ label, value, onChange, options, labels }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-slate-500">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-sm px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 min-w-[160px]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {labels?.[opt] || opt}
          </option>
        ))}
      </select>
    </div>
  );
}

export default GetResumes;
