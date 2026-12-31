import { useState } from 'react';
import {
  X,
  Type,
  Building2,
  Phone,
  LayoutGrid,
  CloudUpload,
  Check,
  Loader2,
  LogOut,
} from 'lucide-react';
import { uploadBlobClientAsset, uploadImageAsset } from '../utils/mediaUpload';
import { logoutAdmin } from '../utils/authService';
import AdminLoginView from './studio/AdminLoginView';
import ListingsTab from './studio/ListingsTab';
import SectionsTab from './studio/SectionsTab';
import BrandHeroTab from './studio/BrandHeroTab';
import LeadsTab from './studio/LeadsTab';

export default function CustomizerDrawer({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  onResetConfig,
  onPublishLive,
  publishState,
  hasPendingLiveChanges,
  cloudAvailable = false,
  publishError = '',
  adminAuth = { checked: false, authenticated: false, configured: true, localMode: false },
  onAdminAuthChange,
  editingListingId = null,
  onChangeEditingListingId,
}) {
  const [activeTab, setActiveTab] = useState('listings');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingVideos, setUploadingVideos] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const [brochureProgress, setBrochureProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  if (!isOpen) return null;

  const isAuthRequiredAndLocked =
    cloudAvailable && !adminAuth.localMode && (!adminAuth.checked || !adminAuth.authenticated);

  const handleAuthExpired = () => {
    onAdminAuthChange?.((prev) => ({ ...prev, checked: true, authenticated: false }));
  };

  const handleMultiPhotoUpload = async (fileList, onUrls) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    setUploadError('');
    try {
      const urls = [];
      for (const file of files) {
        const result = await uploadImageAsset(file, cloudAvailable);
        if (result?.unauthorized) {
          handleAuthExpired();
          setUploadError(result.error);
          break;
        }
        if (result?.url) urls.push(result.url);
        else if (result?.error) setUploadError(result.error);
      }
      if (urls.length > 0) onUrls(urls);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleMultiVideoUpload = async (fileList, onUrls) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploadingVideos(true);
    setVideoProgress(0);
    setUploadError('');
    try {
      const urls = [];
      for (const file of files) {
        setVideoProgress(0);
        const result = await uploadBlobClientAsset(file, {
          folder: 'koala/videos',
          fallbackName: 'site-video.mp4',
          handleUploadUrl: '/api/upload-video',
          failMessage: 'Video upload to Vercel failed. Please use an MP4/MOV/WebM file under 500 MB.',
          cloudAvailable,
          onProgress: setVideoProgress,
        });
        if (result?.unauthorized) {
          handleAuthExpired();
          setUploadError(result.error);
          break;
        }
        if (result?.url) urls.push(result.url);
        else if (result?.error) setUploadError(result.error);
      }
      if (urls.length > 0) onUrls(urls);
    } finally {
      setUploadingVideos(false);
      setVideoProgress(0);
    }
  };

  const handleBrochureUpload = async (file, onDone) => {
    if (!file) return;
    setUploadingBrochure(true);
    setBrochureProgress(0);
    setUploadError('');
    try {
      const result = await uploadBlobClientAsset(file, {
        folder: 'koala/brochures',
        fallbackName: 'property-brochure.pdf',
        handleUploadUrl: '/api/upload-brochure',
        failMessage: 'PDF brochure upload failed. Please upload a PDF under 200 MB.',
        cloudAvailable,
        onProgress: setBrochureProgress,
      });
      if (result?.unauthorized) {
        handleAuthExpired();
        setUploadError(result.error);
        return;
      }
      if (result?.url) onDone({ url: result.url, name: result.name || file.name });
      else if (result?.error) setUploadError(result.error);
    } finally {
      setUploadingBrochure(false);
      setBrochureProgress(0);
    }
  };

  const handleSignOut = async () => {
    await logoutAdmin();
    onAdminAuthChange?.((prev) => ({ ...prev, checked: true, authenticated: false }));
  };

  const tabs = [
    { id: 'listings', label: 'Listings', icon: Building2 },
    { id: 'sections', label: 'Sections', icon: LayoutGrid },
    { id: 'brand', label: 'Brand & Hero', icon: Type },
    { id: 'contact', label: 'Leads & Info', icon: Phone },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="flex h-full w-full sm:w-[75vw] md:w-[64vw] lg:w-[60vw] max-w-5xl flex-col shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-card)',
          color: 'var(--text-main)',
          borderLeft: '1px solid var(--border-subtle)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Publish Live button */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--brand-accent)' }}>
              KOALA OWNER STUDIO
            </div>
            <h2 className="font-display text-2xl font-semibold">
              Site &amp; Listings Manager
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            {!isAuthRequiredAndLocked && (
              <button
                type="button"
                onClick={onPublishLive}
                disabled={publishState === 'publishing'}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
                style={{
                  backgroundColor:
                    publishState === 'published' && !hasPendingLiveChanges
                      ? '#15803d'
                      : 'var(--brand-primary)',
                }}
              >
                {publishState === 'publishing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : publishState === 'published' && !hasPendingLiveChanges ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                )}
                <span>
                  {publishState === 'publishing'
                    ? 'Saving Live...'
                    : publishState === 'published' && !hasPendingLiveChanges
                    ? 'Live on Vercel'
                    : hasPendingLiveChanges
                    ? 'Publish Changes Live'
                    : 'Sync & Publish Live'}
                </span>
              </button>
            )}

            {cloudAvailable && adminAuth.authenticated && !adminAuth.localMode && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-black/5 cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)' }}
                title="Sign out of Owner Studio"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 hover:bg-black/5 cursor-pointer"
              aria-label="Close customizer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {isAuthRequiredAndLocked ? (
          <AdminLoginView
            configured={adminAuth.configured}
            onAuthenticated={(nextAuth) => onAdminAuthChange?.(nextAuth)}
          />
        ) : (
          <>
            {/* Tabs */}
            <div
              className="grid grid-cols-4 border-b px-3 pt-2"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center gap-1 border-b-2 pb-2.5 pt-1 text-[11px] font-semibold transition-colors cursor-pointer"
                    style={{
                      borderColor: active ? 'var(--brand-accent)' : 'transparent',
                      color: active ? 'var(--text-main)' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" style={{ color: active ? 'var(--brand-accent)' : 'inherit' }} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {!cloudAvailable && (
              <div className="border-b bg-amber-50 px-5 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Local Preview Mode:</strong> Edits here stay only on this computer. To update the live Vercel website, edit on your Vercel Studio link.
                </span>
                <a
                  href="https://koala-properties.vercel.app/?studio=true"
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-amber-900 px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                >
                  Open Live Vercel Studio
                </a>
              </div>
            )}

            {(publishError || uploadError) && (
              <div className="border-b bg-red-50 px-5 py-2.5 text-xs text-red-900">
                {publishError || uploadError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {activeTab === 'listings' && (
                <ListingsTab
                  config={config}
                  onUpdateConfig={onUpdateConfig}
                  editingListingId={editingListingId}
                  setEditingListingId={(val) => {
                    const next = typeof val === 'function' ? val(editingListingId) : val;
                    onChangeEditingListingId?.(next);
                  }}
                  uploadingPhotos={uploadingPhotos}
                  uploadingVideos={uploadingVideos}
                  videoProgress={videoProgress}
                  uploadingBrochure={uploadingBrochure}
                  brochureProgress={brochureProgress}
                  onUploadPhotos={handleMultiPhotoUpload}
                  onUploadVideos={handleMultiVideoUpload}
                  onUploadBrochure={handleBrochureUpload}
                />
              )}

              {activeTab === 'sections' && (
                <SectionsTab
                  config={config}
                  onUpdateConfig={onUpdateConfig}
                  onUploadPhotos={handleMultiPhotoUpload}
                />
              )}

              {activeTab === 'brand' && (
                <BrandHeroTab
                  config={config}
                  onUpdateConfig={onUpdateConfig}
                  onUploadPhotos={handleMultiPhotoUpload}
                />
              )}

              {activeTab === 'contact' && (
                <LeadsTab
                  isOpen={isOpen}
                  config={config}
                  onUpdateConfig={onUpdateConfig}
                  onResetConfig={onResetConfig}
                  onAuthExpired={handleAuthExpired}
                />
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
