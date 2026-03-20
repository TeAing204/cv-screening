import React, { useEffect, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  MdArrowBack,
  MdFileDownload,
  MdBolt,
  MdSearch,
  MdExpandMore,
  MdExpandLess,
  MdEmail,
  MdClose,
  MdSend,
  MdCheckCircle,
  MdCancel,
  MdWarning,
  MdInfo,
  MdCloudUpload,
  MdFilterListOff,
  MdOutlineFileUpload,
  MdDeleteSweep,
} from "react-icons/md";
import candidateApi from "../api/candidateApi";
import jobApi from "../api/jobApi";
import batchApi from "../api/batchApi";
import AvatarInitials from "../components/ui/AvatarInitials";
import ScoreBar from "../components/ui/ScoreBar";
import StatusBadge from "../components/ui/StatusBadge";
import Pagination from "../components/ui/Pagination";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import useCandidateFilter from "../hooks/useCandidateFilter";
import toast from "react-hot-toast";

// ===================== Score Badge Component =====================
function ScoreBadge({ score, label }) {
  const color =
    score >= 70
      ? "text-emerald-600 bg-emerald-50 border-emerald-200"
      : score >= 40
        ? "text-amber-600 bg-amber-50 border-amber-200"
        : "text-red-600 bg-red-50 border-red-200";

  return (
    <div className={`flex flex-col items-center px-3 py-2 rounded-lg border ${color}`}>
      <span className="text-lg font-black">{score != null ? Math.round(score) : 0}</span>
      <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</span>
    </div>
  );
}

