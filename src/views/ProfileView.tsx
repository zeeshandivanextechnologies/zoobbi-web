import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Bell, BellOff, Settings, Edit3, Gift, Search, 
  X, ShieldCheck, LogOut, User, ArrowRight, Wallet, Utensils,
  ShoppingBag, Receipt, HelpCircle, Camera, ChevronRight
} from 'lucide-react';
import { API_BASE_URL, DEFAULT_LOGO_IMAGE, DEFAULT_AVATAR_IMAGE, getDynamicImageUrl } from '../utils/imageUtils';

export const ProfileView: React.FC = () => {
  const { 
    setCurrentView, 
    setSelectedRestaurantId, 
    showToast,
    isLoggedIn,
    user,
    logout,
    token,
    restaurants,
    toggleFollowRestaurant,
    mutedBusinessIds,
    toggleMuteBusiness,
    completeProfile,
    uploadProfileImage,
    setShowAuthModal,
    cashbackBalance,
    userPurchases,
    cancelAndRefundOrder,
    fetchCashbackWallet,
    fetchUserProfile,
    fetchUserPurchases,
  } = useApp();

  const [followingList, setFollowingList] = useState<any[]>([]);
  const [searchFollowingQuery, setSearchFollowingQuery] = useState<string>('');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // New Modals matching User Android / iOS
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState<boolean>(false);
  const [isTransactionsModalOpen, setIsTransactionsModalOpen] = useState<boolean>(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false);
  const [helpSubject, setHelpSubject] = useState<string>('General Support');
  const [helpMessage, setHelpMessage] = useState<string>('');

  // Count exclusive LTO deals from all user purchases
  const ltoPurchases = useMemo(() => {
    return userPurchases.filter((p: any) => {
      const d = p.deal;
      const isDineIn = p.couponType === 'DINE_IN' || (p.dineInOffer && p.dineInOffer.title) || d?.offerType === 'dine_in' || d?.type === 'dine_in';
      const isLto = (p.couponType === 'LTO' || d?.offerType === 'exclusive' || d?.type === 'exclusive' || (p.orderId && !isDineIn && (!p.items || p.items.length === 0)));
      return isLto && !isDineIn && p.status !== 'refunded';
    });
  }, [userPurchases]);

  // Form states for profile editing matching mobile ProfileEditScreen
  const [editFirstName, setEditFirstName] = useState<string>(user?.firstName || user?.name?.split(' ')[0] || '');
  const [editLastName, setEditLastName] = useState<string>(user?.lastName || user?.name?.split(' ').slice(1).join(' ') || '');
  const [editEmail, setEditEmail] = useState<string>(user?.email || '');
  const [editDob, setEditDob] = useState<string>(user?.dob || '');
  const [editGender, setEditGender] = useState<string>(user?.gender || 'Male');
  const [editCity, setEditCity] = useState<string>(user?.city || '');
  const [editProfileImage, setEditProfileImage] = useState<string | null>(user?.profileImage || null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setEditFirstName(user.firstName || user.name?.split(' ')[0] || '');
      setEditLastName(user.lastName || user.name?.split(' ').slice(1).join(' ') || '');
      setEditEmail(user.email || '');
      setEditDob(user.dob || '');
      setEditGender(user.gender || 'Male');
      setEditCity(user.city || '');
      setEditProfileImage(user.profileImage || null);
    }
  }, [user]);

  // Fetch Following List from API if logged in
  useEffect(() => {
    if (!isLoggedIn || !token) {
      setFollowingList([]);
      return;
    }

    const fetchFollowingData = async () => {
      try {
        const followRes = await fetch(`${API_BASE_URL}/users/following`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (followRes.ok) {
          const followData = await followRes.json();
          if (followData && followData.following) {
            setFollowingList(followData.following);
          }
        }
      } catch (err) {
        console.error('Failed to fetch following API list:', err);
      }
    };

    fetchFollowingData();
  }, [isLoggedIn, token]);

  // Sync fresh cashback balance and purchases on Profile mount matching mobile apps
  useEffect(() => {
    if (isLoggedIn && token) {
      fetchUserProfile();
      fetchCashbackWallet();
      fetchUserPurchases();
    }
  }, [isLoggedIn, token]);

  // If user is not logged in, show login prompt view without revealing profile details
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#f8fafb] px-5 pt-6 pb-28 animate-fade-in text-gray-800 flex flex-col justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#002124] tracking-tight mb-8">
            Profile
          </h1>

          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-soft text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-[#0e373b]/10 text-[#0e373b] flex items-center justify-center mx-auto shadow-xs">
              <User className="w-10 h-10" />
            </div>

            <div>
              <h2 className="text-xl font-extrabold text-gray-900 mb-1.5">
                Sign In to Zoobbi
              </h2>
              <p className="text-xs text-gray-500 max-w-[260px] mx-auto leading-relaxed">
                Log in to view your profile, manage saved deals, access exclusive LTO offers, and track your orders.
              </p>
            </div>

            <button
              onClick={() => setShowAuthModal(true)}
              className="w-full bg-[#0e373b] hover:bg-[#144b50] text-white rounded-2xl py-3.5 px-6 font-extrabold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Sign In / Register</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-gray-400 py-4">
          Zoobbi Customer Portal
        </div>
      </div>
    );
  }

  // Combine API followed merchants with local followed restaurants
  const allFollowingMerchants = [
    ...followingList.map(f => ({
      id: f._id || f.id,
      name: f.businessName || f.name,
      logo: f.logo ? getDynamicImageUrl(f.logo, DEFAULT_LOGO_IMAGE) : DEFAULT_LOGO_IMAGE,
      category: f.category || 'Restaurant'
    })),
    ...restaurants.filter(r => r.isFollowing && !followingList.some(f => (f._id === r.id || f.id === r.id))).map(r => ({
      id: r.id,
      name: r.name,
      logo: r.logo,
      category: r.cuisineType || 'Restaurant'
    }))
  ];

  // Filter merchants based on search query
  const filteredMerchants = allFollowingMerchants.filter(m => 
    m.name.toLowerCase().includes(searchFollowingQuery.toLowerCase()) ||
    m.category.toLowerCase().includes(searchFollowingQuery.toLowerCase())
  );

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const res = await uploadProfileImage(file);
      if (res.success && res.url) {
        setEditProfileImage(res.url);
        showToast('Profile photo updated!');
      } else {
        showToast(res.message || 'Photo upload failed');
      }
    } catch {
      showToast('Photo upload failed');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const res = await completeProfile({
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        email: editEmail.trim(),
        dob: editDob.trim(),
        gender: editGender,
        city: editCity.trim(),
        profileImage: editProfileImage,
      });
      if (res.success) {
        showToast('Profile updated successfully!');
        setIsEditProfileOpen(false);
      } else {
        showToast(res.message || 'Failed to update profile');
      }
    } catch {
      showToast('Error updating profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleHelpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!helpMessage.trim()) return;
    const mailto = `mailto:zoobbidigital@gmail.com?subject=${encodeURIComponent(`[Zoobbi Support] ${helpSubject}`)}&body=${encodeURIComponent(
      `Name: ${user?.name || ''}\nEmail: ${user?.email || ''}\nPhone: ${user?.mobile || ''}\n\nMessage:\n${helpMessage}`
    )}`;
    window.open(mailto, '_blank');
    showToast('Support email opened!');
    setIsHelpModalOpen(false);
    setHelpMessage('');
  };

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 animate-fade-in text-gray-800">
      {/* Sticky Top Header Row */}
      <div className="sticky top-0 z-20 bg-[#f8fafb]/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-gray-100/80 shadow-2xs mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#002124] tracking-tight">
          Profile
        </h1>

        <div className="flex items-center space-x-2.5">
          <button 
            onClick={() => setCurrentView('notifications')}
            className="relative w-10 h-10 rounded-full bg-[#e0f2f1] text-[#0e373b] hover:bg-[#b2dfdb] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shadow-2xs"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
          </button>

          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="w-10 h-10 rounded-full bg-[#e0f2f1] text-[#0e373b] hover:bg-[#b2dfdb] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shadow-2xs"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="px-5">

      {/* User Avatar & Info Section */}
      <div className="text-center mb-6">
        <div className="relative w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-emerald-400 to-teal-600 mx-auto mb-2.5 shadow-md">
          <img 
            alt={user?.name || 'User Profile'} 
            className="w-full h-full rounded-full object-cover"
            src={user?.profileImage ? getDynamicImageUrl(user.profileImage, DEFAULT_AVATAR_IMAGE) : DEFAULT_AVATAR_IMAGE}
          />
        </div>

        <h2 className="text-xl font-extrabold text-gray-900 mb-2.5">
          {user?.name || user?.email || 'Valued Customer'}
        </h2>

        <button 
          onClick={() => setIsEditProfileOpen(true)}
          className="bg-[#e0f2f1] hover:bg-[#b2dfdb] text-[#0e373b] font-extrabold text-xs px-4 py-2 rounded-full inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Profile</span>
        </button>
      </div>

      {/* Quick Action Cards Grid (LTO Offers, Dine-in Coupons & My Cashback) matching Mobile App */}
      <div className="grid grid-cols-3 gap-2.5 mb-8">
        {/* LTO Offers Card — Opens My LTO Offers Page */}
        <div 
          onClick={() => setCurrentView('my-lto-offers')}
          className="bg-white rounded-2xl p-3 border border-gray-100 shadow-soft flex flex-col items-center justify-center cursor-pointer hover:shadow-md transition-all active:scale-98 min-h-[92px] group"
        >
          <div className="w-9 h-9 rounded-full bg-[#e2f4e9] text-[#049c54] flex items-center justify-center mb-1.5 shadow-2xs group-hover:scale-105 transition-transform">
            <Gift className="w-4 h-4 fill-[#049c54]/20" />
          </div>
          <span className="text-[11.5px] font-bold text-gray-900 text-center leading-tight">
            LTO Offers
          </span>
          <span className="text-[9.5px] font-bold text-[#049c54] mt-0.5">
            {ltoPurchases.length > 0 ? `${ltoPurchases.length} Claimed` : 'Exclusive'}
          </span>
        </div>

        {/* Dine-in Coupons Card */}
        <div 
          onClick={() => setCurrentView('dine-in-coupons')}
          className="bg-white rounded-2xl p-3 border border-gray-100 shadow-soft flex flex-col items-center justify-center cursor-pointer hover:shadow-md transition-all active:scale-98 min-h-[92px]"
        >
          <div className="w-9 h-9 rounded-full bg-[#f5f3ff] text-[#7c3aed] flex items-center justify-center mb-1.5 shadow-2xs">
            <Utensils className="w-4 h-4" />
          </div>
          <span className="text-[11.5px] font-bold text-gray-900 text-center leading-tight">
            Dine-in
          </span>
          <span className="text-[9.5px] font-bold text-[#7c3aed] mt-0.5">
            Coupons
          </span>
        </div>

        {/* My Cashback Card */}
        {(() => {
          const displayedCashback = Math.max(cashbackBalance, typeof user?.cashbackBalance === 'number' ? user.cashbackBalance : 0);
          return (
            <div 
              onClick={() => setCurrentView('cashback-wallet')}
              className="bg-white rounded-2xl p-3 border border-gray-100 shadow-soft flex flex-col items-center justify-center cursor-pointer hover:shadow-md transition-all active:scale-98 min-h-[92px]"
            >
              <div className="w-9 h-9 rounded-full bg-[#ecfdf5] text-[#059669] flex items-center justify-center mb-1.5 shadow-2xs">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-[11.5px] font-bold text-gray-900 text-center leading-tight">
                My Cashback
              </span>
              <span className="text-[10px] font-black text-[#059669] mt-0.5">
                ${displayedCashback.toFixed(2)}
              </span>
            </div>
          );
        })()}
      </div>


      {/* Profile Services List Menu matching Mobile App ProfileScreen */}
      <div className="bg-white rounded-3xl p-2 border border-gray-100 shadow-soft mb-6 divide-y divide-gray-100">
        {/* My LTO Offers Row matching mobile MyOfferView */}
        <div 
          onClick={() => setCurrentView('my-lto-offers')}
          className="p-3.5 flex items-center justify-between hover:bg-gray-50/80 rounded-2xl cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 leading-tight">My LTO Offers</p>
              <p className="text-[10px] text-gray-400 font-medium">Claimed & purchased exclusive deals</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {ltoPurchases.length > 0 && (
              <span className="bg-[#0e373b] text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                {ltoPurchases.length}
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        <div 
          onClick={() => setIsOrdersModalOpen(true)}
          className="p-3.5 flex items-center justify-between hover:bg-gray-50/80 rounded-2xl cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 leading-tight">My Food Orders</p>
              <p className="text-[10px] text-gray-400 font-medium">View pickup orders & cancellation</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </div>

        <div 
          onClick={() => setIsTransactionsModalOpen(true)}
          className="p-3.5 flex items-center justify-between hover:bg-gray-50/80 rounded-2xl cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 leading-tight">My Transactions</p>
              <p className="text-[10px] text-gray-400 font-medium">History of purchases & payments</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </div>

        <div 
          onClick={() => setIsHelpModalOpen(true)}
          className="p-3.5 flex items-center justify-between hover:bg-gray-50/80 rounded-2xl cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 leading-tight">Help & Support</p>
              <p className="text-[10px] text-gray-400 font-medium">Contact customer care & FAQs</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </div>
      </div>

      {/* Following Section Header */}
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-extrabold text-[#002124] tracking-tight">
            Following
          </h3>
          <span className="bg-[#e0f2f1] text-[#0e373b] text-xs font-extrabold px-2.5 py-0.5 rounded-full">
            {allFollowingMerchants.length}
          </span>
        </div>
      </div>

      {/* Search Input for Following */}
      <div className="relative mb-4">
        <input 
          type="text" 
          placeholder="Search followed merchants..." 
          value={searchFollowingQuery}
          onChange={(e) => setSearchFollowingQuery(e.target.value)}
          className="w-full bg-[#f2f4f5] border-0 rounded-2xl pl-10 pr-4 py-3 text-xs text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-[#0e373b] outline-none font-medium"
        />
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
      </div>

      {/* Following Merchants List */}
      <div className="bg-white rounded-3xl p-3 border border-gray-100 shadow-soft">
        {filteredMerchants.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {filteredMerchants.map((merchant) => (
              <div 
                key={merchant.id} 
                className="py-3 px-2 flex items-center justify-between gap-3 hover:bg-gray-50/50 rounded-2xl transition-colors"
              >
                <div 
                  className="flex items-center space-x-3 flex-1 min-w-0 cursor-pointer"
                  onClick={() => {
                    setSelectedRestaurantId(merchant.id);
                    setCurrentView('restaurant-profile');
                  }}
                >
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-gray-100 shrink-0 bg-white flex items-center justify-center p-0.5 shadow-2xs">
                    <img 
                      alt={merchant.name} 
                      className="w-full h-full object-cover rounded-full" 
                      src={merchant.logo} 
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-sm text-gray-900 truncate">
                      {merchant.name}
                    </h4>
                    <p className="text-[11px] text-gray-400 font-medium truncate capitalize">
                      {merchant.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button 
                    onClick={() => {
                      toggleMuteBusiness(merchant.id);
                    }}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      mutedBusinessIds.includes(merchant.id)
                        ? 'bg-gray-100 text-gray-400'
                        : 'bg-[#e0f2f1] text-[#0e373b] hover:bg-[#b2dfdb]'
                    }`}
                    aria-label="Notification settings"
                    title={mutedBusinessIds.includes(merchant.id) ? 'Unmute notifications' : 'Mute notifications'}
                  >
                    {mutedBusinessIds.includes(merchant.id) ? (
                      <BellOff className="w-4 h-4 text-gray-400" />
                    ) : (
                      <Bell className="w-4 h-4 fill-[#0e373b]" />
                    )}
                  </button>

                  <button 
                    onClick={() => {
                      toggleFollowRestaurant(merchant.id);
                      setFollowingList(prev => prev.filter(f => (f._id || f.id) !== merchant.id));
                    }}
                    className="bg-[#e0f2f1] hover:bg-red-50 text-[#0e373b] hover:text-red-600 font-extrabold text-xs px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                  >
                    Following
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-gray-400 text-xs font-semibold">
            {allFollowingMerchants.length === 0 ? 'You are not following any businesses yet.' : 'No matching followed businesses found.'}
          </div>
        )}
      </div>

      {/* Edit Profile Modal matching mobile ProfileEditScreen */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-fade-in border border-gray-100 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-gray-900">Edit Profile</h3>
              <button 
                onClick={() => setIsEditProfileOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Avatar Upload */}
            <div className="flex flex-col items-center mb-5">
              <div className="relative w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-2 border-emerald-500 shadow-sm">
                <img
                  src={editProfileImage ? getDynamicImageUrl(editProfileImage, DEFAULT_AVATAR_IMAGE) : (user?.profileImage ? getDynamicImageUrl(user.profileImage, DEFAULT_AVATAR_IMAGE) : DEFAULT_AVATAR_IMAGE)}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  className="absolute inset-0 bg-black/40 hover:bg-black/55 flex flex-col items-center justify-center text-white transition-opacity cursor-pointer"
                >
                  <Camera className="w-6 h-6 mb-0.5" />
                  <span className="text-[9px] font-bold">{isUploadingPhoto ? 'Uploading...' : 'Change'}</span>
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Mobile Number</label>
                <input 
                  type="text" 
                  value={user?.mobile || ''}
                  disabled
                  className="w-full bg-gray-100 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-500 font-semibold cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">First Name</label>
                  <input 
                    type="text" 
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    required
                    className="w-full bg-[#f2f4f5] border-0 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Last Name</label>
                  <input 
                    type="text" 
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    required
                    className="w-full bg-[#f2f4f5] border-0 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
                <input 
                  type="email" 
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-[#f2f4f5] border-0 rounded-2xl px-4 py-2.5 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Birth Date (dd/MM/yyyy)</label>
                <input 
                  type="text" 
                  value={editDob}
                  onChange={(e) => setEditDob(e.target.value)}
                  placeholder="01/01/1990"
                  className="w-full bg-[#f2f4f5] border-0 rounded-2xl px-4 py-2.5 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Gender</label>
                <div className="flex gap-2">
                  {['Male', 'Female', 'Other'].map(g => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setEditGender(g)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        editGender === g
                          ? 'bg-[#0e373b] text-white shadow-xs'
                          : 'bg-[#f2f4f5] text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">City</label>
                <input 
                  type="text" 
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full bg-[#f2f4f5] border-0 rounded-2xl px-4 py-2.5 text-xs text-gray-900 font-medium focus:ring-2 focus:ring-[#0e373b] outline-none"
                />
              </div>

              <div className="pt-2">
                <button 
                  type="submit"
                  disabled={isSavingProfile}
                  className="w-full bg-[#0e373b] hover:bg-[#144b50] disabled:opacity-50 text-white font-extrabold text-xs py-3.5 rounded-2xl transition-colors cursor-pointer shadow-md active:scale-98"
                >
                  {isSavingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Food Orders Modal */}
      {isOrdersModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl animate-fade-in border border-gray-100 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-base font-extrabold text-gray-900">My Food Orders</h3>
              <button 
                onClick={() => setIsOrdersModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 flex-1 pr-1">
              {userPurchases.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs font-semibold">
                  No orders placed yet.
                </div>
              ) : (
                userPurchases.map((order: any) => {
                  const orderId = order.orderId || order._id;
                  const bizName = order.business?.businessName || order.businessName || 'Zoobbi Partner';
                  const total = typeof order.totalAmount === 'number' ? order.totalAmount : (typeof order.total === 'number' ? order.total : 0);
                  const status = order.status || (order.isRedeemed ? 'Completed' : 'Active');
                  const canCancel = String(status).toLowerCase() === 'pending';

                  return (
                    <div key={orderId} className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs font-extrabold text-gray-900">{bizName}</p>
                          <p className="text-[10px] text-gray-400 font-mono">#{orderId}</p>
                        </div>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          status.toLowerCase() === 'cancelled'
                            ? 'bg-red-100 text-red-600'
                            : (status.toLowerCase() === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700')
                        }`}>
                          {status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-gray-200/60 text-xs">
                        <span className="text-gray-500 font-medium">Total Paid</span>
                        <span className="font-extrabold text-gray-900">${Number(total).toFixed(2)}</span>
                      </div>
                      {canCancel && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm('Are you sure you want to cancel this order and request a refund?')) {
                              await cancelAndRefundOrder(orderId);
                            }
                          }}
                          className="w-full py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors cursor-pointer mt-1"
                        >
                          Cancel & Refund Order
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transactions Modal */}
      {isTransactionsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl animate-fade-in border border-gray-100 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-base font-extrabold text-gray-900">Transaction History</h3>
              <button 
                onClick={() => setIsTransactionsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
              {userPurchases.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs font-semibold">
                  No transactions recorded yet.
                </div>
              ) : (
                userPurchases.map((tx: any) => {
                  const txId = tx.orderId || tx._id;
                  const date = tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent';
                  const title = tx.deal?.title || tx.dineInOffer?.title || tx.business?.businessName || 'Order Payment';
                  const amount = typeof tx.totalAmount === 'number' ? tx.totalAmount : (typeof tx.total === 'number' ? tx.total : 0);

                  return (
                    <div key={txId} className="bg-gray-50 rounded-2xl p-3 border border-gray-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-gray-900">{title}</p>
                        <p className="text-[10px] text-gray-400 font-medium">{date} • {tx.paymentMethod || 'Card'}</p>
                      </div>
                      <span className="text-xs font-black text-gray-900">
                        ${Number(amount).toFixed(2)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl animate-fade-in border border-gray-100">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
              <h3 className="text-base font-extrabold text-gray-900">Help & Support</h3>
              <button 
                onClick={() => setIsHelpModalOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleHelpSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Issue Subject</label>
                <select
                  value={helpSubject}
                  onChange={(e) => setHelpSubject(e.target.value)}
                  className="w-full bg-[#f2f4f5] border-0 rounded-2xl px-3.5 py-2.5 text-xs text-gray-900 font-medium outline-none"
                >
                  <option value="Order Issues">Order Issues</option>
                  <option value="Refund & Cancellation">Refund & Cancellation</option>
                  <option value="LTO Deal Support">LTO Deal Support</option>
                  <option value="Cashback Wallet">Cashback Wallet</option>
                  <option value="Merchant Feedback">Merchant Feedback</option>
                  <option value="General Support">General Support</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Message & Details</label>
                <textarea
                  value={helpMessage}
                  onChange={(e) => setHelpMessage(e.target.value)}
                  rows={4}
                  required
                  placeholder="Describe your issue or feedback..."
                  className="w-full bg-[#f2f4f5] border-0 rounded-2xl p-3 text-xs text-gray-900 font-medium outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#0e373b] hover:bg-[#144b50] text-white font-extrabold text-xs py-3 rounded-2xl transition-colors cursor-pointer shadow-md"
              >
                Send via Email Support
              </button>
              <p className="text-[10px] text-gray-400 text-center font-medium">
                Direct inquiries to zoobbidigital@gmail.com
              </p>
            </form>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-fade-in border border-gray-100 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-extrabold text-gray-900">Settings</h3>
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs font-bold text-gray-700">
              <div 
                onClick={() => {
                  setIsSettingsOpen(false);
                  showToast('Terms of Service dialog');
                }}
                className="p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#0e373b]" /> Terms of Service</span>
              </div>

              <div 
                onClick={() => {
                  setIsSettingsOpen(false);
                  showToast('Privacy Policy dialog');
                }}
                className="p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#0e373b]" /> Privacy Policy</span>
              </div>

              <div 
                onClick={() => {
                  logout();
                  setIsSettingsOpen(false);
                  showToast('Logged out successfully');
                  setCurrentView('home');
                }}
                className="p-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2"><LogOut className="w-4 h-4" /> Log Out</span>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
