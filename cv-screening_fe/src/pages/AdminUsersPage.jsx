import React, { useEffect, useState, useMemo } from "react";
import {
  MdPeople,
  MdAdminPanelSettings,
  MdDelete,
  MdAdd,
  MdSearch,
  MdClose,
  MdShield,
  MdBadge,
  MdPerson,
  MdLock,
  MdLockOpen,
  MdEmail,
  MdSend,
} from "react-icons/md";
import userApi from "../api/userApi";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";

// ─── Constants ────────────────────────────────────────────────────────
const ROLE_LABELS = {
  ROLE_ADMIN: "Quản trị viên",
  ROLE_HR: "HR / Nhân sự",
};

const ROLE_COLORS = {
  ROLE_ADMIN: "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700",
  ROLE_HR: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700",
};

const AVATAR_GRADIENTS = [
  "from-[#137fec] to-blue-700",
  "from-violet-500 to-purple-700",
  "from-emerald-500 to-teal-700",
  "from-orange-500 to-rose-600",
  "from-pink-500 to-rose-600",
];

function getGradient(username) {
  let sum = 0;
  for (let i = 0; i < (username?.length || 0); i++) sum += username.charCodeAt(i);
  return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
}

const Field = ({ label, id, type = "text", value, onChange, placeholder, icon, err }) => (
  <div>
    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full pl-9 pr-4 py-2.5 rounded-xl border ${err ? "border-rose-400" : "border-slate-200 dark:border-slate-700"
          } bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#137fec] focus:border-transparent outline-none transition-all`}
      />
    </div>
    {err && <p className="text-xs text-rose-500 mt-1 font-medium">{err}</p>}
  </div>
);

