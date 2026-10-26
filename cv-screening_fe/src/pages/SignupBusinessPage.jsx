import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MdBusiness, MdAdminPanelSettings, MdVisibility, MdVisibilityOff,
  MdArrowForward, MdCloud, MdRocketLaunch, MdHub, MdAccountBalance, MdDiamond,
  MdMarkEmailRead, MdRefresh, MdCheckCircle
} from 'react-icons/md';
import authApi from '../api/authApi';
import toast from 'react-hot-toast';

function OtpStep({ email, onSuccess }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const inputRefs = useRef([]);

  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown(prev => { if (prev <= 1) { clearInterval(timer); return 0; } return prev - 1; });
    }, 1000);
  };

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus();
  };

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (paste.length === 6) { setOtp(paste.split('')); inputRefs.current[5]?.focus(); }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) { toast.error('Vui lòng nhập đủ 6 số!'); return; }
    setLoading(true);
    try {
      await authApi.verifyEmail(email, code);
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Mã xác nhận không đúng!');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setResendLoading(true);
    try {
      await authApi.resendCode(email);
      toast.success('Mã mới đã được gửi!');
      startCountdown();
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi lại mã!');
    } finally { setResendLoading(false); }
  };

  return (
    <div className="w-full max-w-[400px]">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-100">
          <MdMarkEmailRead size={40} className="text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Xác nhận tài khoản</h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Chúng tôi đã gửi mã <strong className="text-slate-700">6 chữ số</strong> đến<br />
          <span className="font-semibold text-[#137fec]">{email}</span>
        </p>
      </div>

      <div className="flex gap-2 justify-center mb-6" onPaste={handlePaste}>
        {otp.map((digit, i) => (
          <input
            key={i} ref={el => inputRefs.current[i] = el}
            type="text" inputMode="numeric" maxLength={1} value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            className={`w-12 h-14 text-center text-2xl font-black border-2 rounded-xl outline-none transition-all
              ${digit ? 'border-[#137fec] bg-blue-50 text-[#137fec]' : 'border-slate-200 bg-slate-50 text-slate-900'}
              focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10`}
          />
        ))}
      </div>

      <button onClick={handleVerify} disabled={loading || otp.join('').length < 6}
        className="w-full h-[48px] bg-[#137fec] text-white rounded-xl font-bold flex items-center justify-center gap-2
          hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 mb-4">
        {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Xác nhận'}
      </button>

      <div className="text-center">
        <p className="text-sm text-slate-500 mb-1">Không nhận được mã?</p>
        <button onClick={handleResend} disabled={countdown > 0 || resendLoading}
          className="text-sm font-bold text-[#137fec] hover:underline disabled:text-slate-400 flex items-center gap-1 mx-auto">
          <MdRefresh size={16} className={resendLoading ? 'animate-spin' : ''} />
          {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại mã'}
        </button>
      </div>
    </div>
  );
}

export default function SignupBusinessPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    orgName: '', orgSlug: '', orgDescription: '',
    adminUsername: '', adminEmail: '', adminPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('form');

  const handleOrgNameChange = (e) => {
    const name = e.target.value;
    const slug = name.toLowerCase().trim()
      .replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
    setFormData({ ...formData, orgName: name, orgSlug: slug });
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    try {
      setLoading(true);
      await authApi.registerBusiness(formData);
      toast.success('Đăng ký thành công! Vui lòng nhập mã xác nhận.');
      setStep('otp');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi đăng ký. Vui lòng thử lại.');
    } finally { setLoading(false); }
  };

  const handleVerifySuccess = () => {
    setStep('done');
    toast.success('Tài khoản đã được kích hoạt!');
    setTimeout(() => navigate('/login'), 2500);
  };

  return (
    <div className="bg-slate-50 text-slate-900 min-h-screen font-['Inter',sans-serif]">
      <main className="min-h-screen flex flex-col md:flex-row overflow-hidden">
        {/* Left Panel */}
        <section className="hidden md:flex w-1/2 relative bg-gradient-to-br from-[#0b1c30] to-[#137fec] overflow-hidden items-center justify-center p-8">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute -top-1/4 -left-1/4 w-[800px] h-[800px] bg-[#137fec] rounded-full mix-blend-screen filter blur-[120px] animate-pulse" />
            <div className="absolute -bottom-1/4 -right-1/4 w-[600px] h-[600px] bg-indigo-500 rounded-full mix-blend-screen filter blur-[120px]" />
          </div>
          <div className="relative z-10 max-w-xl flex flex-col items-center text-center">
            <img alt="AI Recruitment" className="w-full h-auto drop-shadow-2xl rounded-2xl mb-10"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBHjWhGECOYY9pRT79C4XUA7sx4n1FMWej8RlRUjy8sIvAddNIuY6nvYGPRQ6w5OZ546-yGi3_OwGA6jPMsnwFjkgKwSnFLHlbVuChzIRxS9ujt3kuqdnW3kvmij84KZ2YHT58sJYyUh661D27UzYr977VIoO4E1KomGsCCDl7wLpxrN45oBqYRp8bXweuTAoACL4FNXoK618flXb2Ovujs_kLNamOdN_f_DKzuNmWRJzZLGGc9TF8Zm5tsbFchHKNawllBVuZzZQ" />
            <h1 className="text-4xl font-bold text-white mb-4 leading-tight">Nâng Tầm Tuyển Dụng Với Trí Tuệ Nhân Tạo.</h1>
            <p className="text-lg text-blue-50 opacity-90 mb-10 leading-relaxed">Tối ưu quy trình tuyển dụng, xây dựng thương hiệu tuyển dụng chuyên nghiệp.</p>
            <div className="flex gap-6 opacity-60 text-white">
              <MdCloud className="text-4xl" /><MdRocketLaunch className="text-4xl" />
              <MdHub className="text-4xl" /><MdAccountBalance className="text-4xl" />
            </div>
          </div>
        </section>

        {/* Right Side */}
        <section className="flex-1 bg-white flex flex-col items-center justify-center p-6 md:p-8 overflow-y-auto">

          {step === 'form' && (
            <div className="w-full max-w-[560px] py-10">
              <div className="md:hidden flex flex-col items-center mb-10">
                <div className="w-12 h-12 bg-[#137fec] rounded-xl flex items-center justify-center mb-3">
                  <MdDiamond className="text-white text-3xl" />
                </div>
                <span className="text-2xl font-bold text-[#137fec]">RecruitAI SaaS</span>
              </div>
              <div className="mb-10">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Tạo Không Gian Làm Việc</h2>
                <p className="text-base text-slate-500">Gia nhập mạng lưới tuyển dụng thông minh thế hệ mới.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-10">
                <div className="space-y-6">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-4">
                    <MdBusiness className="text-[#137fec] text-xl" />
                    <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Thông tin Tổ chức</h3>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-900" htmlFor="orgName">Tên Tổ chức / Doanh nghiệp *</label>
                    <input className="w-full h-[48px] px-4 rounded-lg border border-slate-200 bg-white font-medium outline-none focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10 transition-all"
                      id="orgName" name="orgName" value={formData.orgName} onChange={handleOrgNameChange} placeholder="Acme Global Inc." required type="text" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-900" htmlFor="orgSlug">Đường dẫn Workspace *</label>
                    <div className="relative flex items-center">
                      <input className="w-full h-[48px] pl-4 pr-[150px] rounded-lg border border-slate-200 bg-slate-50 font-medium outline-none focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10 transition-all text-slate-600"
                        id="orgSlug" name="orgSlug" value={formData.orgSlug} onChange={handleChange} placeholder="ten-to-chuc" required type="text" />
                      <span className="absolute right-4 text-sm font-medium text-slate-400">.recruitai.com</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-900" htmlFor="orgDescription">Mô tả Tổ chức</label>
                    <textarea className="w-full p-4 rounded-lg border border-slate-200 bg-white font-medium outline-none focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10 transition-all resize-none"
                      id="orgDescription" name="orgDescription" value={formData.orgDescription} onChange={handleChange}
                      placeholder="Giới thiệu ngắn gọn về công ty..." rows="3" />
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-4">
                    <MdAdminPanelSettings className="text-[#137fec] text-xl" />
                    <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Tài khoản Quản trị viên</h3>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-900" htmlFor="adminUsername">Tên đăng nhập *</label>
                    <input className="w-full h-[48px] px-4 rounded-lg border border-slate-200 bg-white font-medium outline-none focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10 transition-all"
                      id="adminUsername" name="adminUsername" value={formData.adminUsername} onChange={handleChange} placeholder="admin_acme" required minLength={3} type="text" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-900" htmlFor="adminEmail">Email công việc *</label>
                    <input className="w-full h-[48px] px-4 rounded-lg border border-slate-200 bg-white font-medium outline-none focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10 transition-all"
                      id="adminEmail" name="adminEmail" value={formData.adminEmail} onChange={handleChange} placeholder="jane@acme.com" required type="email" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-900" htmlFor="adminPassword">Mật khẩu *</label>
                    <div className="relative">
                      <input className="w-full h-[48px] px-4 pr-12 rounded-lg border border-slate-200 bg-white font-medium outline-none focus:border-[#137fec] focus:ring-4 focus:ring-[#137fec]/10 transition-all"
                        id="adminPassword" name="adminPassword" value={formData.adminPassword} onChange={handleChange}
                        placeholder="••••••••" required minLength={6} type={showPassword ? 'text' : 'password'} />
                      <button className="!absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#137fec] transition-colors"
                        type="button" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <MdVisibilityOff size={20} /> : <MdVisibility size={20} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button className="group w-full h-[48px] bg-[#137fec] text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-600 hover:scale-[1.01] active:scale-[0.98] transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50"
                    disabled={loading} type="submit">
                    {loading
                      ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <><span>Tạo Không Gian Làm Việc</span><MdArrowForward className="group-hover:translate-x-1 transition-transform text-lg" /></>}
                  </button>
                </div>
                <p className="text-center text-sm font-medium text-slate-500">
                  Bằng việc đăng ký, bạn đồng ý với{' '}
                  <a className="text-[#137fec] hover:underline" href="#">Điều khoản dịch vụ</a> và{' '}
                  <a className="text-[#137fec] hover:underline" href="#">Chính sách bảo mật</a>.
                </p>
              </form>

              <div className="mt-10 pt-6 border-t border-slate-200 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Đã có tài khoản?{' '}
                  <Link className="text-[#137fec] font-bold hover:underline" to="/login">Đăng nhập</Link>
                </p>
              </div>
            </div>
          )}

          {step === 'otp' && <OtpStep email={formData.adminEmail} onSuccess={handleVerifySuccess} />}

          {step === 'done' && (
            <div className="w-full max-w-[400px] text-center">
              <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-100">
                <MdCheckCircle size={44} className="text-emerald-500" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-3">Đăng ký thành công! 🎉</h2>
              <p className="text-slate-500 text-sm mb-6">Tài khoản đã được kích hoạt. Đang chuyển hướng về trang đăng nhập...</p>
              <div className="w-8 h-8 border-4 border-[#137fec] border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
