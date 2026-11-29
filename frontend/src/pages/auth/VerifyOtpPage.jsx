import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Mail, ArrowRight, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { authService } from '../../services/authService';
import { useApp } from '../../context/AppContext';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useApp();

  const initialEmail = location.state?.email || '';
  const initialOtp = location.state?.demoOtp || '';

  const [email, setEmail] = useState(initialEmail);
  const [otpCode, setOtpCode] = useState(initialOtp);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!email || !otpCode) {
      setError('Please provide both your registered email and the 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await authService.verifyOtp(email.trim(), otpCode.trim());
      setSuccess(true);
      showToast(res.message || 'Account verified successfully!', 'success');
      setTimeout(() => {
        navigate('/login', { state: { email } });
      }, 2000);
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please check the code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Please enter your email to resend OTP.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      showToast(`Verification code re-sent! (Demo code: ${res.demo_otp || '123456'})`, 'info');
      if (res.demo_otp) {
        setOtpCode(res.demo_otp);
      }
    } catch (err) {
      setError(err.message || 'Could not resend OTP at this time.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Verify Your Identity</h1>
          <p className="text-xs text-slate-500">
            Enter the 6-digit verification code sent to your registered contact channel.
          </p>
        </div>

        {/* Development mode indicator */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 space-y-1">
          <div className="flex items-center space-x-1.5 font-semibold text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Development & Honest Integration Notice</span>
          </div>
          <p>
            When external SMS/Email gateways are in development mode, standard demo OTPs like <strong className="font-mono">123456</strong> or the code displayed during registration are accepted.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Identity confirmed! Redirecting to login portal...</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Registered Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="donor@lifelink.org"
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                6-Digit Verification Code
              </label>
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="text-[11px] text-red-600 hover:text-red-500 font-medium flex items-center space-x-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Resend Code</span>
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="123456"
              className="w-full text-center tracking-[0.5em] text-lg font-mono py-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading || success}
            className="w-full py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center space-x-2"
          >
            {loading ? (
              <span>Verifying Code...</span>
            ) : (
              <>
                <span>Confirm & Activate</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <Link to="/login" className="text-xs text-slate-500 hover:text-red-600 font-medium">
            ← Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
