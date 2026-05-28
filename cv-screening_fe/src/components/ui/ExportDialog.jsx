import React, { useState } from "react";
import {
  MdClose, MdPictureAsPdf, MdTableChart, MdFileDownload,
  MdBarChart, MdCheckBox, MdCheckBoxOutlineBlank,
} from "react-icons/md";
import candidateApi from "../../api/candidateApi";
import toast from "react-hot-toast";

const FILTER_OPTIONS = [
  { value: "ALL",       label: "Tất cả ứng viên",    desc: "Xuất toàn bộ danh sách" },
  { value: "PASSED",    label: "Chỉ đã đạt (Passed)", desc: "Ứng viên đã được chấp nhận" },
  { value: "FAILED",    label: "Chỉ không đạt (Failed)", desc: "Ứng viên đã bị từ chối" },
  { value: "TO_REVIEW", label: "Chờ xem xét",          desc: "Ứng viên chưa quyết định" },
];

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ExportDialog({ isOpen, onClose, jobId, jobTitle }) {
  const [format, setFormat]           = useState("pdf");       // "pdf" | "excel"
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [includeCharts, setIncludeCharts] = useState(true);
  const [loading, setLoading]         = useState(false);

  if (!isOpen) return null;

  const handleExport = async () => {
    setLoading(true);
    try {
      const safeName = (jobTitle || "job").replace(/[^a-z0-9]/gi, "-").toLowerCase();
      const today = new Date().toISOString().split("T")[0];

      if (format === "pdf") {
        const res = await candidateApi.exportPdf(jobId, {
          status: statusFilter,
          sortBy: "totalScore",
          includeCharts,
        });
        downloadBlob(res.data, `bao-cao-${safeName}-${today}.pdf`);
        toast.success("Đã xuất báo cáo PDF thành công!");
      } else {
        const res = await candidateApi.exportExcel(jobId, {
          status: statusFilter,
          sortBy: "totalScore",
        });
        downloadBlob(res.data, `bao-cao-${safeName}-${today}.xlsx`);
        toast.success("Đã xuất báo cáo Excel thành công!");
      }
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi xuất báo cáo. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => !loading && onClose()}
      />

      {/* Dialog */}
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#137fec]/10 rounded-xl flex items-center justify-center">
              <MdFileDownload size={22} className="text-[#137fec]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Xuất Báo Cáo</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[220px]">{jobTitle}</p>
            </div>
          </div>
          <button
            onClick={() => !loading && onClose()}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <MdClose size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">

          {/* Format selection */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Định dạng xuất
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  value: "pdf", Icon: MdPictureAsPdf,
                  label: "PDF",
                  desc: "Có biểu đồ, in được",
                  color: "text-red-500", bg: "bg-red-50 dark:bg-red-900/20",
                  border: "border-red-300 dark:border-red-700",
                },
                {
                  value: "excel", Icon: MdTableChart,
                  label: "Excel",
                  desc: "Dữ liệu chi tiết, lọc được",
                  color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20",
                  border: "border-emerald-300 dark:border-emerald-700",
                },
              ].map(({ value, Icon, label, desc, color, bg, border }) => (
                <button
                  key={value}
                  onClick={() => setFormat(value)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    format === value
                      ? `${border} ${bg}`
                      : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  <Icon size={28} className={format === value ? color : "text-slate-400"} />
                  <span className={`text-sm font-bold ${format === value ? "text-slate-900 dark:text-white" : "text-slate-500"}`}>
                    {label}
                  </span>
                  <span className="text-[11px] text-slate-400 text-center leading-tight">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Include charts toggle — only for PDF */}
          {format === "pdf" && (
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <MdBarChart size={20} className="text-[#137fec]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Bao gồm biểu đồ</p>
                  <p className="text-xs text-slate-500">Thêm 3 biểu đồ phân tích vào PDF</p>
                </div>
              </div>
              <button
                onClick={() => setIncludeCharts(v => !v)}
                className="text-[#137fec] hover:opacity-80 transition-opacity flex-shrink-0"
              >
                {includeCharts
                  ? <MdCheckBox size={24} />
                  : <MdCheckBoxOutlineBlank size={24} className="text-slate-400" />}
              </button>
            </div>
          )}

          {/* Filter selection */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Lọc ứng viên
            </label>
            <div className="space-y-2">
              {FILTER_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setStatusFilter(opt.value)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border text-left transition-all ${
                    statusFilter === opt.value
                      ? "border-[#137fec] bg-[#137fec]/5 dark:bg-[#137fec]/10"
                      : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    statusFilter === opt.value
                      ? "border-[#137fec] bg-[#137fec]"
                      : "border-slate-300 dark:border-slate-600"
                  }`}>
                    {statusFilter === opt.value && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${
                      statusFilter === opt.value
                        ? "text-[#137fec]"
                        : "text-slate-700 dark:text-slate-300"
                    }`}>{opt.label}</p>
                    <p className="text-xs text-slate-400">{opt.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 pb-6">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            onClick={handleExport}
            disabled={loading}
            className="flex-1 py-2.5 bg-[#137fec] text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 hover:bg-blue-600 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Đang xuất...
              </>
            ) : (
              <>
                <MdFileDownload size={18} />
                Xuất báo cáo
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
