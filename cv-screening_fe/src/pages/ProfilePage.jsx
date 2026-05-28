import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  MdPerson,
  MdLock,
  MdBusiness,
  MdCreditCard,
  MdSave,
  MdCheckCircle,
  MdVisibility,
  MdVisibilityOff,
  MdAdminPanelSettings,
  MdBadge,
  MdCloudUpload
} from "react-icons/md";
import userApi from "../api/userApi";
import organizationApi from "../api/organizationApi";
import { fetchCurrentUser } from "../app/slices/authSlice";
import toast from "react-hot-toast";

// ─── Password Strength ───────────────────────────────────────────────
function getPasswordStrength(password) {
  if (!password) return null;
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score <= 1) return { label: "Yếu", color: "bg-rose-500", width: "w-1/5", textColor: "text-rose-500" };
  if (score <= 2) return { label: "Trung bình", color: "bg-orange-400", width: "w-2/5", textColor: "text-orange-500" };
  if (score <= 3) return { label: "Khá", color: "bg-yellow-400", width: "w-3/5", textColor: "text-yellow-500" };
  if (score <= 4) return { label: "Tốt", color: "bg-emerald-400", width: "w-4/5", textColor: "text-emerald-500" };
  return { label: "Rất mạnh", color: "bg-emerald-600", width: "w-full", textColor: "text-emerald-600" };
}

