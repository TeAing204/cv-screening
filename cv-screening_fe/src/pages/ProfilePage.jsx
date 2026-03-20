import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  MdPerson,
  MdLock,
  MdSave,
  MdCheckCircle,
  MdVisibility,
  MdVisibilityOff,
  MdAdminPanelSettings,
  MdBadge,
  MdEmail,
  MdShield,
} from "react-icons/md";
import userApi from "../api/userApi";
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

// ─── Tab Button ───────────────────────────────────────────────────────
function TabBtn({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-5 py-3.5 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${active
          ? "border-[#137fec] text-[#137fec]"
          : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        }`}
    >
      {icon} {label}
    </button>
  );
}

// ─── Form Field ───────────────────────────────────────────────────────
function FormField({ label, id, type = "text", value, onChange, placeholder, hint, error, suffix }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full px-4 py-2.5 rounded-xl border ${error
              ? "border-rose-400 focus:ring-rose-300"
              : "border-slate-200 dark:border-slate-700 focus:ring-[#137fec]"
            } bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:border-transparent outline-none transition-all ${suffix ? "pr-12" : ""}`}
        />
        {suffix && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{suffix}</div>
        )}
      </div>
      {error && <p className="text-xs text-rose-500 mt-1 font-medium">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────
export default function ProfilePage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [tab, setTab] = useState("info");

  // Tab thông tin cá nhân
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);

  // Tab đổi mật khẩu
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const isAdmin = user?.roles?.includes("ROLE_ADMIN");
  const passwordStrength = getPasswordStrength(newPassword);

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setEmail(user.email || "");
    }
  }, [user]);

  // Validation real-time
  const validateUsername = (val) => {
    if (!val.trim()) return "Tên đăng nhập không được để trống";
    if (val.length > 20) return "Tên đăng nhập tối đa 20 ký tự";
    return "";
  };
  const validateEmail = (val) => {
    if (!val.trim()) return "Email không được để trống";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return "Email không hợp lệ";
    return "";
  };

  const handleSaveInfo = async () => {
    const uErr = validateUsername(username);
    const eErr = validateEmail(email);
    setUsernameError(uErr);
    setEmailError(eErr);
    if (uErr || eErr) return;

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
      toast.error("Vui lòng điền đầy đủ các trường mật khẩu!");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự!");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp!");
      return;
    }
    setSavingPwd(true);
    try {
      await userApi.changePassword({ oldPassword, newPassword, confirmPassword });
      toast.success("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Đổi mật khẩu thất bại!");
    } finally {
      setSavingPwd(false);
    }
  };

  const EyeButton = ({ show, toggle }) => (
    <button
      type="button"
      onClick={toggle}
      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-0.5"
    >
      {show ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
    </button>
  );

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-1">
          Tài khoản của tôi
        </h1>
        <p className="text-slate-500 text-sm">Quản lý thông tin cá nhân và bảo mật tài khoản</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ─── Sidebar Card ─────────────────────────────────────────── */}
        <div className="lg:w-72 flex-shrink-0">
          {/* Avatar gradient card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#137fec] via-blue-600 to-blue-800 p-6 shadow-xl shadow-blue-500/25 mb-4">
            {/* Decorative circles */}
            <div className="absolute -top-6 -right-6 w-28 h-28 bg-white/10 rounded-full" />
            <div className="absolute -bottom-8 -left-4 w-24 h-24 bg-white/5 rounded-full" />

            {/* Avatar */}
            <div className="relative w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-3xl font-black shadow-inner ring-4 ring-white/20 mb-4">
              {(user?.username || "U")[0].toUpperCase()}
            </div>

            <p className="text-white font-black text-lg leading-tight truncate">{user?.username}</p>
            <p className="text-blue-100 text-xs mt-0.5 truncate">{user?.email}</p>

            <div className={`inline-flex items-center gap-1.5 mt-3 text-xs font-bold px-3 py-1.5 rounded-full ${isAdmin
                ? "bg-yellow-400/20 text-yellow-200 border border-yellow-400/30"
                : "bg-white/15 text-white border border-white/20"
              }`}>
              {isAdmin ? <MdAdminPanelSettings size={13} /> : <MdBadge size={13} />}
              {isAdmin ? "Quản trị viên" : "HR / Nhân sự"}
            </div>
          </div>

          {/* Info list */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-[#137fec]">
                <MdPerson size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-400 font-medium">Tên đăng nhập</p>
                <p className="font-bold text-slate-800 dark:text-white truncate">{user?.username}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center text-purple-500">
                <MdEmail size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-400 font-medium">Email</p>
                <p className="font-bold text-slate-800 dark:text-white truncate">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isAdmin ? "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-500" : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500"
                }`}>
                <MdShield size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-400 font-medium">Vai trò</p>
                <p className="font-bold text-slate-800 dark:text-white">
                  {isAdmin ? "Quản trị viên" : "HR / Nhân sự"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Main Content ──────────────────────────────────────────── */}
        <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-100 dark:border-slate-800 px-4 pt-1 overflow-x-auto">
            <TabBtn
              active={tab === "info"}
              onClick={() => setTab("info")}
              icon={<MdPerson size={17} />}
              label="Thông tin cá nhân"
            />
            <TabBtn
              active={tab === "password"}
              onClick={() => setTab("password")}
              icon={<MdLock size={17} />}
              label="Bảo mật"
            />
          </div>

          <div className="p-6">
            {/* ── Tab: Thông tin cá nhân ── */}
            {tab === "info" && (
              <div className="space-y-5 max-w-md">
                <div>
                  <h2 className="text-base font-black text-slate-800 dark:text-white mb-0.5">Thông tin cá nhân</h2>
                  <p className="text-xs text-slate-400">Cập nhật tên đăng nhập và địa chỉ email của bạn</p>
                </div>

                <FormField
                  label="Tên đăng nhập"
                  id="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setUsernameError(validateUsername(e.target.value));
                  }}
                  placeholder="Nhập tên đăng nhập"
                  hint="Tên hiển thị trong hệ thống (tối đa 20 ký tự)"
                  error={usernameError}
                />
                <FormField
                  label="Email"
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError(validateEmail(e.target.value));
                  }}
                  placeholder="Nhập địa chỉ email"
                  error={emailError}
                />

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleSaveInfo}
                    disabled={savingInfo}
                    className="flex items-center gap-2 px-6 py-2.5 bg-[#137fec] hover:bg-blue-600 active:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {savingInfo ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <MdSave size={18} />
                    )}
                    {savingInfo ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </div>
              </div>
            )}

            {/* ── Tab: Bảo mật (Đổi mật khẩu) ── */}
            {tab === "password" && (
              <div className="space-y-5 max-w-md">
                <div>
                  <h2 className="text-base font-black text-slate-800 dark:text-white mb-0.5">Bảo mật tài khoản</h2>
                  <p className="text-xs text-slate-400">Đổi mật khẩu để bảo vệ tài khoản của bạn</p>
                </div>

                <FormField
                  label="Mật khẩu hiện tại"
                  id="oldPassword"
                  type={showOld ? "text" : "password"}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  suffix={<EyeButton show={showOld} toggle={() => setShowOld(!showOld)} />}
                />

                <div className="space-y-1.5">
                  <FormField
                    label="Mật khẩu mới"
                    id="newPassword"
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Ít nhất 6 ký tự"
                    suffix={<EyeButton show={showNew} toggle={() => setShowNew(!showNew)} />}
                  />
                  {/* Password strength indicator */}
                  {newPassword && passwordStrength && (
                    <div className="space-y-1">
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-500 ${passwordStrength.color} ${passwordStrength.width}`} />
                      </div>
                      <p className={`text-xs font-bold ${passwordStrength.textColor}`}>
                        Độ mạnh: {passwordStrength.label}
                      </p>
                    </div>
                  )}
                </div>

                <FormField
                  label="Xác nhận mật khẩu mới"
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  error={
                    confirmPassword && newPassword !== confirmPassword
                      ? "Mật khẩu xác nhận không khớp"
                      : ""
                  }
                  suffix={<EyeButton show={showConfirm} toggle={() => setShowConfirm(!showConfirm)} />}
                />

                {/* Tips */}
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-3.5">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-300 mb-1.5 flex items-center gap-1.5">
                    <MdCheckCircle size={14} /> Mật khẩu an toàn nên có:
                  </p>
                  <ul className="space-y-0.5 text-xs text-blue-600 dark:text-blue-400">
                    {[
                      "Ít nhất 8 ký tự",
                      "Chữ hoa và chữ thường",
                      "Ít nhất một chữ số (0–9)",
                      "Ký tự đặc biệt (!@#$...)",
                    ].map((tip) => (
                      <li key={tip} className="flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-blue-400 inline-block flex-shrink-0" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleChangePassword}
                    disabled={savingPwd}
                    className="flex items-center gap-2 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {savingPwd ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <MdLock size={18} />
                    )}
                    {savingPwd ? "Đang đổi..." : "Đổi mật khẩu"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
