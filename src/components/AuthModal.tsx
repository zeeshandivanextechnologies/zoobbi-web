import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { X, ArrowLeft, Camera, Calendar, Check } from 'lucide-react';
import zoobbiLogo from '../assets/logo.jpg';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatDobToBackend(isoDate: string): string {
  if (!isoDate) return '';
  if (isoDate.includes('/')) return isoDate;
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { 
    checkUser,
    uploadProfileImage,
    sendOtp, 
    verifyOtp, 
    completeProfile, 
    showToast,
    isLoggedIn
  } = useApp();

  const [step, setStep] = useState<'login' | 'register_start' | 'otp' | 'register'>('login');
  const [previousStep, setPreviousStep] = useState<'login' | 'register_start'>('login');
  const [mobile, setMobile] = useState('');
  const [otpArray, setOtpArray] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(30);
  const [otpVerifiedSuccess, setOtpVerifiedSuccess] = useState(false);

  // Registration fields (identical to User Android SignUpScreen1.kt & User iOS RegisterScreen.swift)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [profileImageFile, setProfileImageFile] = useState<File | null>(null);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('login');
      setPreviousStep('login');
      setMobile('');
      setOtpArray(['', '', '', '', '', '']);
      setResendTimer(30);
      setOtpVerifiedSuccess(false);
      setFirstName('');
      setLastName('');
      setEmail('');
      setDob('');
      setGender('Male');
      setProfileImageFile(null);
      setProfileImagePreview(null);
      setError('');
      setIsProcessing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isLoggedIn) {
      onClose();
    }
  }, [isLoggedIn, onClose]);

  // 30s OTP resend countdown
  useEffect(() => {
    if (step !== 'otp' || resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resendTimer]);

  const handleLoginSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.length !== 10 || !/^\d+$/.test(mobile)) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setIsProcessing(true);
    const res = await sendOtp(mobile);
    setIsProcessing(false);
    if (res.success) {
      setPreviousStep('login');
      setOtpArray(['', '', '', '', '', '']);
      setResendTimer(30);
      setOtpVerifiedSuccess(false);
      setStep('otp');
    } else {
      setError(res.message);
    }
  };

  const handleRegisterStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.length !== 10 || !/^\d+$/.test(mobile)) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setIsProcessing(true);
    const checkRes = await checkUser(mobile, 'user');
    if (checkRes.exists && checkRes.isComplete) {
      setIsProcessing(false);
      setError('An account with this mobile already exists. Please Login.');
      return;
    }
    const res = await sendOtp(mobile);
    setIsProcessing(false);
    if (res.success) {
      setPreviousStep('register_start');
      setOtpArray(['', '', '', '', '', '']);
      setResendTimer(30);
      setOtpVerifiedSuccess(false);
      setStep('otp');
    } else {
      setError(res.message);
    }
  };

  const submitOtpCode = async (otpCode: string) => {
    if (otpCode.length < 6 || isProcessing) return;
    setError('');
    setIsProcessing(true);
    const res = await verifyOtp(mobile, otpCode);
    setIsProcessing(false);
    if (res.success) {
      setOtpVerifiedSuccess(true);
      const savedUser = localStorage.getItem('zoobbi_user');
      const parsed = savedUser ? JSON.parse(savedUser) : null;
      const isComplete = res.isProfileComplete ?? Boolean(parsed?.isProfileComplete);
      setTimeout(() => {
        setOtpVerifiedSuccess(false);
        if (!isComplete) {
          setStep('register');
        } else {
          showToast('Logged in successfully!');
          onClose();
        }
      }, 450);
    } else {
      setError(res.message);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpCode = otpArray.join('');
    if (otpCode.length < 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }
    await submitOtpCode(otpCode);
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || isProcessing) return;
    setOtpArray(['', '', '', '', '', '']);
    setError('');
    setResendTimer(30);
    await sendOtp(mobile);
    showToast('OTP resent!');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !dob.trim()) {
      setError('Please fill out all required fields.');
      return;
    }
    const emailRegex = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setIsProcessing(true);

    let uploadedImageUrl: string | undefined = undefined;
    if (profileImageFile) {
      const uploadRes = await uploadProfileImage(profileImageFile);
      if (uploadRes.success && uploadRes.url) {
        uploadedImageUrl = uploadRes.url;
      } else {
        setIsProcessing(false);
        setError(uploadRes.message || 'Image upload failed');
        return;
      }
    }

    const formattedDob = formatDobToBackend(dob);
    const res = await completeProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name: `${firstName.trim()} ${lastName.trim()}`,
      dob: formattedDob,
      gender,
      email: email.trim(),
      mobile,
      state: '',
      city: '',
      profileImage: uploadedImageUrl,
    });
    setIsProcessing(false);
    if (res.success) {
      showToast('Profile completed successfully!');
      onClose();
    } else {
      setError(res.message);
    }
  };

  if (!isOpen) return null;

  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-sm rounded-[2rem] shadow-2xl max-h-[92vh] overflow-y-auto animate-fade-in">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between px-6 pt-5">
          {step !== 'login' ? (
            <button
              type="button"
              onClick={() => {
                setError('');
                if (step === 'otp') setStep(previousStep);
                else setStep('login');
              }}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-8 h-8" />
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-8 pt-2">
          {/* STEP 1: LOGIN */}
          {step === 'login' && (
            <form onSubmit={handleLoginSendOtp} className="flex flex-col">
              <div className="flex justify-center mb-6 mt-1">
                <div className="w-[84px] h-[84px] rounded-2xl bg-[#0E373B]/5 flex items-center justify-center p-2">
                  <img 
                    src={zoobbiLogo} 
                    alt="Zoobbi Logo"
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
              </div>

              <h3 className="text-[22px] font-bold text-[#1A1A1A] mb-1.5 tracking-tight">
                Good to See You Again
              </h3>
              <p className="text-[13px] text-[#757575] font-medium mb-6 leading-snug">
                Log in to access to grab your favorite brand coupon
              </p>

              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-2 block">
                Mobile No
              </label>
              <div className="relative flex items-center bg-[#F5F5F5] rounded-xl border border-transparent focus-within:border-[#003D2B] transition-all px-4 py-3.5 mb-2">
                <span className="text-sm font-bold text-[#003D2B] mr-2.5">+1</span>
                <input 
                  type="tel"
                  value={mobile}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    if (val.length <= 10) setMobile(val);
                  }}
                  placeholder="Enter your 10 digit Mobile no"
                  className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#1A1A1A] placeholder-[#BDBDBD]"
                />
              </div>
              
              {error && <span className="text-xs font-semibold text-[#D32F2F] mt-1 mb-2 block">{error}</span>}

              <button
                type="submit"
                disabled={isProcessing || mobile.length !== 10}
                className="mt-5 w-full h-[52px] bg-[#0E373B] hover:bg-[#144b50] disabled:opacity-60 text-[#C6FF00] font-bold text-[15px] rounded-full shadow-md transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {isProcessing ? 'Sending...' : 'Send OTP'}
              </button>

              <p className="text-[13px] text-[#9E9E9E] font-medium text-center mt-5">
                Don't have an account?{' '}
                <span
                  className="text-[#C6FF00] bg-[#0E373B] px-2 py-0.5 rounded-md font-bold cursor-pointer hover:underline"
                  onClick={() => {
                    setError('');
                    setStep('register_start');
                  }}
                >
                  Register
                </span>
              </p>
            </form>
          )}

          {/* STEP 2: CREATE ACCOUNT (MOBILE NUMBER ENTRY) */}
          {step === 'register_start' && (
            <form onSubmit={handleRegisterStart} className="flex flex-col pt-2">
              <h3 className="text-[24px] font-bold text-[#1A1A1A] mb-1.5 tracking-tight">
                Create Account
              </h3>
              <p className="text-[13px] text-[#757575] font-medium mb-7 leading-snug">
                Enter your mobile number to start matching deals.
              </p>

              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-2 block">
                Mobile No
              </label>
              <div className="relative flex items-center bg-[#F5F5F5] rounded-xl border border-transparent focus-within:border-[#003D2B] transition-all px-4 py-3.5 mb-2">
                <span className="text-sm font-bold text-[#003D2B] mr-2.5">+1</span>
                <input 
                  type="tel"
                  value={mobile}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    if (val.length <= 10) setMobile(val);
                  }}
                  placeholder="Enter your 10 digit Mobile no"
                  className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#1A1A1A] placeholder-[#BDBDBD]"
                />
              </div>

              {error && <span className="text-xs font-semibold text-[#D32F2F] mt-1 mb-2 block">{error}</span>}

              <button
                type="submit"
                disabled={isProcessing || mobile.length !== 10}
                className="mt-5 w-full h-[52px] bg-[#0E373B] hover:bg-[#144b50] disabled:opacity-60 text-[#C6FF00] font-bold text-[15px] rounded-full shadow-md transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {isProcessing ? 'Checking...' : 'Register'}
              </button>
            </form>
          )}

          {/* STEP 3: VERIFY WITH OTP */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="flex flex-col pt-2">
              <h3 className="text-[24px] font-bold text-[#1A1A1A] mb-1.5 tracking-tight">
                Verify with OTP
              </h3>
              <p className="text-[13px] text-[#757575] font-medium mb-7">
                Sent to +1 {mobile}
              </p>

              <div className="flex gap-2 justify-between mb-4">
                {otpArray.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`modal-otp-input-${idx}`}
                    type="text"
                    maxLength={1}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={digit}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      const newOtp = [...otpArray];
                      newOtp[idx] = val.slice(-1);
                      setOtpArray(newOtp);
                      setError('');
                      if (val && idx < 5) {
                        const nextInput = document.getElementById(`modal-otp-input-${idx + 1}`);
                        if (nextInput) (nextInput as HTMLInputElement).focus();
                      }
                      const joined = newOtp.join('');
                      if (joined.length === 6) {
                        submitOtpCode(joined);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace') {
                        if (!otpArray[idx] && idx > 0) {
                          const newOtp = [...otpArray];
                          newOtp[idx - 1] = '';
                          setOtpArray(newOtp);
                          const prevInput = document.getElementById(`modal-otp-input-${idx - 1}`);
                          if (prevInput) (prevInput as HTMLInputElement).focus();
                        } else if (otpArray[idx]) {
                          const newOtp = [...otpArray];
                          newOtp[idx] = '';
                          setOtpArray(newOtp);
                        }
                      }
                    }}
                    className={`w-[45px] h-[54px] bg-[#F5F5F5] rounded-xl text-center text-lg font-bold text-[#1A1A1A] border transition-all outline-none ${
                      digit ? 'border-[#003D2B] bg-white' : 'border-transparent focus:border-[#003D2B] focus:bg-white'
                    }`}
                  />
                ))}
              </div>

              {error && <span className="text-xs font-semibold text-[#D32F2F] mb-2 block text-center">{error}</span>}

              <button
                type="submit"
                disabled={isProcessing || otpVerifiedSuccess}
                className={`mt-4 w-full h-[52px] ${
                  otpVerifiedSuccess ? 'bg-[#2E7D32] text-white' : 'bg-[#0E373B] hover:bg-[#144b50] text-[#C6FF00]'
                } disabled:opacity-60 font-bold text-[15px] rounded-full shadow-md transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 cursor-pointer`}
              >
                {otpVerifiedSuccess ? (
                  <>
                    <Check className="w-5 h-5" />
                    <span>Verified!</span>
                  </>
                ) : isProcessing ? (
                  'Verifying...'
                ) : (
                  'Verify'
                )}
              </button>

              <div className="text-center mt-5">
                {resendTimer > 0 ? (
                  <span className="text-[13px] text-[#9E9E9E]">
                    Resend code in <strong className="text-[#1A1A1A]">{resendTimer}s</strong>
                  </span>
                ) : (
                  <span className="text-[13px] text-[#9E9E9E]">
                    Didn't receive the code?{' '}
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      className="text-[#003D2B] font-bold hover:underline cursor-pointer"
                    >
                      Resend
                    </button>
                  </span>
                )}
              </div>
            </form>
          )}

          {/* STEP 4: PROFILE REGISTRATION (Identical to User Android & iOS) */}
          {step === 'register' && (
            <form onSubmit={handleRegister} className="flex flex-col pt-1">
              <h3 className="text-[24px] font-bold text-[#1A1A1A] mb-1.5 tracking-tight">
                Welcome to Zoobbi!
              </h3>
              <p className="text-[13px] text-[#757575] font-medium mb-5 leading-snug">
                Unlock exclusive coupons, daily deals, and smart savings.
              </p>

              {/* Profile Image Picker */}
              <div className="flex justify-center mb-5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-[96px] h-[96px] rounded-full bg-[#F5F5F5] flex items-center justify-center overflow-hidden border border-gray-200 hover:border-[#0E373B] transition-all cursor-pointer relative group"
                >
                  {profileImagePreview ? (
                    <img
                      src={profileImagePreview}
                      alt="Profile Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-8 h-8 text-[#757575] group-hover:text-[#0E373B] transition-colors" />
                  )}
                </button>
              </div>

              {/* Mobile Number (Disabled Read-Only) */}
              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-1.5 block">
                Mobile Number
              </label>
              <div className="flex items-center bg-[#F5F5F5] opacity-60 rounded-xl px-4 py-3.5 mb-4">
                <span className="text-sm font-medium text-[#1A1A1A]">+1 {mobile}</span>
              </div>

              {/* Your Email Address */}
              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-1.5 block">
                Your Email Address
              </label>
              <div className="flex items-center bg-[#F5F5F5] rounded-xl border border-transparent focus-within:border-[#003D2B] transition-all px-4 py-3.5 mb-4">
                <input 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#1A1A1A] placeholder-[#BDBDBD]"
                />
              </div>

              {/* Your First Name */}
              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-1.5 block">
                Your First Name
              </label>
              <div className="flex items-center bg-[#F5F5F5] rounded-xl border border-transparent focus-within:border-[#003D2B] transition-all px-4 py-3.5 mb-4">
                <input 
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter your first name"
                  className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#1A1A1A] placeholder-[#BDBDBD]"
                />
              </div>

              {/* Your Last Name */}
              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-1.5 block">
                Your Last Name
              </label>
              <div className="flex items-center bg-[#F5F5F5] rounded-xl border border-transparent focus-within:border-[#003D2B] transition-all px-4 py-3.5 mb-4">
                <input 
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter your last name"
                  className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#1A1A1A] placeholder-[#BDBDBD]"
                />
              </div>

              {/* Your Birth date */}
              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-1.5 block">
                Your Birth date
              </label>
              <div className="relative flex items-center bg-[#F5F5F5] rounded-xl border border-transparent focus-within:border-[#003D2B] transition-all px-4 py-3.5 mb-4">
                <input 
                  type="date"
                  max={todayIso}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  placeholder="Select your birth date"
                  className="w-full bg-transparent border-none outline-none text-sm font-medium text-[#1A1A1A] placeholder-[#BDBDBD] cursor-pointer"
                />
                <Calendar className="w-4 h-4 text-[#757575] pointer-events-none shrink-0 ml-2" />
              </div>

              {/* Gender Selection Pills */}
              <label className="text-[13px] font-semibold text-[#1A1A1A] mb-2 block">
                Gender
              </label>
              <div className="grid grid-cols-3 gap-2.5 mb-4">
                {(['Male', 'Female', 'Other'] as const).map((g) => {
                  const isSelected = gender === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`h-[44px] rounded-full text-[13px] transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#E8F5E9] text-[#003D2B] font-bold border border-[#C6FF00]'
                          : 'bg-[#F5F5F5] text-[#757575] font-normal border border-transparent'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>

              {error && <span className="text-xs font-semibold text-[#D32F2F] mb-3 block">{error}</span>}

              <button
                type="submit"
                disabled={isProcessing}
                className="mt-2 w-full h-[52px] bg-[#0E373B] hover:bg-[#144b50] disabled:opacity-60 text-[#C6FF00] font-bold text-[15px] rounded-full shadow-md transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                {isProcessing ? 'Saving...' : 'Continue'}
              </button>

              <p className="text-[13px] text-[#9E9E9E] font-medium text-center mt-5">
                Already have an account?{' '}
                <span
                  className="text-[#C6FF00] bg-[#0E373B] px-2 py-0.5 rounded-md font-bold cursor-pointer hover:underline"
                  onClick={() => {
                    setError('');
                    setStep('login');
                  }}
                >
                  Login
                </span>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