// ─── Reusable Components ──────────────────────────────────────────────
function FormField({ label, id, type = "text", value, onChange, placeholder, disabled, hint, error, suffix }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full px-4 py-2.5 rounded-lg border ${
            error ? "border-rose-400 focus:ring-rose-300" : "border-slate-200 dark:border-slate-700 focus:ring-[#137fec]/20 focus:border-[#137fec]"
          } bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-4 outline-none transition-all disabled:bg-slate-50 disabled:dark:bg-slate-800/50 disabled:text-slate-500 disabled:dark:text-slate-500 ${suffix ? "pr-12" : ""}`}
        />
        {suffix && <div className="absolute right-3 top-1/2 -translate-y-1/2">{suffix}</div>}
      </div>
      {error && <p className="text-xs text-rose-500 mt-1.5 font-medium">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{hint}</p>}
    </div>
  );
}

function SectionCard({ title, description, children, footer }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden mb-6">
      <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
        {description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>}
      </div>
      <div className="p-6">{children}</div>
      {footer && <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end">{footer}</div>}
    </div>
  );
}

export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState("profile");

  // Tab: Profile
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);

  // Tab: Security
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  // Tab: Organization
  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [orgDesc, setOrgDesc] = useState("");
  const [planType, setPlanType] = useState("FREE");
  const [cvQuota, setCvQuota] = useState(100);

  const isSuperAdmin = user?.roles?.includes("ROLE_SUPER_ADMIN");
  const isAdmin = user?.roles?.includes("ROLE_ADMIN") || isSuperAdmin;
  const passwordStrength = getPasswordStrength(newPassword);

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setEmail(user.email || "");
      
      const fetchOrgData = async () => {
        try {
          const res = await organizationApi.getMyOrganization();
          if (res.data) {
             setOrgName(res.data.name || "");
             setOrgSlug(res.data.slug || "");
             setOrgDesc(res.data.description || "");
             setPlanType(res.data.planType || "FREE");
             setCvQuota(res.data.cvQuota || 100);
          }
        } catch (err) {
          console.error("Error fetching org data:", err);
        }
      };
      
      if (!isSuperAdmin) {
        fetchOrgData();
      }
    }
  }, [user]);

  const handleSaveInfo = async () => {
    if (!username.trim() || !email.trim()) {
      toast.error("Vui lòng điền đầy đủ thông tin");
      return;
    }
    setSavingInfo(true);
    try {
      await userApi.updateProfile({ username, email });
      toast.success("Cập nhật thông tin thành công!");
      dispatch(fetchCurrentUser());
    } catch (err) {
      toast.error(err.response?.data?.message || "Cập nhật thất bại!");
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error("Vui lòng điền đầy đủ mật khẩu!");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Mật khẩu mới quá ngắn!");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }
    setSavingPwd(true);
    try {
      await userApi.changePassword({ oldPassword, newPassword, confirmPassword });
      toast.success("Đổi mật khẩu thành công!");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Đổi mật khẩu thất bại!");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSaveOrg = async () => {
    try {
      await organizationApi.updateMyOrganization({
        name: orgName,
        description: orgDesc
      });
      toast.success("Cập nhật thông tin tổ chức thành công!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Cập nhật tổ chức thất bại!");
    }
  };

  const EyeButton = ({ show, toggle }) => (
    <button type="button" onClick={toggle} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1">
      {show ? <MdVisibilityOff size={20} /> : <MdVisibility size={20} />}
    </button>
  );

  const TABS = [
    { id: "profile", label: "Hồ sơ cá nhân", icon: <MdPerson size={20} /> },
    { id: "security", label: "Bảo mật", icon: <MdLock size={20} /> }
  ];

  if (!isSuperAdmin) {
    TABS.push({ id: "workspace", label: "Tổ chức & Workspace", icon: <MdBusiness size={20} /> });
    TABS.push({ id: "billing", label: "Gói cước & Tài nguyên", icon: <MdCreditCard size={20} /> });
  }

  return (
    <div className="max-w-6xl mx-auto p-6 md:p-8 font-['Inter',sans-serif]">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-2">Cài đặt hệ thống</h1>
        <p className="text-slate-500 dark:text-slate-400 text-base">Quản lý hồ sơ cá nhân, bảo mật, và cấu hình không gian làm việc của bạn.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Left Sidebar Navigation */}
        <aside className="w-full md:w-64 flex-shrink-0">
          <nav className="flex flex-col gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === t.id
                    ? "bg-[#137fec]/10 dark:bg-[#137fec]/20 text-[#137fec] dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Right Content Area */}
        <main className="flex-1 w-full max-w-3xl">
          {activeTab === "profile" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <SectionCard
                title="Thông tin cá nhân"
                description="Cập nhật tên và địa chỉ email của bạn."
                footer={
                  <button
                    onClick={handleSaveInfo}
                    disabled={savingInfo}
                    className="bg-[#137fec] hover:bg-blue-600 text-white px-5 py-2 rounded-lg font-semibold text-sm transition-all shadow-md shadow-blue-500/20 disabled:opacity-50"
                  >
                    {savingInfo ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                }
              >
                <div className="flex items-center gap-6 mb-8">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#137fec] to-indigo-600 flex items-center justify-center text-white text-3xl font-black shadow-lg">
                    {(user?.username || "U")[0].toUpperCase()}
                  </div>
                  <div>
                    <button className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-2">
                      <MdCloudUpload size={18} /> Thay ảnh đại diện
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Định dạng JPG, GIF hoặc PNG. Tối đa 2MB.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    label="Họ và Tên"
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: Nguyen Van A"
                  />
                  <FormField
                    label="Địa chỉ Email"
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled
                    hint="Email không thể thay đổi."
                  />
                </div>
              </SectionCard>
            </div>
          )}

          {activeTab === "security" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <SectionCard
                title="Đổi mật khẩu"
                description="Bảo mật tài khoản của bạn bằng một mật khẩu mạnh và duy nhất."
                footer={
                  <button
                    onClick={handleChangePassword}
                    disabled={savingPwd}
                    className="bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 px-5 py-2 rounded-lg font-semibold text-sm transition-all shadow-md disabled:opacity-50"
                  >
                    {savingPwd ? "Đang đổi..." : "Cập nhật mật khẩu"}
                  </button>
                }
              >
                <div className="space-y-5 max-w-md">
                  <FormField
                    label="Mật khẩu hiện tại"
                    id="oldPassword"
                    type={showOld ? "text" : "password"}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    suffix={<EyeButton show={showOld} toggle={() => setShowOld(!showOld)} />}
                  />
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <FormField
                      label="Mật khẩu mới"
                      id="newPassword"
                      type={showNew ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      suffix={<EyeButton show={showNew} toggle={() => setShowNew(!showNew)} />}
                    />
                    {newPassword && passwordStrength && (
                      <div className="mt-2 space-y-1.5">
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-500 ${passwordStrength.color} ${passwordStrength.width}`} />
                        </div>
                        <p className={`text-xs font-bold ${passwordStrength.textColor}`}>Độ mạnh: {passwordStrength.label}</p>
                      </div>
                    )}
                  </div>
                  <FormField
                    label="Xác nhận mật khẩu mới"
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    suffix={<EyeButton show={showConfirm} toggle={() => setShowConfirm(!showConfirm)} />}
                  />
                </div>
              </SectionCard>
            </div>
          )}

          {activeTab === "workspace" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <SectionCard
                title="Tổ chức & Workspace"
                description="Quản lý thông tin hiển thị của doanh nghiệp trên hệ thống tuyển dụng."
                footer={
                  <button
                    onClick={handleSaveOrg}
                    disabled={!isAdmin}
                    className="bg-[#137fec] hover:bg-blue-600 text-white px-5 py-2 rounded-lg font-semibold text-sm transition-all shadow-md disabled:opacity-50 disabled:bg-slate-300 disabled:dark:bg-slate-700 disabled:text-slate-500"
                  >
                    Lưu thông tin Workspace
                  </button>
                }
              >
                {!isAdmin && (
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-500 p-4 rounded-lg text-sm mb-6 flex gap-3">
                    <MdAdminPanelSettings size={20} className="flex-shrink-0 text-amber-500" />
                    <p>Chỉ <strong>Quản trị viên (Admin)</strong> mới có quyền chỉnh sửa thông tin của Tổ chức.</p>
                  </div>
                )}
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      label="Tên Doanh nghiệp"
                      id="orgName"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      disabled={!isAdmin}
                    />
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Workspace URL</label>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={orgSlug}
                          disabled
                          className="w-full pl-4 pr-[130px] py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-sm focus:outline-none"
                        />
                        <span className="absolute right-4 text-sm font-medium text-slate-400 dark:text-slate-500">.recruitai.com</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">Địa chỉ truy cập độc quyền của bạn.</p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Mô tả Tổ chức</label>
                    <textarea
                      rows="4"
                      disabled={!isAdmin}
                      value={orgDesc}
                      onChange={(e) => setOrgDesc(e.target.value)}
                      placeholder="Giới thiệu về doanh nghiệp, môi trường làm việc..."
                      className="w-full p-4 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-4 focus:ring-[#137fec]/20 focus:border-[#137fec] outline-none transition-all resize-none disabled:bg-slate-50 disabled:dark:bg-slate-800/50 text-slate-900 dark:text-white bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              </SectionCard>
            </div>
          )}

          {activeTab === "billing" && (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <SectionCard
                title="Gói cước & Tài nguyên"
                description="Quản lý gói dịch vụ SaaS và hạn mức xử lý CV bằng AI."
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Plan Badge */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800/50 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-[#137fec]/5 dark:bg-[#137fec]/10 rounded-bl-full"></div>
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Gói dịch vụ hiện tại</p>
                    <div className="flex items-center gap-3">
                      <span className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-md text-sm font-bold tracking-wide uppercase">
                        {planType} PLAN
                      </span>
                      <span className="text-slate-400 dark:text-slate-500 text-sm font-medium">Miễn phí vĩnh viễn</span>
                    </div>
                    <button className="mt-6 text-sm font-bold text-[#137fec] dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 transition-colors">
                      Nâng cấp gói dịch vụ <MdCheckCircle />
                    </button>
                  </div>

                  {/* Quota Progress */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-900">
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Tài nguyên AI Quota</p>
                    <div className="flex items-end justify-between mb-2">
                      <h4 className="text-2xl font-black text-slate-900 dark:text-white">0<span className="text-base text-slate-400 dark:text-slate-500 font-medium">/{cvQuota} CV</span></h4>
                      <p className="text-xs font-semibold text-amber-500 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded">Còn lại {cvQuota}</p>
                    </div>
                    <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-3">
                      <div className="h-full bg-[#137fec] rounded-full" style={{ width: "0%" }}></div>
                    </div>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">Hạn mức sẽ được làm mới vào ngày 1 hàng tháng.</p>
                  </div>
                </div>
              </SectionCard>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
