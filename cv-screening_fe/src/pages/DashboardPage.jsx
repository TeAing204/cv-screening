import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MdWork, MdGroup, MdPsychology, MdCheckCircle, MdTrendingUp, MdTrendingDown,
  MdCalendarToday, MdCloudUpload, MdSmartToy, MdThumbUp, MdThumbDown,
  MdArrowForward, MdSchedule, MdFilterList, MdCompareArrows, MdWarning,
  MdOpenInNew, MdSettings, MdErrorOutline
} from 'react-icons/md'
import Chart from 'react-apexcharts'
import dashboardApi from '../api/dashboardApi'

const COLORS = {
  blue: '#137fec',
  purple: '#8b5cf6',
  amber: '#f59e0b',
  emerald: '#10b981',
  red: '#ef4444',
  orange: '#f97316',
  slate: '#94a3b8',
}

const REC_COLORS = {
  STRONG_YES: '#059669',
  YES: '#10b981',
  MAYBE: '#f59e0b',
  NO: '#f97316',
  STRONG_NO: '#ef4444',
}

const REC_LABELS = {
  STRONG_YES: 'Rất phù hợp',
  YES: 'Phù hợp',
  MAYBE: 'Cần xem xét',
  NO: 'Không phù hợp',
  STRONG_NO: 'Hoàn toàn không phù hợp',
}

const SCORE_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#10b981']

