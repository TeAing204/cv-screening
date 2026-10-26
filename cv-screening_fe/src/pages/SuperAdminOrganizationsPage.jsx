import React, { useState, useEffect } from 'react';
import {
  MdApartment, MdDomain, MdGroup, MdWork, MdDescription,
  MdSearch, MdFilterList, MdVisibility, MdEdit, MdBlock,
  MdClose, MdWarning, MdInfo, MdHistory, MdTrendingUp,
  MdChevronLeft, MdChevronRight, MdAddBusiness, MdCheckCircle
} from 'react-icons/md';
import organizationApi from '../api/organizationApi';
import axiosClient from '../api/axiosClient';
import toast from 'react-hot-toast';

export default function SuperAdminOrganizationsPage() {
  const [organizations, setOrganizations] = useState([]);
  const [stats, setStats] = useState({ userCount: 0, jobCount: 0, candidateCount: 0, organizationCount: 0 });
  const [loading, setLoading] = useState(false);
  
  // Phân trang
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState(null);
  
  // Modal vô hiệu hóa
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [orgToSuspend, setOrgToSuspend] = useState(null);
  const [suspendConfirmText, setSuspendConfirmText] = useState('');
  const [suspendLoading, setSuspendLoading] = useState(false);

  // Modal tạo mới
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createData, setCreateData] = useState({
    orgName: '', orgSlug: '', orgDescription: '',
    adminUsername: '', adminEmail: '', adminPassword: ''
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  useEffect(() => {
    fetchData();
  }, [page, size]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await organizationApi.getAll({ pageNumber: page, pageSize: size });
      setOrganizations(res.data.content || []);
      setTotalPages(res.data.totalPages);
      setTotalElements(res.data.totalElements);
    } catch (error) {
      toast.error('Lỗi khi tải danh sách tổ chức');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await organizationApi.getStats();
      setStats(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const generateSlug = (name) => {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleOrgNameChange = (e) => {
    const name = e.target.value;
    if (!isSlugManuallyEdited) {
      setCreateData(prev => ({ ...prev, orgName: name, orgSlug: generateSlug(name) }));
    } else {
      setCreateData(prev => ({ ...prev, orgName: name }));
    }
  };

  const handleSlugChange = (e) => {
    const val = e.target.value;
    setIsSlugManuallyEdited(true);
    setCreateData(prev => ({ ...prev, orgSlug: val }));
  };

  const handleResetSlug = () => {
    setIsSlugManuallyEdited(false);
    setCreateData(prev => ({ ...prev, orgSlug: generateSlug(prev.orgName) }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      setCreateLoading(true);
      await organizationApi.createWithAdmin(createData);
      toast.success('Tạo tổ chức thành công');
      setIsCreateModalOpen(false);
      setCreateData({ orgName: '', orgSlug: '', orgDescription: '', adminUsername: '', adminEmail: '', adminPassword: '' });
      setIsSlugManuallyEdited(false);
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi tạo tổ chức');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleSuspendConfirm = async () => {
    if (suspendConfirmText !== orgToSuspend.name) {
      toast.error('Tên tổ chức xác nhận không khớp');
      return;
    }
    try {
      setSuspendLoading(true);
      await organizationApi.suspend(orgToSuspend.organizationId);
      toast.success('Đã vô hiệu hóa tổ chức');
      closeSuspendModal();
      fetchData();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi vô hiệu hóa tổ chức');
    } finally {
      setSuspendLoading(false);
    }
  };

  const handleUnsuspend = async (org) => {
    try {
      await organizationApi.unsuspend(org.organizationId);
      toast.success(`Đã kích hoạt lại tổ chức ${org.name}`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi kích hoạt lại tổ chức');
    }
  };

  const openDrawer = (org) => {
    setSelectedOrg(org);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    setTimeout(() => setSelectedOrg(null), 300);
  };

  const openSuspendModal = (org) => {
    setOrgToSuspend(org);
    setSuspendConfirmText('');
    setIsSuspendModalOpen(true);
  };

  const closeSuspendModal = () => {
    setIsSuspendModalOpen(false);
    setOrgToSuspend(null);
  };

  const getInitials = (name) => {
    if (!name) return 'O';
    return name.charAt(0).toUpperCase();
  };

  const getColorClass = (id) => {
    const colors = [
      'bg-[#137fec]/10 text-[#137fec]',
      'bg-emerald-500/10 text-emerald-600',
      'bg-purple-500/10 text-purple-600',
      'bg-amber-500/10 text-amber-600',
      'bg-rose-500/10 text-rose-600'
    ];
    return colors[(id || 0) % colors.length];
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center">
            <MdApartment className="text-[#137fec]" size={32} />
          </div>
          <div>
            <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">Quản lý Tổ chức</h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Quản lý tất cả các tổ chức đang sử dụng hệ thống RecruitAI</p>
          </div>
        </div>
        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-[#137fec] text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-600 active:scale-95 transition-all shadow-md"
        >
          <MdAddBusiness size={20} />
          <span>Tạo Tổ chức mới</span>
        </button>
      </div>

      {/* KPI Cards Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 group-hover:text-[#137fec] transition-colors">Tổng số Tổ chức</span>
            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400">
              <MdDomain size={20} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{totalElements}</span>
          </div>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#137fec] w-[100%]"></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 group-hover:text-purple-500 transition-colors">Tổng người dùng</span>
            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400">
              <MdGroup size={20} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{stats.userCount}</span>
          </div>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-purple-500 w-[100%]"></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 group-hover:text-amber-500 transition-colors">Tổng Tin tuyển dụng</span>
            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400">
              <MdWork size={20} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{stats.jobCount}</span>
          </div>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 w-[100%]"></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 group-hover:text-emerald-500 transition-colors">CV đã xử lý</span>
            <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400">
              <MdDescription size={20} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">{stats.candidateCount}</span>
          </div>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 w-[100%]"></div>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto relative min-h-[300px]">
          {loading && (
            <div className="absolute inset-0 bg-white/50 dark:bg-slate-900/50 flex items-center justify-center z-10 backdrop-blur-sm">
              <div className="w-8 h-8 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tổ chức</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Gói cước</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Người dùng</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tin tuyển dụng</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(organizations || []).length === 0 && !loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500 font-medium">Không có tổ chức nào</td>
                </tr>
              ) : (organizations || []).map((org, index) => (
                <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg ${getColorClass(org.organizationId)}`}>
                        {getInitials(org.name)}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{org.name}</div>
                        <div className="text-xs font-medium text-slate-500">Slug: {org.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {org.suspended ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs font-bold">
                        <MdBlock size={12} /> Đã vô hiệu hóa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                        <MdCheckCircle size={12} /> Hoạt động
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/20 text-[#137fec] text-xs font-bold">
                      {org.planType || 'FREE'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 text-xs font-bold">
                      {org.userCount || 0} users
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 text-xs font-bold">
                      {org.jobCount || 0} jobs
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-500">
                    {new Date(org.createdAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => openDrawer(org)}
                        className="p-2 text-slate-400 hover:text-[#137fec] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all" 
                        title="Chi tiết"
                      >
                        <MdVisibility size={20} />
                      </button>
                      {org.suspended ? (
                        <button 
                          onClick={() => handleUnsuspend(org)}
                          className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-all" 
                          title="Kích hoạt lại"
                        >
                          <MdCheckCircle size={20} />
                        </button>
                      ) : (
                        <button 
                          onClick={() => openSuspendModal(org)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all" 
                          title="Vô hiệu hóa"
                        >
                          <MdBlock size={20} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">
            Hiển thị {(organizations || []).length} trên tổng {totalElements} tổ chức
          </span>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="p-1 text-slate-400 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-600 shadow-sm"
            >
              <MdChevronLeft size={20} />
            </button>
            <span className="w-8 h-8 flex items-center justify-center bg-[#137fec] text-white rounded font-bold shadow-md">
              {page + 1}
            </span>
            <button 
              onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
              disabled={page >= totalPages - 1}
              className="p-1 text-slate-400 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-600 shadow-sm"
            >
              <MdChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Side Drawer */}
      <div className={`fixed inset-0 z-50 transition-all duration-300 ${isDrawerOpen ? 'visible' : 'invisible pointer-events-none'}`}>
        <div className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300 ${isDrawerOpen ? 'opacity-100' : 'opacity-0'}`} onClick={closeDrawer} />
        
        <div className={`absolute right-0 top-0 h-full w-full md:w-[500px] bg-white dark:bg-slate-900 shadow-2xl flex flex-col transition-transform duration-300 ease-out border-l border-slate-200 dark:border-slate-800 ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          {selectedOrg && (
            <>
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl ${getColorClass(selectedOrg.organizationId)}`}>
                    {getInitials(selectedOrg.name)}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">{selectedOrg.name}</h3>
                    <span className="text-sm font-semibold text-[#137fec]">ID: {selectedOrg.organizationId}</span>
                  </div>
                </div>
                <button onClick={closeDrawer} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
                  <MdClose size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Người dùng</div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">{selectedOrg.userCount}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tin tuyển dụng</div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">{selectedOrg.jobCount}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">CV đã quét</div>
                    <div className="text-xl font-black text-slate-900 dark:text-white">{selectedOrg.candidateCount}</div>
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <div className="flex justify-between items-center p-4 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm font-semibold text-slate-500">Trạng thái</span>
                    {selectedOrg.suspended ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-900/20 text-red-600 text-xs font-bold">
                        <MdBlock size={12} /> Đã vô hiệu hóa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 text-xs font-bold">
                        <MdCheckCircle size={12} /> Hoạt động
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm font-semibold text-slate-500">Gói dịch vụ</span>
                    <span className="text-sm font-bold text-[#137fec]">{selectedOrg.planType || 'FREE'}</span>
                  </div>
                  <div className="flex justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm font-semibold text-slate-500">Quota CV</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{selectedOrg.cvQuota || 100}</span>
                  </div>
                  <div className="flex justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-sm font-semibold text-slate-500">Ngày tạo</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {new Date(selectedOrg.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <div className="p-4">
                    <span className="text-sm font-semibold text-slate-500 block mb-2">Mô tả</span>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{selectedOrg.description || 'Chưa có mô tả'}</p>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex gap-4">
                {selectedOrg.suspended ? (
                  <button 
                    onClick={() => { handleUnsuspend(selectedOrg); closeDrawer(); }}
                    className="flex-1 py-2.5 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors shadow-md flex items-center justify-center gap-2"
                  >
                    <MdCheckCircle size={18} /> Kích hoạt lại
                  </button>
                ) : (
                  <button 
                    onClick={() => { openSuspendModal(selectedOrg); closeDrawer(); }}
                    className="flex-1 py-2.5 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors shadow-md flex items-center justify-center gap-2"
                  >
                    <MdBlock size={18} /> Vô hiệu hóa
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Suspend Modal */}
      {isSuspendModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeSuspendModal}></div>
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden p-8 border border-slate-200 dark:border-slate-800">
            <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-500 mb-6">
              <MdBlock size={32} />
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Vô hiệu hóa Tổ chức?</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2 leading-relaxed">
              Tổ chức <span className="font-bold text-slate-900 dark:text-white">{orgToSuspend?.name}</span> sẽ bị vô hiệu hóa.
            </p>
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3 mb-6">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 leading-relaxed">
                ⚠️ Tất cả người dùng thuộc tổ chức này sẽ bị khóa tài khoản và không thể đăng nhập. Dữ liệu vẫn được giữ nguyên và có thể kích hoạt lại bất cứ lúc nào.
              </p>
            </div>
            <div className="mb-8">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Nhập tên tổ chức để xác nhận:</label>
              <input 
                type="text" 
                value={suspendConfirmText}
                onChange={(e) => setSuspendConfirmText(e.target.value)}
                placeholder={orgToSuspend?.name}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all text-sm font-semibold text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex gap-4">
              <button onClick={closeSuspendModal} className="flex-1 py-2.5 font-bold border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">Hủy</button>
              <button 
                onClick={handleSuspendConfirm}
                disabled={suspendConfirmText !== orgToSuspend?.name || suspendLoading}
                className="flex-1 py-2.5 font-bold bg-red-500 text-white rounded-xl hover:bg-red-600 disabled:opacity-50 transition-colors shadow-md shadow-red-500/20 flex items-center justify-center gap-2"
              >
                {suspendLoading ? 'Đang xử lý...' : <><MdBlock size={16} /> Vô hiệu hóa</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsCreateModalOpen(false)}></div>
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <MdAddBusiness className="text-[#137fec]" size={24} /> Tạo Tổ chức mới
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400">
                <MdClose size={24} />
              </button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="p-6 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Org Info */}
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">Thông tin Công ty</h4>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên Tổ chức *</label>
                    <input 
                      required
                      type="text"
                      placeholder="VD: Công Ty Cổ Phần ABC"
                      value={createData.orgName}
                      onChange={handleOrgNameChange}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-[#137fec] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-500 uppercase">Slug (URL) *</label>
                      {isSlugManuallyEdited && (
                        <button
                          type="button"
                          onClick={handleResetSlug}
                          className="text-xs font-semibold text-[#137fec] hover:underline flex items-center gap-1"
                        >
                          ↺ Tạo lại từ tên
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input 
                        required
                        type="text"
                        placeholder="vd: cong-ty-abc"
                        value={createData.orgSlug}
                        onChange={handleSlugChange}
                        className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none focus:border-[#137fec] text-sm font-mono text-slate-900 dark:text-white transition-colors ${
                          isSlugManuallyEdited
                            ? 'border-amber-400 dark:border-amber-500'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      />
                      {!isSlugManuallyEdited && createData.orgSlug && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded-full">
                          ✦ Tự động
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">
                      URL truy cập: <span className="font-mono text-[#137fec]">/org/<strong>{createData.orgSlug || '...'}</strong></span>
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mô tả</label>
                    <textarea 
                      rows={3}
                      value={createData.orgDescription}
                      onChange={(e) => setCreateData({...createData, orgDescription: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-[#137fec] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Admin Info */}
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">Tài khoản Admin đầu tiên</h4>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tên đăng nhập *</label>
                    <input 
                      required
                      type="text" 
                      value={createData.adminUsername}
                      onChange={(e) => setCreateData({...createData, adminUsername: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-[#137fec] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email *</label>
                    <input 
                      required
                      type="email" 
                      value={createData.adminEmail}
                      onChange={(e) => setCreateData({...createData, adminEmail: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-[#137fec] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mật khẩu *</label>
                    <input 
                      required
                      minLength={6}
                      type="password" 
                      value={createData.adminPassword}
                      onChange={(e) => setCreateData({...createData, adminPassword: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-[#137fec] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
              
              <div className="mt-8 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-6 py-2.5 rounded-xl font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={createLoading}
                  className="px-6 py-2.5 rounded-xl font-bold bg-[#137fec] text-white hover:bg-blue-600 disabled:opacity-50"
                >
                  {createLoading ? 'Đang xử lý...' : 'Tạo Tổ chức & Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