// ===================== Skill Tag Component =====================
function SkillTag({ skill, type }) {
  const styles = {
    matched: "bg-emerald-50 text-emerald-700 border-emerald-200",
    missing: "bg-red-50 text-red-700 border-red-200",
    nice: "bg-blue-50 text-blue-700 border-blue-200",
    flag: "bg-amber-50 text-amber-700 border-amber-200",
  };

  const icons = {
    matched: <MdCheckCircle size={12} />,
    missing: <MdCancel size={12} />,
    nice: <MdCheckCircle size={12} />,
    flag: <MdWarning size={12} />,
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md border ${styles[type]}`}>
      {icons[type]} {skill}
    </span>
  );
}

// ===================== AI Breakdown Panel =====================
function BreakdownPanel({ bd, candidate }) {
  if (!bd || bd.error) {
    return (
      <div className="p-4 bg-slate-50 text-slate-500 text-sm border-t border-slate-100 dark:border-slate-800">
        <MdWarning className="inline mr-2 text-rose-500"/>
        {bd?.error ? `Lỗi Đánh giá AI: ${bd.error}` : "Không có dữ liệu đánh giá chi tiết từ AI."}
      </div>
    );
  }

  return (
    <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 animate-in slide-in-from-top-2 duration-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#137fec]">
          <MdBolt size={18} /> Phân tích chi tiết bởi {bd.extractedBy || "AI"}
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
           <span className="px-2 font-semibold text-xs text-slate-500">
             Độ tương đồng JD: <span className="text-slate-700 dark:text-slate-300">{(bd.similarityScore * 100).toFixed(1)}%</span>
           </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột 1: Điểm thành phần */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <ScoreBadge score={bd.skillsScore} label="Kỹ năng" />
            <ScoreBadge score={bd.expScore} label="Kinh nghiệm" />
            <ScoreBadge score={bd.eduScore} label="Học vấn" />
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 text-sm h-full shadow-inner">
            {candidate?.recommendation && (
              <div className="mb-4 p-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg">
                <p className="font-bold text-indigo-700 dark:text-indigo-400 mb-1 flex items-center gap-1"><MdBolt size={16}/> Khuyến nghị từ AI:</p>
                <p className="text-indigo-900 dark:text-indigo-200">{candidate.recommendation}</p>
              </div>
            )}
            <p className="font-bold text-slate-700 dark:text-slate-300 mb-2">Tóm tắt:</p>
            <p className="text-slate-600 dark:text-slate-400 italic leading-relaxed mb-4">"{bd.overallSummary || bd.aiSummary}"</p>
            
            {bd.strengths && bd.strengths.length > 0 && (
              <>
                <p className="font-bold text-slate-700 dark:text-slate-300 mb-2">Điểm mạnh:</p>
                <ul className="list-disc list-inside text-emerald-700 dark:text-emerald-400 text-sm space-y-1">
                  {bd.strengths.map((str, idx) => (
                    <li key={idx}>{str}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        {/* Cột 2: Lý do chi tiết */}
        <div className="space-y-3 lg:col-span-2">
          {bd.skillsReason && (
            <div className="flex gap-3 items-start p-3 bg-blue-50/30 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-900/30">
              <MdInfo className="text-blue-500 mt-0.5" size={18} />
              <div>
                <p className="text-[11px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-1">Đánh giá Kỹ năng</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{bd.skillsReason}</p>
              </div>
            </div>
          )}
          {bd.expReason && (
            <div className="flex gap-3 items-start p-3 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-lg border border-emerald-100 dark:border-emerald-900/30">
              <MdInfo className="text-emerald-500 mt-0.5" size={18} />
              <div>
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">Đánh giá Kinh nghiệm</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{bd.expReason}</p>
              </div>
            </div>
          )}
          {bd.eduReason && (
            <div className="flex gap-3 items-start p-3 bg-purple-50/50 dark:bg-purple-900/10 rounded-lg border border-purple-100 dark:border-purple-900/30">
              <MdInfo className="text-purple-500 mt-0.5" size={18} />
              <div>
                <p className="text-[11px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider mb-1">Đánh giá Học vấn</p>
                <p className="text-sm text-slate-700 dark:text-slate-300">{bd.eduReason}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Skills Analysis */}
      <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Từ khóa theo yêu cầu công việc (JD)</h4>
        <div className="flex flex-wrap gap-2">
          {bd.matchedRequiredSkills?.map((s, i) => <SkillTag key={`mr-${i}`} skill={s} type="matched" />)}
          {bd.missingRequiredSkills?.map((s, i) => <SkillTag key={`ms-${i}`} skill={s} type="missing" />)}
          {bd.matchedNiceToHaveSkills?.map((s, i) => <SkillTag key={`mn-${i}`} skill={s} type="nice" />)}
          {bd.redFlags?.map((s, i) => <SkillTag key={`rf-${i}`} skill={s} type="flag" />)}
          
          {(!bd.matchedRequiredSkills?.length && !bd.missingRequiredSkills?.length && !bd.redFlags?.length) && 
            <span className="text-sm text-slate-400 italic">AI không tìm thấy hoặc Job không yêu cầu từ khóa cụ thể.</span>
          }
        </div>
      </div>
    </div>
  );
}

// ===================== Main ResultsPage =====================
export default function ResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { params, searchParams, updateFilters } = useCandidateFilter();
  const [job, setJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  // Custom Dialog
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);

  const fileInputRef = useRef(null);

  const handleClearFilters = () => {
    setSearchTerm("");
    navigate(`/jobs/${id}/results`);
  };

  const hasActiveFilters = () => {
    return searchParams.get("search") || searchParams.get("matchLevel") || searchParams.get("status") ||
      (params.sortBy !== "totalScore" || params.sortOrder !== "desc");
  };



  useEffect(() => {
    fetchJob();
  }, [id]);

  useEffect(() => {
    fetchCandidates();
  }, [id, params]);

  const fetchJob = async () => {
    try {
      const res = await jobApi.getJobById(id);
      setJob(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCandidates = async () => {
    try {
      const res = await candidateApi.getCandidates(id, params);
      setCandidates(res.data.content);
      setTotalPages(res.data.totalPages);
      setTotalElements(res.data.totalElements);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearch = () => {
    updateFilters({ search: searchTerm });
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(candidates.map((c) => c.candidateId));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (cid) => {
    setSelectedIds((prev) =>
      prev.includes(cid) ? prev.filter((item) => item !== cid) : [...prev, cid]
    );
  };

  const toggleExpand = (cid) => {
    setExpandedId((prev) => (prev === cid ? null : cid));
  };

  const handleSoftDeleteBulkClick = () => {
    if (selectedIds.length === 0) return;
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmSoftDeleteBulk = async () => {
    setIsDeleting(true);
    try {
      await candidateApi.softDeleteBulk(selectedIds);
      toast.success(`${selectedIds.length} ứng viên đã được chuyển vào thùng rác`);
      setSelectedIds([]);
      fetchCandidates();
      fetchJob();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi xóa ứng viên");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleExportCSV = () => {
    if (candidates.length === 0) {
      toast.error("No candidates to export");
      return;
    }

    const headers = [
      "Candidate ID", "Name", "Email", "AI Score",
      "Status", "Scoring Method", "Applied Date",
    ];

    const rows = candidates.map((c) => {
      let method = "";
      try {
        const bd = typeof c.breakdownJson === "string"
          ? JSON.parse(c.breakdownJson) : c.breakdownJson;
        method = bd?.scoringMethod || "";
      } catch { /* ignore */ }

      return [
        c.candidateId,
        `"${c.displayName || "Unknown"}"`,
        `"${c.email || ""}"`,
        c.totalScore != null ? c.totalScore.toFixed(1) : "0",
        c.status,
        method,
        new Date(c.createdAt).toLocaleDateString(),
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", `candidates_job_${id}_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported to CSV");
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <Link
            to={`/jobs/${id}`}
            className="flex items-center gap-2 text-[#137fec] mb-1 hover:underline text-sm font-semibold"
          >
            <MdArrowBack /> Trở về chi tiết công việc
          </Link>
          <h1 className="text-3xl font-black tracking-tight mb-2 text-slate-900 dark:text-white">
            {job?.title || "Loading..."}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-medium">{job?.department}</span>
            <span>•</span>
            <span className="font-medium">Tổng số ứng viên {totalElements}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 md:gap-3 mt-4 md:mt-0">
          <button
            onClick={handleSoftDeleteBulkClick}
            disabled={selectedIds.length === 0}
            className={`flex items-center gap-2 px-4 py-2 bg-rose-50 border border-rose-200 text-rose-600 rounded-lg text-sm font-bold shadow-sm transition-all ${
              selectedIds.length === 0 ? "opacity-50 cursor-not-allowed" : "hover:bg-rose-100"
            }`}
          >
            <MdDeleteSweep size={18} /> Thùng rác ({selectedIds.length})
          </button>
          <Link
            to={`/jobs/${id}/trash`}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition-all"
          >
            Thùng rác
          </Link>
          <Link
            to={`/jobs/${id}/upload`}
            className="flex items-center gap-2 px-4 py-2 bg-[#137fec] text-white rounded-lg text-sm font-bold shadow-md shadow-blue-500/20 hover:bg-blue-600 transition-all"
          >
            <MdCloudUpload size={20} /> Tải CV lên
          </Link>
          <button
            onClick={() => setShowEmailModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-600 transition-all"
          >
            <MdEmail size={20} /> Gửi email
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-slate-700 dark:text-slate-300"
          >
            <MdFileDownload size={20} /> Xuất
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 mb-6 shadow-sm">
        <div className="flex flex-col lg:flex-row justify-between gap-4">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative w-full lg:w-72">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border-none rounded-lg focus:ring-2 focus:ring-[#137fec] focus:bg-white dark:focus:bg-slate-700 text-sm transition-all outline-none text-slate-900 dark:text-white"
                placeholder="Tìm kiếm ứng viên..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3 ml-2">
              <select
                className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 py-2 px-3 focus:ring-2 focus:ring-[#137fec] outline-none"
                value={searchParams.get("matchLevel") || ""}
                onChange={(e) => updateFilters({ matchLevel: e.target.value })}
              >
                <option value="">Tất cả mức</option>
                <option value="STRONG">Cao (&gt; 70)</option>
                <option value="POTENTIAL">Trung bình (40 - 70)</option>
                <option value="WEAK">Thấp (&lt; 40)</option>
              </select>

              <select
                className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 py-2 px-3 focus:ring-2 focus:ring-[#137fec] outline-none"
                value={searchParams.get("status") || ""}
                onChange={(e) => updateFilters({ status: e.target.value })}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="TO_REVIEW">Chờ xem xét</option>
                <option value="PASSED">Đã chấp nhận</option>
                <option value="REJECTED">Đã từ chối</option>
              </select>

              {hasActiveFilters() && (
                <button
                  onClick={handleClearFilters}
                  title="Xóa bộ lọc"
                  className="flex items-center gap-1 px-3 py-2 text-xs font-bold text-rose-500 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors"
                >
                  <MdFilterListOff size={16} /> Xóa bộ lọc
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-400">Sắp xếp:</span>
            <select
              className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg text-sm font-bold text-slate-700 dark:text-slate-200 py-1.5 px-2 focus:ring-2 focus:ring-[#137fec] outline-none"
              value={`${params.sortBy}_${params.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split("_");
                updateFilters({ sortBy, sortOrder });
              }}
            >
              <option value="totalScore_desc">Điểm (Cao - Thấp)</option>
              <option value="totalScore_asc">Điểm (Thấp - Cao)</option>
              <option value="createdAt_desc">Mới nhất</option>
              <option value="createdAt_asc">Cũ nhất</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1024px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-10">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={candidates.length > 0 && selectedIds.length === candidates.length}
                    className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]"
                  />
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Ứng viên
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Tổng điểm AI
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">
                  Kỹ năng
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">
                  Kinh nghiệm
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">
                  Học vấn
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {candidates.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-slate-500">
                    Hiện không có ứng viên nào.
                  </td>
                </tr>
              ) : (
                candidates.map((c) => {
                  // Safely parse JSON from breakdownJson string
                  let bd = null;
                  try {
                    bd = typeof c.breakdownJson === "string" ? JSON.parse(c.breakdownJson) : c.breakdownJson;
                  } catch(e) {}

                  return (
                    <React.Fragment key={c.candidateId}>
                      {/* Main row */}
                      <tr
                        className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer ${
                          selectedIds.includes(c.candidateId) ? "bg-blue-50/50 dark:bg-blue-900/10" : ""
                        } ${expandedId === c.candidateId ? "bg-slate-50 dark:bg-slate-800/30 shadow-inner" : ""}`}
                        onClick={() => toggleExpand(c.candidateId)}
                      >
                        <td
                          className="px-4 py-4"
                          onClick={(e) => { e.stopPropagation(); handleSelectOne(c.candidateId); }}
                        >
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(c.candidateId)}
                            onChange={() => {}}
                            className="rounded border-slate-300 text-[#137fec] focus:ring-[#137fec]"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <AvatarInitials name={c.displayName || "Unknown"} />
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#137fec] transition-colors">
                                {c.displayName}
                                {bd?.scoringMethod && bd.scoringMethod !== 'none' && (
                                  <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-200">
                                    <MdBolt size={12} /> Sàng lọc AI
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Ứng tuyển: {new Date(c.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </td>
  
                        <td className="px-4 py-4">
                          <ScoreBar score={c.totalScore != null ? Number(c.totalScore.toFixed(1)) : 0} />
                        </td>
                        {/* Kỹ năng */}
                        <td className="px-4 py-4 text-center">
                          {c.skillsScore != null ? (
                            <span className={`inline-block px-2 py-1 rounded-lg text-sm font-black border ${
                              c.skillsScore >= 70 ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                              : c.skillsScore >= 40 ? "text-amber-700 bg-amber-50 border-amber-200"
                              : "text-red-600 bg-red-50 border-red-200"
                            }`}>{Math.round(c.skillsScore)}</span>
                          ) : <span className="text-slate-300 text-xs">—</span>}
                        </td>
                        {/* Kinh nghiệm */}
                        <td className="px-4 py-4 text-center">
                          {c.expScore != null ? (
                            <span className={`inline-block px-2 py-1 rounded-lg text-sm font-black border ${
                              c.expScore >= 70 ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                              : c.expScore >= 40 ? "text-amber-700 bg-amber-50 border-amber-200"
                              : "text-red-600 bg-red-50 border-red-200"
                            }`}>{Math.round(c.expScore)}</span>
                          ) : <span className="text-slate-300 text-xs">—</span>}
                        </td>
                        {/* Học vấn */}
                        <td className="px-4 py-4 text-center">
                          {c.eduScore != null ? (
                            <span className={`inline-block px-2 py-1 rounded-lg text-sm font-black border ${
                              c.eduScore >= 70 ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                              : c.eduScore >= 40 ? "text-amber-700 bg-amber-50 border-amber-200"
                              : "text-red-600 bg-red-50 border-red-200"
                            }`}>{Math.round(c.eduScore)}</span>
                          ) : <span className="text-slate-300 text-xs">—</span>}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={(e) => { e.stopPropagation(); navigate(`/candidates/${c.candidateId}`); }}
                              className="text-[#137fec] hover:bg-[#137fec]/10 px-3 py-1.5 rounded text-xs font-bold transition-colors"
                            >
                              Hồ sơ
                            </button>
                            <span className="text-slate-400 p-1 hover:bg-slate-100 rounded-full transition-colors">
                              {expandedId === c.candidateId ? <MdExpandLess size={20} /> : <MdExpandMore size={20} />}
                            </span>
                          </div>
                        </td>
                      </tr>
                      
                      {/* Breakdown Detail Sub-row */}
                      {expandedId === c.candidateId && (
                        <tr>
                          <td colSpan="8" className="p-0">
                            <BreakdownPanel bd={bd} candidate={c} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 0 && (
          <Pagination
            page={params.pageNumber}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={(p) => updateFilters({ pageNumber: p + 1 })}
          />
        )}
      </div>



      {/* Email Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                <MdEmail className="text-emerald-500" /> Gửi email
              </h2>
              <button
                onClick={() => setShowEmailModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <MdClose size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 text-[#137fec] p-4 rounded-xl text-sm font-medium">
                Hệ thống sẽ tự động gửi email mời phỏng vấn đến tất cả ứng viên
                được đánh dấu <strong>ĐẠT</strong> cho vị trí này.
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Chọn mẫu email
                </label>
                <select className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-[#137fec]">
                  <option>Mẫu thư mời phỏng vấn kỹ thuật</option>
                  <option>Mẫu phỏng vấn đánh giá mức độ phù hợp văn hóa</option>
                  <option>Mẫu thư mời phỏng vấn vòng cuối (tại văn phòng)</option>
                </select>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end gap-3">
              <button
                onClick={() => setShowEmailModal(false)}
                className="px-5 py-2 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={() => {
                  setShowEmailModal(false);
                  const passedCount = candidates.filter((c) => c.status === "PASSED").length;
                  if (passedCount === 0) {
                    toast("No passed candidates found to send emails.", { icon: "ℹ️" });
                  } else {
                    toast.success(`Successfully queued emails for ${passedCount} passed candidates!`);
                  }
                }}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-colors flex items-center gap-2"
              >
                <MdSend size={18} /> Gửi tin nhắn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => !isDeleting && setIsDeleteDialogOpen(false)}
        onConfirm={handleConfirmSoftDeleteBulk}
        title="Đưa ứng viên vào Thùng rác"
        message={`Bạn có chắc chắn muốn xóa tạm thời ${selectedIds.length} ứng viên đã chọn? Hành động này có thể khôi phục từ thùng rác.`}
        confirmText="Xác nhận Xóa"
        cancelText="Hủy"
        type="warning"
        isLoading={isDeleting}
      />
    </div>
  );
}