function timeAgo(timestamp) {
  if (!timestamp) return ''
  const now = new Date()
  const t = new Date(timestamp)
  const diff = Math.floor((now - t) / 1000)
  if (diff < 60) return 'Vừa xong'
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`
  return `${Math.floor(diff / 86400)} ngày trước`
}

const ACTION_ICONS = {
  'Hoàn tất đánh giá AI': <MdSmartToy className="text-purple-500" size={18} />,
  'Đang xử lý CV': <MdSettings className="text-slate-500 animate-spin" size={18} />,
  'Lỗi xử lý batch': <MdErrorOutline className="text-red-500" size={18} />,
  'Tải lên CV': <MdCloudUpload className="text-[#137fec]" size={18} />,
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  // Dark mode detection
  const [isDark, setIsDark] = useState(false)
  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains('dark'))
    check()
    const obs = new MutationObserver(check)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [])

  const fetchDashboard = async () => {
    try {
      const res = await dashboardApi.getDashboard()
      setData(res.data)
    } catch (err) {
      console.error('Dashboard fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#137fec]"></div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-[#137fec] rounded-full flex items-center justify-center mb-6">
            <MdPsychology size={40} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Chưa có dữ liệu thống kê</h2>
          <p className="text-slate-500 text-sm mb-6 text-center max-w-md">
            Tạo vị trí tuyển dụng đầu tiên và tải lên CV để bắt đầu xem thống kê tại đây.
          </p>
          <Link to="/jobs/create" className="px-6 py-2.5 bg-[#137fec] text-white rounded-xl text-sm font-bold shadow-md hover:bg-blue-600 transition-all">
            Tạo Vị trí Tuyển dụng
          </Link>
        </div>
      </div>
    )
  }

  // Prepare chart data
  const barData = (data.candidatesByJob || []).map(j => ({
    name: j.jobTitle?.length > 20 ? j.jobTitle.substring(0, 20) + '…' : j.jobTitle,
    candidates: j.candidateCount,
    status: j.status,
  }))

  const funnelData = [
    { name: 'Tổng CV', value: data.funnelUploaded, color: COLORS.blue },
    { name: 'AI Đánh giá', value: data.funnelScored, color: COLORS.purple },
    { name: 'Chờ duyệt', value: data.funnelToReview, color: COLORS.amber },
    { name: 'Đạt', value: data.funnelPassed, color: COLORS.emerald },
    { name: 'Loại', value: data.funnelFailed, color: COLORS.red },
  ]

  const trendData = mergeTrends(data.candidateTrend || [], data.scoreTrend || [])

  const scoreDistData = (data.scoreDistribution || []).map((b, i) => ({
    range: b.range,
    count: b.count,
    fill: SCORE_COLORS[i] || COLORS.slate,
  }))

  const recData = Object.entries(data.recommendationBreakdown || {})
    .map(([key, value]) => ({ name: REC_LABELS[key] || key, value, color: REC_COLORS[key] || COLORS.slate }))
    .filter(d => d.value > 0)
  const totalRec = recData.reduce((s, d) => s + d.value, 0)

  const kpis = [
    { icon: MdWork, label: 'Vị trí Đang tuyển', value: data.totalOpenJobs, color: 'text-[#137fec]', bg: 'bg-blue-50 dark:bg-blue-900/20' },
    { icon: MdGroup, label: 'Tổng Ứng viên', value: data.totalCandidates, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20' },
    { icon: MdPsychology, label: 'CV Đã Đánh giá AI', value: data.totalScored, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20' },
    { icon: MdCheckCircle, label: 'Ứng viên Đã chọn', value: data.totalPassed, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  ]

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Thống kê Tổng quan</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
            Tổng quan hiệu suất tuyển dụng và đánh giá AI.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300">
          <MdCalendarToday size={16} />
          <span>{new Date().toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-10">
        {kpis.map((kpi, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-xl ${kpi.bg} ${kpi.color} group-hover:scale-110 transition-transform`}>
                <kpi.icon size={22} />
              </div>
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <h3 className="text-3xl font-black mt-1 text-slate-900 dark:text-white">
              {kpi.value.toLocaleString()}
            </h3>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">

        {/* Bar Chart: Candidates by Job */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-6">Ứng viên theo Vị trí</h4>
          {barData.length > 0 ? (
            <div className="w-full h-[280px]">
              <Chart key={`bar-${isDark}`} type="bar" height={280} options={{
                chart: { type: 'bar', background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, system-ui, sans-serif' },
                theme: { mode: isDark ? 'dark' : 'light' },
                plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: '55%',
                  background: { enabled: false } } },
                colors: ['#137fec'],
                fill: { type: 'gradient', gradient: { shade: 'light', type: 'horizontal', shadeIntensity: 0.2, opacityFrom: 1, opacityTo: 0.85 } },
                dataLabels: { enabled: true, style: { fontSize: '12px', fontWeight: 700 },
                  formatter: v => v, offsetX: 5 },
                grid: { borderColor: isDark ? '#334155' : '#e2e8f0', strokeDashArray: 3, xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
                xaxis: { categories: barData.map(d => d.name), labels: { style: { fontSize: '12px', colors: isDark ? '#94a3b8' : '#64748b' } } },
                yaxis: { labels: { style: { fontSize: '11px', colors: isDark ? '#94a3b8' : '#64748b' }, maxWidth: 140 } },
                tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: v => `${v} ứng viên` } },
              }} series={[{ name: 'Ứng viên', data: barData.map(d => d.candidates) }]} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Chưa có dữ liệu</div>
          )}
        </div>

        {/* Funnel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-6">Phễu Tuyển dụng</h4>
          <div className="space-y-4">
            {funnelData.map((stage, i) => {
              const maxVal = Math.max(...funnelData.map(d => d.value), 1)
              const pct = Math.round((stage.value / maxVal) * 100)
              return (
                <div key={i}>
                  <div className="flex justify-between mb-1.5 text-sm">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{stage.name}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{stage.value.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, backgroundColor: stage.color }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          {data.funnelUploaded > 0 && (
            <div className="mt-6 p-3 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 rounded-xl">
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                <span className="font-bold">Tỉ lệ chuyển đổi: </span>
                {data.funnelScored > 0
                  ? `${Math.round((data.funnelPassed / data.funnelScored) * 100)}% ứng viên đạt yêu cầu sau đánh giá AI`
                  : 'Chưa có dữ liệu đánh giá'}
              </p>
            </div>
          )}
        </div>

        {/* Area Chart: Trends */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-6">Xu hướng CV theo Thời gian</h4>
          {trendData.length > 0 ? (
            <div className="w-full h-[280px]">
              <Chart key={`area-${isDark}`} type="area" height={280} options={{
                chart: { type: 'area', background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, system-ui, sans-serif', zoom: { enabled: false } },
                theme: { mode: isDark ? 'dark' : 'light' },
                colors: [COLORS.blue, COLORS.purple],
                stroke: { curve: 'smooth', width: [2.5, 2], dashArray: [0, 5] },
                fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.25, opacityTo: 0.02, stops: [0, 95, 100] } },
                dataLabels: { enabled: false },
                grid: { borderColor: isDark ? '#334155' : '#e2e8f0', strokeDashArray: 3 },
                xaxis: { categories: trendData.map(d => d.date.slice(5)), labels: { style: { fontSize: '11px', colors: isDark ? '#94a3b8' : '#64748b' } } },
                yaxis: { labels: { style: { fontSize: '12px', colors: isDark ? '#94a3b8' : '#64748b' } } },
                tooltip: { theme: isDark ? 'dark' : 'light', shared: true, intersect: false },
                legend: { fontSize: '12px', labels: { colors: isDark ? '#94a3b8' : '#64748b' } },
              }} series={[
                { name: 'CV Tải lên', data: trendData.map(d => d.uploaded) },
                { name: 'CV Đã đánh giá', data: trendData.map(d => d.scored) },
              ]} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Chưa có dữ liệu</div>
          )}
        </div>

        {/* Histogram: Score Distribution */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">Phân bổ Điểm AI</h4>
          <p className="text-xs text-slate-500 mb-6">Phân bổ điểm tổng (0–100)</p>
          {scoreDistData.length > 0 ? (
            <div className="w-full h-[250px]">
              <Chart key={`hist-${isDark}`} type="bar" height={250} options={{
                chart: { type: 'bar', background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, system-ui, sans-serif' },
                theme: { mode: isDark ? 'dark' : 'light' },
                plotOptions: { bar: { borderRadius: 6, columnWidth: '55%', distributed: true } },
                colors: SCORE_COLORS,
                fill: { type: 'gradient', gradient: { shade: 'light', type: 'vertical', shadeIntensity: 0.15, opacityFrom: 1, opacityTo: 0.85 } },
                dataLabels: { enabled: true, style: { fontSize: '11px', fontWeight: 700 }, offsetY: -4, formatter: v => v > 0 ? v : '' },
                grid: { borderColor: isDark ? '#334155' : '#e2e8f0', strokeDashArray: 3, yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
                xaxis: { categories: scoreDistData.map(d => d.range), labels: { style: { fontSize: '11px', colors: isDark ? '#94a3b8' : '#64748b' } } },
                yaxis: { labels: { style: { fontSize: '12px', colors: isDark ? '#94a3b8' : '#64748b' } } },
                tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: v => `${v} ứng viên` } },
                legend: { show: false },
              }} series={[{ name: 'Ứng viên', data: scoreDistData.map(d => d.count) }]} />
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">Chưa có dữ liệu</div>
          )}
        </div>
      </div>

      {/* AI Insights: Donut + Avg Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Donut: Recommendation */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <MdSmartToy className="text-purple-500" size={20} /> Gợi ý AI theo Mức độ
          </h4>
          {recData.length > 0 ? (
            <div className="flex items-center gap-6">
              <div className="w-44 h-44 shrink-0">
                <Chart key={`donut-${isDark}`} type="donut" height={176} options={{
                  chart: { type: 'donut', background: 'transparent', fontFamily: 'Inter, system-ui, sans-serif' },
                  theme: { mode: isDark ? 'dark' : 'light' },
                  labels: recData.map(d => d.name),
                  colors: recData.map(d => d.color),
                  stroke: { width: 2, colors: [isDark ? '#0f172a' : '#ffffff'] },
                  plotOptions: { pie: { donut: { size: '62%', labels: { show: true, total: { show: true, label: 'Tổng', fontSize: '12px', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', formatter: () => totalRec } } } } },
                  dataLabels: { enabled: false },
                  legend: { show: false },
                  tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: v => `${v} ứng viên` } },
                }} series={recData.map(d => d.value)} />
              </div>
              <div className="flex-1 space-y-2.5">
                {recData.map((d, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-sm text-slate-600 dark:text-slate-400 flex-1">{d.name}</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{d.value}</span>
                    <span className="text-xs text-slate-400 w-10 text-right">{totalRec > 0 ? Math.round((d.value / totalRec) * 100) : 0}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400 text-sm">Chưa có dữ liệu đánh giá AI</div>
          )}
        </div>

        {/* Avg Scores */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <MdPsychology className="text-[#137fec]" size={20} /> Điểm Trung bình theo Tiêu chí
          </h4>
          <div className="space-y-5">
            {[
              { label: 'Kỹ năng', value: data.avgSkillsScore, color: COLORS.blue },
              { label: 'Kinh nghiệm', value: data.avgExpScore, color: COLORS.purple },
              { label: 'Học vấn', value: data.avgEduScore, color: COLORS.emerald },
            ].map(({ label, value, color }, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</span>
                  <span className="text-sm font-bold" style={{ color }}>{Math.round(value || 0)}/100</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3">
                  <div
                    className="h-3 rounded-full transition-all duration-700"
                    style={{ width: `${Math.round(value || 0)}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-5">Điểm trung bình trên tất cả ứng viên đã đánh giá</p>
        </div>
      </div>

      {/* ==================== AI-HR Agreement Analytics ==================== */}
      {data.agreementSummary && data.agreementSummary.totalDecided > 0 && (
        <>
          {/* Section Header */}
          <div className="flex items-center gap-3 mb-6 mt-2">
            <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white shadow-lg shadow-indigo-500/20">
              <MdCompareArrows size={22} />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">Độ Tương Thích AI — HR</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">So sánh đánh giá AI với quyết định thực tế của HR</p>
            </div>
          </div>

          {/* Row 1: Gauge + Confusion Matrix + Mini KPIs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">

            {/* Gauge Donut */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">Tỉ lệ Đồng thuận</h4>
              <p className="text-xs text-slate-500 mb-4">AI và HR cùng kết luận (bỏ qua MAYBE)</p>
              <div className="flex flex-col items-center">
                <div className="w-44 h-44 relative">
                  <Chart key={`gauge-${isDark}`} type="radialBar" height={176} options={{
                    chart: { type: 'radialBar', background: 'transparent', fontFamily: 'Inter, system-ui, sans-serif' },
                    theme: { mode: isDark ? 'dark' : 'light' },
                    plotOptions: { radialBar: { hollow: { size: '60%', background: 'transparent' }, track: { background: isDark ? '#1e293b' : '#f1f5f9', strokeWidth: '100%' }, dataLabels: { name: { show: true, fontSize: '10px', fontWeight: 700, color: isDark ? '#94a3b8' : '#94a3b8', offsetY: 14 }, value: { show: true, fontSize: '28px', fontWeight: 900, color: isDark ? '#f8fafc' : '#0f172a', offsetY: -16, formatter: v => `${Math.round(v)}%` } } } },
                    colors: [data.agreementSummary.agreementRate >= 70 ? '#10b981' : data.agreementSummary.agreementRate >= 40 ? '#f59e0b' : '#ef4444'],
                    fill: { type: 'gradient', gradient: { shade: 'dark', type: 'vertical', shadeIntensity: 0.15, stops: [0, 100] } },
                    stroke: { lineCap: 'round' },
                    labels: ['Agreement'],
                  }} series={[data.agreementSummary.agreementRate]} />
                </div>
                <div className="flex gap-6 mt-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs text-slate-600 dark:text-slate-400">Đồng thuận <b>{data.agreementSummary.totalAgreed}</b></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span className="text-xs text-slate-600 dark:text-slate-400">Bất đồng <b>{data.agreementSummary.aiOverPositive + data.agreementSummary.aiOverNegative}</b></span>
                  </div>
                </div>
              </div>
            </div>

            {/* Confusion Matrix */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-2">Ma trận Đối chiếu</h4>
              <p className="text-xs text-slate-500 mb-4">AI dự đoán vs HR quyết định</p>
              <div className="space-y-1">
                {/* Header */}
                <div className="grid grid-cols-3 gap-1">
                  <div />
                  <div className="text-center text-[10px] font-bold text-emerald-600 uppercase py-1">HR Đạt</div>
                  <div className="text-center text-[10px] font-bold text-red-500 uppercase py-1">HR Trượt</div>
                </div>
                {/* AI Pass Row */}
                <div className="grid grid-cols-3 gap-1">
                  <div className="flex items-center text-[10px] font-bold text-slate-500 uppercase pr-1">AI Đạt</div>
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 text-center transition-all hover:scale-105 cursor-default">
                    <p className="text-2xl font-black text-emerald-600">{data.agreementSummary.aiPassHrPass}</p>
                    <p className="text-[9px] font-bold text-emerald-500 mt-0.5">✓ Đồng thuận</p>
                  </div>
                  <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-3 text-center transition-all hover:scale-105 cursor-default">
                    <p className="text-2xl font-black text-orange-600">{data.agreementSummary.aiPassHrFail}</p>
                    <p className="text-[9px] font-bold text-orange-500 mt-0.5">AI quá tích cực</p>
                  </div>
                </div>
                {/* AI Fail Row */}
                <div className="grid grid-cols-3 gap-1">
                  <div className="flex items-center text-[10px] font-bold text-slate-500 uppercase pr-1">AI Trượt</div>
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3 text-center transition-all hover:scale-105 cursor-default">
                    <p className="text-2xl font-black text-amber-600">{data.agreementSummary.aiFailHrPass}</p>
                    <p className="text-[9px] font-bold text-amber-500 mt-0.5">AI quá tiêu cực</p>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3 text-center transition-all hover:scale-105 cursor-default">
                    <p className="text-2xl font-black text-blue-600">{data.agreementSummary.aiFailHrFail}</p>
                    <p className="text-[9px] font-bold text-blue-500 mt-0.5">✓ Đồng thuận</p>
                  </div>
                </div>
              </div>
              {data.agreementSummary.aiUncertain > 0 && (
                <div className="mt-3 p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-center">
                  <span className="text-xs text-slate-500">AI không chắc chắn (MAYBE): <b className="text-slate-700 dark:text-slate-300">{data.agreementSummary.aiUncertain}</b></span>
                </div>
              )}
            </div>

            {/* Mini KPI Cards */}
            <div className="lg:col-span-4 grid grid-rows-3 gap-3">
              <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl p-4 text-white shadow-lg shadow-emerald-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-100 text-xs font-bold uppercase">Tổng Đồng thuận</p>
                    <p className="text-3xl font-black mt-1">{data.agreementSummary.totalAgreed}</p>
                  </div>
                  <MdThumbUp size={28} className="text-emerald-200" />
                </div>
              </div>
              <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-4 text-white shadow-lg shadow-orange-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-xs font-bold uppercase">AI tích cực quá</p>
                    <p className="text-3xl font-black mt-1">{data.agreementSummary.aiOverPositive}</p>
                  </div>
                  <MdTrendingUp size={28} className="text-orange-200" />
                </div>
                <p className="text-[10px] text-orange-100 mt-1">AI nói Đạt, HR nói Trượt</p>
              </div>
              <div className="bg-gradient-to-r from-amber-500 to-yellow-500 rounded-2xl p-4 text-white shadow-lg shadow-amber-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-100 text-xs font-bold uppercase">AI tiêu cực quá</p>
                    <p className="text-3xl font-black mt-1">{data.agreementSummary.aiOverNegative}</p>
                  </div>
                  <MdTrendingDown size={28} className="text-amber-200" />
                </div>
                <p className="text-[10px] text-amber-100 mt-1">AI nói Trượt, HR nói Đạt</p>
              </div>
            </div>
          </div>

          {/* Row 2: Agreement by Job */}
          {(data.agreementByJob || []).length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-6">
              <h4 className="text-base font-bold text-slate-900 dark:text-white mb-6">Tương thích theo Vị trí Tuyển dụng</h4>
              <div className="w-full" style={{ height: Math.max(200, data.agreementByJob.length * 48) }}>
                <Chart key={`hbar-${isDark}`} type="bar" height="100%" options={{
                  chart: { type: 'bar', background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, system-ui, sans-serif' },
                  theme: { mode: isDark ? 'dark' : 'light' },
                  plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: '55%' } },
                  colors: ['#8b5cf6'],
                  fill: { type: 'gradient', gradient: { shade: 'light', type: 'horizontal', shadeIntensity: 0.2, opacityFrom: 1, opacityTo: 0.85 } },
                  dataLabels: { enabled: true, style: { fontSize: '11px', fontWeight: 700 }, formatter: v => `${v}%`, offsetX: 5 },
                  grid: { borderColor: isDark ? '#334155' : '#e2e8f0', strokeDashArray: 3, xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
                  xaxis: { categories: data.agreementByJob.map(j => j.jobTitle?.length > 25 ? j.jobTitle.substring(0, 25) + '…' : j.jobTitle), max: 100, labels: { style: { fontSize: '11px', colors: isDark ? '#94a3b8' : '#64748b' }, formatter: v => `${v}%` } },
                  yaxis: { labels: { style: { fontSize: '11px', colors: isDark ? '#94a3b8' : '#64748b' }, maxWidth: 170 } },
                  tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: (v, { dataPointIndex }) => `${v}% (${data.agreementByJob[dataPointIndex]?.totalDecided || 0} ứng viên)` } },
                }} series={[{ name: 'Tỉ lệ đồng thuận', data: data.agreementByJob.map(j => j.agreementRate) }]} />
              </div>
            </div>
          )}

          {/* Row 3: Disagreement Log */}
          {(data.disagreementLog || []).length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden mb-8">
              <div className="p-6 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/10 dark:to-red-900/10">
                <div className="flex items-center gap-2">
                  <MdWarning className="text-orange-500" size={20} />
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">Các Bất đồng Gần đây</h4>
                </div>
                <span className="text-xs font-bold text-slate-400 bg-white dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                  {data.disagreementLog.length} case{data.disagreementLog.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 text-left">Ứng viên</th>
                      <th className="px-5 py-3 text-left">Vị trí</th>
                      <th className="px-5 py-3 text-center">AI đánh giá</th>
                      <th className="px-5 py-3 text-center">HR quyết định</th>
                      <th className="px-5 py-3 text-center">Điểm AI</th>
                      <th className="px-5 py-3 text-left">Lý do HR</th>
                      <th className="px-5 py-3 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.disagreementLog.map((entry, i) => {
                      const aiLabel = ({ STRONG_YES: 'Rất phù hợp', YES: 'Phù hợp', MAYBE: 'Cần xem xét', NO: 'Không phù hợp', STRONG_NO: 'Hoàn toàn không' })[entry.aiRecommendation] || entry.aiRecommendation
                      const isAiPositive = ['STRONG_YES', 'YES'].includes(entry.aiRecommendation)
                      return (
                        <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{entry.displayName}</p>
                            <p className="text-[11px] text-slate-400">{entry.email}</p>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400">{entry.jobTitle}</td>
                          <td className="px-5 py-4 text-center">
                            <span className={`inline-flex px-2 py-1 rounded-lg text-[11px] font-bold border ${
                              isAiPositive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}>
                              {aiLabel}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className={`inline-flex px-2 py-1 rounded-lg text-[11px] font-bold border ${
                              entry.hrDecision === 'PASSED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}>
                              {entry.hrDecision === 'PASSED' ? 'Đạt' : 'Trượt'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className="text-sm font-black text-slate-700 dark:text-slate-300">
                              {entry.totalScore != null ? Math.round(entry.totalScore) : '—'}
                            </span>
                          </td>
                          <td className="px-5 py-4 max-w-xs">
                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 italic">
                              {entry.hrNote ? `"${entry.hrNote}"` : <span className="text-slate-300">Không có ghi chú</span>}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <Link
                              to={`/candidates/${entry.candidateId}`}
                              className="text-[#137fec] hover:bg-[#137fec]/10 p-1.5 rounded-lg transition-colors inline-flex"
                              title="Xem chi tiết"
                            >
                              <MdOpenInNew size={16} />
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Recent Activities */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
          <h4 className="text-base font-bold text-slate-900 dark:text-white">Hoạt động Gần đây</h4>
        </div>
        {(data.recentActivities || []).length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3 text-left">Thời gian</th>
                  <th className="px-6 py-3 text-left">Hoạt động</th>
                  <th className="px-6 py-3 text-left">Vị trí</th>
                  <th className="px-6 py-3 text-left">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentActivities.map((act, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <MdSchedule size={14} />
                        {timeAgo(act.timestamp)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {ACTION_ICONS[act.action] || <MdCheckCircle className="text-slate-400" size={18} />}
                        {act.action}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{act.jobTitle}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{act.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-sm">Chưa có hoạt động nào</div>
        )}
      </div>
    </div>
  )
}

// Helper: merge candidate trend and score trend into one array by date
function mergeTrends(candidateTrend, scoreTrend) {
  const map = new Map()
  candidateTrend.forEach(d => {
    map.set(d.date, { date: d.date, uploaded: d.count, scored: 0 })
  })
  scoreTrend.forEach(d => {
    if (map.has(d.date)) {
      map.get(d.date).scored = d.count
    } else {
      map.set(d.date, { date: d.date, uploaded: 0, scored: d.count })
    }
  })
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
}