// ─── Create User Modal ────────────────────────────────────────────────
function CreateUserModal({ isOpen, onClose, onSuccess }) {
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "ROLE_HR" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({ username: "", email: "", password: "", role: "ROLE_HR" });
      setErrors({});
    }
  }, [isOpen]);

  const validate = () => {
    const e = {};
    if (!form.username.trim()) e.username = "Bắt buộc";
    else if (form.username.length > 20) e.username = "Tối đa 20 ký tự";
    if (!form.email.trim()) e.email = "Bắt buộc";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email không hợp lệ";
    if (!form.password) e.password = "Bắt buộc";
    else if (form.password.length < 6) e.password = "Ít nhất 6 ký tự";
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }
    setLoading(true);
    try {
      await userApi.createUser(form);
      toast.success("Tạo tài khoản thành công!");
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Tạo tài khoản thất bại!");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => !loading && onClose()}
      />
      {/* Modal */}
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#137fec]/10 flex items-center justify-center text-[#137fec]">
              <MdAdd size={20} />
            </div>
            <div>
              <h3 className="font-black text-slate-900 dark:text-white text-sm">Thêm người dùng</h3>
              <p className="text-xs text-slate-400">Tạo tài khoản mới trong hệ thống</p>
            </div>
          </div>
          <button
            onClick={() => !loading && onClose()}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
          >
            <MdClose size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <Field
            label="Tên đăng nhập"
            id="username"
            value={form.username}
            onChange={(e) => {
              setForm((f) => ({ ...f, username: e.target.value }));
              if (errors.username) setErrors((er) => ({ ...er, username: "" }));
            }}
            placeholder="Nhập tên đăng nhập"
            icon={<MdPerson size={16} />}
            err={errors.username}
          />
          <Field
            label="Email"
            id="email"
            type="email"
            value={form.email}
            onChange={(e) => {
              setForm((f) => ({ ...f, email: e.target.value }));
              if (errors.email) setErrors((er) => ({ ...er, email: "" }));
            }}
            placeholder="example@company.com"
            icon={<MdEmail size={16} />}
            err={errors.email}
          />
          <Field
            label="Mật khẩu"
            id="password"
            type="password"
            value={form.password}
            onChange={(e) => {
              setForm((f) => ({ ...f, password: e.target.value }));
              if (errors.password) setErrors((er) => ({ ...er, password: "" }));
            }}
            placeholder="Ít nhất 6 ký tự"
            icon={<MdLock size={16} />}
            err={errors.password}
          />

          {/* Role select */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Vai trò</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "ROLE_HR", label: "HR / Nhân sự", icon: <MdBadge size={16} />, color: "border-[#137fec] bg-blue-50 dark:bg-blue-900/20 text-[#137fec]" },
                { value: "ROLE_ADMIN", label: "Quản trị viên", icon: <MdShield size={16} />, color: "border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600" },
              ].map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, role: r.value }))}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-all ${form.role === r.value
                      ? r.color
                      : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300"
                    }`}
                >
                  {r.icon} {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Note */}
        <div className="px-6 pb-2">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-xs text-amber-700 font-medium">📧 Email xác nhận sẽ được gửi đến tài khoản mới. Tài khoản chỉ active sau khi xác nhận email.</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all"
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2 bg-[#137fec] hover:bg-blue-600 text-white text-sm font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 disabled:opacity-60"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <MdAdd size={17} />
            )}
            {loading ? "Đang tạo..." : "Tạo tài khoản"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────
export default function AdminUsersPage() {
  const { user: currentUser } = useSelector((state) => state.auth);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [changingRole, setChangingRole] = useState(null);
  const [resendingVerification, setResendingVerification] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(null);

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await userApi.getAllUsers();
      setUsers(res.data);
    } catch {
      toast.error("Không thể tải danh sách người dùng!");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const stats = useMemo(() => ({
    total: users.length,
    admin: users.filter((u) => u.roles?.includes("ROLE_ADMIN")).length,
    hr: users.filter((u) => u.roles?.includes("ROLE_HR")).length,
  }), [users]);

  const handleChangeRole = async (userId, newRole) => {
    setChangingRole(userId);
    try {
      await userApi.changeUserRole(userId, newRole);
      toast.success(`Đã đổi vai trò thành ${ROLE_LABELS[newRole]}!`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Đổi vai trò thất bại!");
    } finally {
      setChangingRole(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await userApi.deleteUser(confirmDelete);
      toast.success("Đã xóa người dùng thành công!");
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Xóa thất bại!");
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const handleResendVerification = async (userId) => {
    setResendingVerification(userId);
    try {
      await userApi.resendVerification(userId);
      toast.success("Email xác nhận đã được gửi lại!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Gửi email thất bại!");
    } finally {
      setResendingVerification(null);
    }
  };

  const handleToggleStatus = async (user) => {
    setTogglingStatus(user.id);
    try {
      await userApi.toggleUserStatus(user.id);
      toast.success(`Đã ${user.enabled !== false ? "khóa" : "mở khóa"} tài khoản gốc thành công!`);
      // Update local state without fetching all users again, or fetchUsers()
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Cập nhật trạng thái thất bại!");
    } finally {
      setTogglingStatus(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 mx-auto animate-in fade-in duration-300 w-full max-w-7xl">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-1 flex items-center gap-3">
            <MdAdminPanelSettings className="text-[#137fec]" size={34} />
            Quản lý người dùng
          </h1>
          <p className="text-slate-500 text-sm">Xem và phân quyền cho các tài khoản trong hệ thống</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#137fec] hover:bg-blue-600 active:bg-blue-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-blue-500/25 flex-shrink-0"
        >
          <MdAdd size={18} />
          Thêm người dùng
        </button>
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "Tổng tài khoản", value: stats.total, icon: <MdPeople size={20} />, color: "bg-[#137fec]/10 text-[#137fec]", border: "border-[#137fec]/20" },
          { label: "Quản trị viên", value: stats.admin, icon: <MdShield size={20} />, color: "bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400", border: "border-yellow-200 dark:border-yellow-700" },
          { label: "HR / Nhân sự", value: stats.hr, icon: <MdBadge size={20} />, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-700" },
        ].map((s) => (
          <div
            key={s.label}
            className={`bg-white dark:bg-slate-900 border ${s.border} rounded-2xl p-4 shadow-sm flex items-center gap-3`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${s.color}`}>
              {s.icon}
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">{s.value}</p>
              <p className="text-xs text-slate-500 font-medium mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Search ── */}
      <div className="relative mb-4">
        <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          placeholder="Tìm theo tên đăng nhập hoặc email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-[#137fec] focus:border-transparent outline-none shadow-sm transition-all"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="!absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <MdClose size={17} />
          </button>
        )}
      </div>

      {/* ── Table ── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden w-full">
        <div className="overflow-x-auto w-full">
          {loading ? (
            <div className="flex items-center justify-center py-20 min-w-full">
              <div className="w-10 h-10 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <table className="w-full min-w-[1024px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                  <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">#</th>
                  <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Người dùng</th>
                  <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Vai trò</th>
                  <th className="px-5 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-14 text-center text-slate-400">
                      {search ? (
                        <div>
                          <MdSearch size={36} className="mx-auto mb-2 text-slate-300" />
                          <p className="font-medium">Không tìm thấy kết quả cho &ldquo;{search}&rdquo;</p>
                        </div>
                      ) : (
                        <div>
                          <MdPeople size={36} className="mx-auto mb-2 text-slate-300" />
                          <p className="font-medium">Không có tài khoản nào.</p>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u, idx) => {
                    const role = u.roles?.[0];
                    const isSelf = u.id === currentUser?.id;
                    const gradient = getGradient(u.username);
                    const isChanging = changingRole === u.id;

                    return (
                      <tr
                        key={u.id}
                        className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${isSelf ? "bg-blue-50/40 dark:bg-blue-900/10" : ""
                          }`}
                      >
                        <td className="px-5 py-4 text-slate-400 text-sm font-medium w-12">{idx + 1}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-sm shadow-sm flex-shrink-0`}>
                              {(u.username || "U")[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                {u.username}
                                {isSelf && (
                                  <span className="text-[10px] bg-[#137fec]/10 text-[#137fec] border border-[#137fec]/20 px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
                                    Bạn
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400">{u.email}</td>
                        <td className="px-5 py-4">
                          {u.enabled !== false ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-700">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-700">
                              <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                              Chưa kích hoạt
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${ROLE_COLORS[role] || "bg-slate-50 text-slate-600 border-slate-200"}`}>
                            {role === "ROLE_ADMIN" ? <MdShield size={11} /> : <MdBadge size={11} />}
                            {ROLE_LABELS[role] || role}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {isSelf ? (
                            <span className="text-xs text-slate-400 italic">Tài khoản hiện tại</span>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              {/* Dropdown đổi role */}
                              <div className="relative">
                                <select
                                  value={role}
                                  onChange={(e) => {
                                    if (e.target.value !== role) {
                                      handleChangeRole(u.id, e.target.value);
                                    }
                                  }}
                                  disabled={isChanging}
                                  className="appearance-none text-xs font-bold pl-3 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 focus:ring-2 focus:ring-[#137fec] focus:border-transparent outline-none transition-all cursor-pointer disabled:opacity-60 min-w-[#140px]"
                                >
                                  <option value="ROLE_HR">HR / Nhân sự</option>
                                  <option value="ROLE_ADMIN">Quản trị viên</option>
                                </select>
                                {isChanging ? (
                                  <div className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 border-2 border-[#137fec] border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                                  </svg>
                                )}
                              </div>

                              {/* Gửi lại email xác nhận */}
                              {u.enabled === false && (
                                <button
                                  onClick={() => handleResendVerification(u.id)}
                                  disabled={resendingVerification === u.id}
                                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-amber-600 border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all disabled:opacity-60"
                                >
                                  {resendingVerification === u.id ? (
                                    <div className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <MdSend size={14} />
                                  )}
                                  Gửi lại email
                                </button>
                              )}

                              {/* Khóa / Mở khóa */}
                              <button
                                onClick={() => handleToggleStatus(u)}
                                disabled={togglingStatus === u.id}
                                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg transition-all disabled:opacity-60 ${
                                  u.enabled !== false
                                    ? "text-slate-600 border border-slate-200 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/20 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900/40"
                                    : "text-emerald-600 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/40"
                                }`}
                              >
                                {togglingStatus === u.id ? (
                                  <div className={`w-3 h-3 border-2 border-t-transparent rounded-full animate-spin ${u.enabled !== false ? "border-slate-500" : "border-emerald-500"}`} />
                                ) : (
                                  u.enabled !== false ? <MdLock size={14} /> : <MdLockOpen size={14} />
                                )}
                                {u.enabled !== false ? "Khóa" : "Mở khóa"}
                              </button>

                              {/* Xóa */}
                              <button
                                onClick={() => setConfirmDelete(u.id)}
                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-600 border border-rose-200 bg-rose-50 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all"
                              >
                                <MdDelete size={14} />
                                Xóa
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      <CreateUserModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={fetchUsers}
      />

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => !deleting && setConfirmDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Xóa người dùng"
        message="Bạn có chắc chắn muốn xóa người dùng này? Hành động này không thể hoàn tác."
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        isLoading={deleting}
      />
    </div>
  );
}
