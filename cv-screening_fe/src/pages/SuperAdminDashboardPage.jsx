import React, { useEffect, useState } from 'react'
import {
  MdApartment, MdGroup, MdWork, MdDescription,
  MdCalendarToday, MdTrendingUp, MdSmartToy,
  MdBusiness, MdSchedule, MdSettings, MdErrorOutline, MdCloudUpload, MdCheckCircle
} from 'react-icons/md'
import Chart from 'react-apexcharts'
import superAdminDashboardApi from '../api/superAdminDashboardApi'
import useDarkMode from '../hooks/useDarkMode'

const PLAN_COLORS = {
  FREE: '#94a3b8',
  PRO: '#137fec',
  ENTERPRISE: '#8b5cf6',
}

const PLAN_LABELS = {
  FREE: 'Miễn phí',
  PRO: 'Pro',
  ENTERPRISE: 'Enterprise',
}

function timeAgo(timestamp) {
  if (!timestamp) return ''
  const diff = Math.floor((Date.now() - new Date(timestamp)) / 1000)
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

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const isDark = useDarkMode()

  useEffect(() => {
    superAdminDashboardApi.getDashboard()
      .then(res => setData(res.data))
      .catch(err => console.error('SuperAdmin dashboard error:', err))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500"></div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex flex-col items-center justify-center py-20">
        <MdApartment size={48} className="text-slate-300 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Không thể tải dữ liệu</h2>
      </div>
    )
  }

  // Chart data
  const trendCategories = (data.orgGrowthTrend || []).map(d => d.date?.slice(5))
  const trendValues = (data.orgGrowthTrend || []).map(d => d.count)

  const planKeys = Object.keys(data.planDistribution || {}).filter(k => (data.planDistribution[k] || 0) > 0)
  const planValues = planKeys.map(k => data.planDistribution[k])
  const planColors = planKeys.map(k => PLAN_COLORS[k] || '#94a3b8')
  const planLabels = planKeys.map(k => PLAN_LABELS[k] || k)

  const topOrgs = data.topOrganizations || []

  const kpis = [
    { icon: MdApartment, label: 'Tổng Tổ chức', value: data.totalOrganizations, color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-900/20', accent: '#f43f5e' },
    { icon: MdGroup, label: 'Tổng Người dùng', value: data.totalUsers, color: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20', accent: '#8b5cf6' },
    { icon: MdWork, label: 'Tổng Tin tuyển dụng', value: data.totalJobs, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', accent: '#f59e0b' },
    { icon: MdDescription, label: 'Tổng CV đã xử lý', value: data.totalCandidates, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', accent: '#10b981' },
  ]

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-900/20 rounded-xl">
            <MdTrendingUp className="text-rose-500" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Thống kê Nền tảng
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
              Tổng quan hiệu suất vận hành toàn bộ hệ thống RecruitAI SaaS
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-full text-sm font-semibold text-slate-600 dark:text-slate-300">
          <MdCalendarToday size={16} />
          <span>{new Date().toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        {kpis.map((kpi, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group">
            <div className="flex justify-between items-start mb-4">
              <div className={`p-3 rounded-xl ${kpi.bg} ${kpi.color} group-hover:scale-110 transition-transform`}>
                <kpi.icon size={22} />
              </div>
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <h3 className="text-3xl font-black mt-1 text-slate-900 dark:text-white">
              {(kpi.value || 0).toLocaleString()}
            </h3>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Growth + Plan Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Area Chart: Org Growth */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">Tăng trưởng Tổ chức</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">Số tổ chức đăng ký mới theo ngày (30 ngày gần nhất)</p>
          {trendValues.length > 0 ? (
            <div className="w-full h-[260px]">
              <Chart
                key={`org-growth-${isDark}`}
                type="area"
                height={260}
                options={{
                  chart: { type: 'area', background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter, system-ui, sans-serif', zoom: { enabled: false } },
                  theme: { mode: isDark ? 'dark' : 'light' },
                  colors: ['#f43f5e'],
                  stroke: { curve: 'smooth', width: 2.5 },
                  fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.3, opacityTo: 0.02, stops: [0, 95, 100] } },
                  dataLabels: { enabled: false },
                  grid: { borderColor: isDark ? '#334155' : '#e2e8f0', strokeDashArray: 3 },
                  xaxis: {
                    categories: trendCategories,
                    labels: { style: { fontSize: '11px', colors: isDark ? '#94a3b8' : '#64748b' } }
                  },
                  yaxis: {
                    labels: { style: { fontSize: '12px', colors: isDark ? '#94a3b8' : '#64748b' } },
                    min: 0,
                    forceNiceScale: true,
                  },
                  tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: v => `${v} tổ chức` } },
                }}
                series={[{ name: 'Tổ chức mới', data: trendValues }]}
              />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Chưa có dữ liệu tăng trưởng</div>
          )}
        </div>

        {/* Donut: Plan Distribution */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">Phân bổ Gói cước</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Tỉ lệ tổ chức theo từng gói dịch vụ</p>
          {planValues.length > 0 ? (
            <div className="flex flex-col items-center">
              <Chart
                key={`plan-donut-${isDark}`}
                type="donut"
                height={200}
                options={{
                  chart: { type: 'donut', background: 'transparent', fontFamily: 'Inter, system-ui, sans-serif' },
                  theme: { mode: isDark ? 'dark' : 'light' },
                  labels: planLabels,
                  colors: planColors,
                  stroke: { width: 2, colors: [isDark ? '#0f172a' : '#ffffff'] },
                  plotOptions: {
                    pie: {
                      donut: {
                        size: '62%',
                        labels: {
                          show: true,
                          total: {
                            show: true,
                            label: 'Tổng',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: isDark ? '#94a3b8' : '#64748b',
                            formatter: () => planValues.reduce((a, b) => a + b, 0)
                          }
                        }
                      }
                    }
                  },
                  dataLabels: { enabled: false },
                  legend: { show: false },
                  tooltip: { theme: isDark ? 'dark' : 'light', y: { formatter: v => `${v} tổ chức` } },
                }}
                series={planValues}
              />
              <div className="w-full mt-4 space-y-2">
                {planKeys.map((key, i) => (
                  <div key={key} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PLAN_COLORS[key] }} />
                      <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">{PLAN_LABELS[key] || key}</span>
                    </div>
                    <span className="text-sm font-black text-slate-900 dark:text-white">{planValues[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">Chưa có dữ liệu</div>
          )}
        </div>
      </div>

      {/* Top Organizations */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <MdBusiness className="text-rose-500" size={20} />
          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white">Top Tổ chức Hoạt động</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">Xếp hạng theo số lượng CV đã xử lý</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">#</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Tổ chức</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Gói</th>
                <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Người dùng</th>
                <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Tin TD</th>
                <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">CV xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {topOrgs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-slate-400 text-sm">Chưa có dữ liệu</td>
                </tr>
              ) : topOrgs.map((org, i) => (
                <tr key={org.organizationId} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <span className={`w-7 h-7 flex items-center justify-center rounded-full text-xs font-black ${
                      i === 0 ? 'bg-amber-100 text-amber-700' :
                      i === 1 ? 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' :
                      i === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {i + 1}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-100 to-rose-200 dark:from-rose-900/30 dark:to-rose-800/30 flex items-center justify-center text-rose-600 font-black text-sm">
                        {(org.name || 'O')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{org.name}</p>
                        <p className="text-xs text-slate-400">{org.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
                      style={{ backgroundColor: `${PLAN_COLORS[org.planType]}20`, color: PLAN_COLORS[org.planType] }}>
                      {PLAN_LABELS[org.planType] || org.planType}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{org.userCount}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{org.jobCount}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-black text-rose-600 dark:text-rose-400">{org.candidateCount}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent System Activities */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <h4 className="text-base font-bold text-slate-900 dark:text-white">Hoạt động Gần đây — Toàn hệ thống</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">10 tác vụ xử lý CV mới nhất trên toàn bộ nền tảng</p>
        </div>
        {(data.recentActivities || []).length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3 text-left">Thời gian</th>
                  <th className="px-6 py-3 text-left">Hoạt động</th>
                  <th className="px-6 py-3 text-left">Tổ chức</th>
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
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
                        <MdBusiness size={12} />
                        {act.organizationName}
                      </span>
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
